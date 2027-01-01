import {useEffect,useRef,useState,type Dispatch,type SetStateAction,type RefObject} from 'react'
import type {User} from 'firebase/auth'
import {auth,firebaseTarget} from '../firebase'
import {type Version,type Message,type LogLevel} from '../builderData'
import {type ProjectRecord,isEmptyPlanningProject} from '../projectStorage'
import {openOwnerDrafts,draftContent} from '../ownerDrafts'
import {saveCloudProject,syncUserProfile} from '../cloudProjects'
import {saveOwnerPrimary,type OwnerSaveOutcome} from '../ownerPrimarySave'
import {currentCloudFailures,runCloudRetry} from '../cloudSyncRecovery'
import {sha256} from '../releaseProtocol'
import {useOwnerHydration} from './useOwnerHydration'
import type {AccountViewId} from '../dependencyMap'
import type {useCloudStatus} from './useCloudStatus'
type Setter<T>=Dispatch<SetStateAction<T>>
type ProjectSetters={setProjects:Setter<ProjectRecord[]>;setActiveProjectId:Setter<string>;setVersions:Setter<Version[]>;setCurrent:Setter<number>;setMessages:Setter<Message[]>;setPrompt:Setter<string>;setMobilePanel:Setter<'chat'|'preview'>;setRevision:Setter<number>;setNotice:Setter<string>;navigateWorkspace:(id?:string,replace?:boolean)=>void}
type Scope=ProjectSetters & Pick<ReturnType<typeof useCloudStatus>,'cloudStatus'|'setCloudStatus'|'cloudFailuresRef'|'cloudRetryInFlight'|'recordCloudFailure'|'settleCloudPhase'> & {
 authUser:User|null;verifiedAccountReady:boolean;cloudHydratedRef:RefObject<boolean>;initialStore:{projects:ProjectRecord[];activeId:string};projects:ProjectRecord[];activeProject:ProjectRecord;activeProjectId:string;activeProjectIdRef:RefObject<string>;versions:Version[];current:number;messages:Message[];
 activeAbortRef:RefObject<AbortController|null>;runTimersRef:RefObject<number[]>;runIntervalRef:RefObject<number|null>;openAuthModal:(view?:AccountViewId)=>void;addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void
}
export function useOwnerPersistence({authUser,verifiedAccountReady,cloudHydratedRef,initialStore,projects,activeProject,activeProjectId,activeProjectIdRef,versions,current,messages,activeAbortRef,runTimersRef,runIntervalRef,openAuthModal,addLog,setProjects,setActiveProjectId,setVersions,setCurrent,setMessages,setPrompt,setMobilePanel,setRevision,setNotice,navigateWorkspace,cloudStatus,setCloudStatus,cloudFailuresRef,cloudRetryInFlight,recordCloudFailure,settleCloudPhase}:Scope){
  const cloudSaveTimerRef=useRef<number|null>(null)
  const deletingProjects=useRef(new Set<string>())
  const cloudWrites = useRef<Promise<unknown>>(Promise.resolve())
  const ownerNameSave=useRef<{owner:User;project:string}|null>(null)
  const acknowledgedCloud = useRef(new Map<string,string>())
  const drafts = useRef<Awaited<ReturnType<typeof openOwnerDrafts>> | null>(null)
  const confirmed = useRef(new Map<string,string>())
  const conflicts = useRef(new Set<string>())
  const [connectionTick,reconnect] = useState(0)
  const localFailure = 'Local recovery unavailable. Export a private backup before closing.'
  useEffect(()=>{
    if (!authUser) return
    const online = () => reconnect(n=>n+1)
    window.addEventListener('online',online)
    return ()=>window.removeEventListener('online',online)
  },[authUser])

  useOwnerHydration({authUser,verifiedAccountReady,initialStore,drafts,confirmed,conflicts,acknowledgedCloud,cloudHydratedRef,activeAbortRef,runTimersRef,runIntervalRef,setProjects,setActiveProjectId,setVersions,setCurrent,setMessages,setPrompt,setMobilePanel,setRevision,setNotice,navigateWorkspace,setCloudStatus,recordCloudFailure,settleCloudPhase,localFailure})

  // Serialize autosaves to avoid stale writes winning over newer local revisions.
  const cloudSnapshotRef=useRef({projects,versions,current,messages})
  cloudSnapshotRef.current={projects,versions,current,messages}
  // The actual Firebase receipt is independent of encrypted browser availability.
  // A stale work item may acknowledge its cloud revision, but never overwrite a newer local draft.
  async function coordinateCurrentDraft(owner:User,snapshot:ProjectRecord,scope:()=>boolean,exact:()=>boolean){
    const store=drafts.current
    const current=()=>scope()&&auth.currentUser===owner&&drafts.current===store
    const result=await saveOwnerPrimary(snapshot,{
      current,online:()=>navigator.onLine,staging:firebaseTarget.mode==='staging',
      saveCloud:p=>saveCloudProject(owner,p),
      retainLocal:store?async(p,pending)=>{
        if(!current()||drafts.current!==store||!exact())throw Error('Local checkpoint superseded.')
        await store.save(p,pending)
      }:undefined
    })
    if(result.state==='cloud-confirmed'&&current()){
      confirmed.current.set(snapshot.id,draftContent(snapshot))
      acknowledgedCloud.current.set(snapshot.id,result.revision)
      setProjects(prev=>prev.map(p=>p.id===snapshot.id?{...p,cloudRevision:result.revision}:p))
      if(store&&drafts.current===store){
        try{await store.acknowledge(snapshot.id,await sha256(draftContent(snapshot)),result.revision)}
        catch{if(current()&&exact())setNotice('Firebase save confirmed. Encrypted browser checkpoint not confirmed.')}
      }
    }
    return result
  }
  function currentDraftSaveError(result:Exclude<OwnerSaveOutcome,{state:'cloud-confirmed'}>){
    if(result.state==='scope-changed')return Error('Account changed.')
    if(result.state==='invalid')return Error('Invalid private project.')
    const fallback=result.state==='backup-failed'?result.fallback:result.state
    const reason=fallback==='review-copy'?'changed on another session':fallback==='overflow-local'?'Firebase capacity exceeded':result.reason
    return Error(reason+(result.localBackup==='confirmed'?'; encrypted browser checkpoint confirmed':'; encrypted browser checkpoint not confirmed'))
  }
  // Explicit user action only. Uses the same private CAS-guarded save as
  // autosave, and never rehydrates/overwrites the current local editor.
  async function retryCloudSync(){
    if(!authUser||!verifiedAccountReady||!cloudHydratedRef.current||auth.currentUser?.uid!==authUser.uid){openAuthModal(authUser?'profile':'signin');return}
    if(cloudRetryInFlight.current||cloudStatus==='syncing'||ownerNameSave.current?.owner.uid===authUser.uid&&ownerNameSave.current.project===activeProjectIdRef.current)return
    const owner=authUser.uid,projectId=activeProjectIdRef.current
    if(conflicts.current.has(projectId)){setNotice('Export your local changes and review the newer cloud revision before retrying.');return}
    const scopeCurrent=()=>auth.currentUser?.uid===owner&&activeProjectIdRef.current===projectId&&cloudHydratedRef.current
    const failures=currentCloudFailures(cloudFailuresRef.current).filter(f=>f.retryable&&f.phase!=='hydrate'&&(!f.projectId||f.projectId===projectId))
    if(!failures.length){setNotice('Cloud sync needs account review before another save. Preserve a private backup and open account settings.');openAuthModal('profile');return}
    cloudRetryInFlight.current=true;setCloudStatus('syncing')
    const work=cloudWrites.current.catch(()=>{}).then(async()=>{
      for(const original of failures){
        const failure=cloudFailuresRef.current[original.phase]
        if(!failure||!scopeCurrent())continue
        const retrySnapshot:{value:typeof cloudSnapshotRef.current|null}={value:null}
        const result=await runCloudRetry(failure,scopeCurrent,async()=>{
          if(failure.phase==='profile'){await syncUserProfile(authUser,projectId);return}
          const data=cloudSnapshotRef.current
          retrySnapshot.value=data;const project=data.projects.find(p=>p.id===projectId)
          if(!project)throw Error('Private project not found.')
          const snapshot={...project,versions:data.versions,current:data.current,messages:data.messages,cloudRevision:acknowledgedCloud.current.get(projectId)??project.cloudRevision}
          if(isEmptyPlanningProject(snapshot))throw Error('Private project not found.')
          const exact=()=>{const latest=cloudSnapshotRef.current;return latest.versions===data.versions&&latest.current===data.current&&latest.messages===data.messages&&latest.projects.find(p=>p.id===projectId)?.name===project.name}
          const result=await coordinateCurrentDraft(authUser,snapshot,scopeCurrent,exact)
          if(result.state!=='cloud-confirmed'){
            if(result.state==='review-copy'||result.state==='backup-failed'&&result.fallback==='review-copy')conflicts.current.add(projectId)
            throw currentDraftSaveError(result)
          }
        })
        if(!scopeCurrent())break
        if(result.kind==='failure'){settleCloudPhase(failure.phase,result.failure);setNotice(result.failure.reason);continue}
        if(result.kind==='success'){
          // A newer local edit is not proven synced by an older save receipt.
          if(failure.phase==='save'&&retrySnapshot.value){
            const exactSnapshot=retrySnapshot.value,latest=cloudSnapshotRef.current
            if(latest.versions!==exactSnapshot.versions||latest.current!==exactSnapshot.current||latest.messages!==exactSnapshot.messages)continue
          }
          settleCloudPhase(failure.phase,undefined,projectId);setNotice(currentCloudFailures(cloudFailuresRef.current).length?'One cloud operation confirmed; another still needs attention.':'Cloud sync confirmed.')
        }
      }
    })
    cloudWrites.current=work
    try{await work}finally{
      cloudRetryInFlight.current=false
      if(auth.currentUser?.uid===owner)setCloudStatus(currentCloudFailures(cloudFailuresRef.current).length?'error':'synced')
    }
  }

  useEffect(() => {
    if (!authUser || !verifiedAccountReady || !cloudHydratedRef.current) return
    let active=true
    const sameOwner=()=>active && auth.currentUser?.uid===authUser.uid
    const proj=projects.find(p=>p.id===activeProjectId)
    if(!proj || !sameOwner() || deletingProjects.current.has(proj.id)||ownerNameSave.current?.owner.uid===authUser.uid&&ownerNameSave.current.project===proj.id) return
    const snapshot={...proj,versions,current,messages}
    if(isEmptyPlanningProject(snapshot)) return
    const content=draftContent(snapshot)
    const pending=confirmed.current.get(snapshot.id)!==content
    const conflict=conflicts.current.has(snapshot.id)
    if(conflict){
      void drafts.current?.save(snapshot,true).catch(()=>{if(sameOwner())setNotice(localFailure)})
      recordCloudFailure('save',Error('changed on another session'),snapshot.id)
      setNotice('Recovered local edits. The cloud copy differs. Export a private backup before reviewing the other copy.')
      return
    }
    // Keep the existing immediate encrypted checkpoint during the debounce.
    // A checkpoint failure never prevents the actual Firebase save.
    void drafts.current?.save({...snapshot,cloudRevision:acknowledgedCloud.current.get(snapshot.id)??snapshot.cloudRevision},pending).catch(()=>{if(sameOwner()&&!pending)setNotice(localFailure)})
    if(!pending) return
    setCloudStatus('syncing')
    cloudSaveTimerRef.current=window.setTimeout(() => {
      if(!sameOwner()) return
      cloudWrites.current=cloudWrites.current.catch(()=>{}).then(async()=>{
        if(!sameOwner()||deletingProjects.current.has(snapshot.id)||ownerNameSave.current?.owner.uid===authUser.uid&&ownerNameSave.current.project===snapshot.id) return
        try {
          const scope=()=>auth.currentUser?.uid===authUser.uid&&cloudHydratedRef.current&&!deletingProjects.current.has(snapshot.id)
          const exact=()=>{const latest=cloudSnapshotRef.current;return sameOwner()&&activeProjectIdRef.current===snapshot.id&&latest.versions===versions&&latest.current===current&&latest.messages===messages}
          const result=await coordinateCurrentDraft(authUser,{...snapshot,cloudRevision:acknowledgedCloud.current.get(snapshot.id)??snapshot.cloudRevision},scope,exact)
          if(result.state==='cloud-confirmed'){if(sameOwner())settleCloudPhase('save',undefined,snapshot.id);return}
          if(result.state==='scope-changed'||!sameOwner())return
          if(result.state==='review-copy'||result.state==='backup-failed'&&result.fallback==='review-copy')conflicts.current.add(snapshot.id)
          throw currentDraftSaveError(result)
        }catch(error){
          if(!sameOwner()) return
          const msg=recordCloudFailure('save',error,snapshot.id)
          setNotice(msg); addLog('error','Cloud Sync',msg,'leaf-account-session')
        }
      })
    },navigator.onLine?1800:0)
    return ()=>{
      active=false
      if(cloudSaveTimerRef.current)window.clearTimeout(cloudSaveTimerRef.current)
    }
  }, [authUser, activeProjectId, versions, current, messages, activeProject.name, activeProject.initialPrompt, activeProject.homePlanning, activeProject.cloudRevision, connectionTick])
  return {drafts,confirmed,conflicts,cloudSnapshotRef,cloudWrites,ownerNameSave,acknowledgedCloud,deletingProjects,retryCloudSync,reconnect}
}
