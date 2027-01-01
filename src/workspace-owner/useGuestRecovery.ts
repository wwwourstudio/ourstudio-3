import {useEffect,useRef,useState,type Dispatch,type SetStateAction,type RefObject} from 'react'
import type {User} from 'firebase/auth'
import {auth,firebaseTarget} from '../firebase'
import {type Site,type Version,type Message,type LogLevel,type SelectedElement} from '../builderData'
import {type ProjectRecord,isEmptyPlanningProject,saveProjectsState} from '../projectStorage'
import {currentDeviceDraft,prepareGuestRecovery,recoveryDisposition,assertGuestRecoveryCapacity,bindGuestHandoff,handoffSource,finishGuestHandoff,type GuestHandoff} from '../guestDraftRecovery'
import {loadCloudProjects,saveCloudProject} from '../cloudProjects'
import {draftContent,openOwnerDrafts} from '../ownerDrafts'
import {mobilePlanningPanel} from '../mobilePlanningPanel'
type Setter<T>=Dispatch<SetStateAction<T>>
type ProjectSnapshot={projects:ProjectRecord[];versions:Version[];current:number;messages:Message[]}
type ProjectSetters={setProjects:Setter<ProjectRecord[]>;setActiveProjectId:Setter<string>;setVersions:Setter<Version[]>;setCurrent:Setter<number>;setMessages:Setter<Message[]>;setPrompt:Setter<string>;setMobilePanel:Setter<'chat'|'preview'>;setRevision:Setter<number>;setNotice:Setter<string>;navigateWorkspace:(id?:string,replace?:boolean)=>void}
type Scope=Omit<ProjectSetters,'setNotice'> & {
 guest:boolean;workspaceView:'home'|'builder';authUser:User|null;verifiedAccountReady:boolean;guestHandoff:GuestHandoff|null;onGuestHandoff:(handoff:GuestHandoff|null)=>void;onGuestHandoffError:(error:{owner:string;message:string})=>void;
 projects:ProjectRecord[];activeProjectId:string;versions:Version[];current:number;messages:Message[];revision:number;activeProjectIdRef:RefObject<string>;currentRef:RefObject<number>;activeRunMetaRef:RefObject<unknown>;localBuildLock:RefObject<boolean>;mediaTurnRef:RefObject<unknown>;
 cloudHydratedRef:RefObject<boolean>;drafts:RefObject<Awaited<ReturnType<typeof openOwnerDrafts>>|null>;cloudWrites:RefObject<Promise<unknown>>;cloudSnapshotRef:RefObject<ProjectSnapshot>;conflicts:RefObject<Set<string>>;confirmed:RefObject<Map<string,string>>;acknowledgedCloud:RefObject<Map<string,string>>;
 cancelProjectRun:()=>void;setSelectedItems:Setter<SelectedElement[]>;setEditMode:Setter<boolean>;setEditDirty:Setter<boolean>;setHoverPreviewSite:Setter<Site|null>
}
export function useGuestRecovery({guest,workspaceView,authUser,verifiedAccountReady,guestHandoff,onGuestHandoff,onGuestHandoffError,projects,activeProjectId,versions,current,messages,revision,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,cloudHydratedRef,drafts,cloudWrites,cloudSnapshotRef,conflicts,confirmed,acknowledgedCloud,cancelProjectRun,setProjects,setActiveProjectId,setVersions,setCurrent,setMessages,setPrompt,setMobilePanel,setRevision,navigateWorkspace,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite}:Scope){
  const recoveryAttempt=useRef('')
  const [recoveryBusy,setRecoveryBusy]=useState(false)
  const [recoveryMessage,setRecoveryMessage]=useState('')
  const recoveryLock=useRef(false)
  // Explicit Google sign-in from the current guest editor initiates transfer.
  // A restored signed-in session, unrelated guest history, or another account does not.
  function beginGuestSignIn(){
    if(!guest||workspaceView!=='builder'||auth.currentUser||firebaseTarget.mode!=='staging'||firebaseTarget.draftStorage!=='firebase-owner-direct')return
    const fail=(message:string)=>(user:User)=>{if(auth.currentUser?.uid===user.uid)onGuestHandoffError({owner:user.uid,message})}
    if(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current)return fail('The current edit was still running. Sign out to review your original device draft.')
    const next=projects.map(p=>p.id===activeProjectId?{...p,versions,current,messages}:p)
    if(!saveProjectsState(next,activeProjectId))return fail('The device draft could not be saved. Sign out to review local recovery.')
    const source=currentDeviceDraft(window.localStorage,activeProjectId)
    if(!source)return
    return (user:User)=>{
      if(auth.currentUser?.uid!==user.uid||!user.emailVerified||!user.providerData.some(p=>p.providerId==='google.com'))return
      void bindGuestHandoff(source,user.uid,window.localStorage,window.sessionStorage).then(h=>{if(auth.currentUser?.uid===user.uid)onGuestHandoff(h)}).catch(()=>fail('The device draft could not be safely assigned to this account. Your original remains intact.')(user))
    }
  }

  useEffect(()=>{
    if(!guestHandoff||!authUser||guestHandoff.owner!==authUser.uid||!verifiedAccountReady||!cloudHydratedRef.current)return
    const key=guestHandoff.owner+':'+guestHandoff.digest
    if(recoveryAttempt.current===key)return
    recoveryAttempt.current=key
    void recoverDeviceDraft()
  },[guestHandoff,authUser,verifiedAccountReady,revision])

  // Exact copy and readback; automatic only for an explicitly bound handoff.
  async function recoverDeviceDraft(){
    if(!authUser||!verifiedAccountReady||!cloudHydratedRef.current||auth.currentUser?.uid!==authUser.uid||!guestHandoff||guestHandoff.owner!==authUser.uid||recoveryLock.current)return
    if(!drafts.current){setRecoveryMessage('Local account recovery is unavailable. Your device draft remains intact.');return}
    if(firebaseTarget.mode!=='staging'||firebaseTarget.draftStorage!=='firebase-owner-direct'){setRecoveryMessage('Device recovery is not qualified for this connection. Your local draft remains intact.');return}
    const source=await handoffSource(guestHandoff,window.localStorage).catch(()=>null)
    if(!source){setRecoveryMessage('The device draft changed or belongs to another account. The original remains intact.');return}
    if(auth.currentUser?.uid!==authUser.uid||recoveryLock.current)return
    if(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current){setRecoveryMessage('Wait for the current edit to finish.');return}
    const owner=authUser.uid,initialId=activeProjectIdRef.current,initialRevision=currentRef.current
    const scopeCurrent=()=>auth.currentUser?.uid===owner&&cloudHydratedRef.current
    const editorCurrent=()=>scopeCurrent()&&activeProjectIdRef.current===initialId&&currentRef.current===initialRevision&&!activeRunMetaRef.current&&!localBuildLock.current&&!mediaTurnRef.current
    const destination=drafts.current
    recoveryLock.current=true;setRecoveryBusy(true);setRecoveryMessage('')
    try{
      const prepared=await prepareGuestRecovery(source,owner)
      if(!scopeCurrent())return
      const work=cloudWrites.current.catch(()=>{}).then(async()=>{
        if(!scopeCurrent())return
        // Use a fresh server list after any previous save or interrupted transfer.
        // Only the chosen destination is copied; no unrelated owner draft is modified.
        const remote=await loadCloudProjects(authUser)
        if(!scopeCurrent())return
        const existing=remote.find(p=>p.id===prepared.project.id)
        const local=cloudSnapshotRef.current.projects.find(p=>p.id===prepared.project.id)
        if(conflicts.current.has(prepared.project.id)||local&&(!existing||draftContent(local)!==draftContent(existing)))throw Error('A recovered account copy already has local changes. Open it from your sites. Nothing was overwritten.')
        const disposition=recoveryDisposition(existing,prepared.revision)
        if(disposition==='conflict')throw Error('A recovered account copy already has changes. Open it from your sites. Nothing was overwritten.')
        let recovered:ProjectRecord
        if(disposition==='open'&&existing)recovered=existing
        else {
          await assertGuestRecoveryCapacity(remote,prepared.project)
          if(!scopeCurrent())return
          const saved=await saveCloudProject(authUser,prepared.project)
          if(saved.revision!==prepared.revision)throw Error('The exact copy could not be verified.')
          recovered={...prepared.project,cloudRevision:saved.revision}
        }
        if(!scopeCurrent())return
        // The direct client reads every saved snapshot and checks the fresh manifest
        // before acknowledgement. The original guest storage is never removed.
        await destination.save(recovered,false)
        if(!scopeCurrent())return
        confirmed.current.set(recovered.id,draftContent(recovered));acknowledgedCloud.current.set(recovered.id,recovered.cloudRevision!)
        finishGuestHandoff(guestHandoff,window.sessionStorage);onGuestHandoff(null);setRecoveryMessage('')
        setProjects(prev=>[recovered,...prev.filter(p=>p.id!==recovered.id&&(!editorCurrent()||!isEmptyPlanningProject(p)))])
        if(!editorCurrent())return
        cancelProjectRun()
        setActiveProjectId(recovered.id);setVersions(recovered.versions);setCurrent(recovered.current);setMessages(recovered.messages)
        setPrompt(recovered.messages.length===0?recovered.initialPrompt??'':'');setMobilePanel(mobilePlanningPanel(recovered.versions[recovered.current]?.site,recovered.messages,recovered.id,recovered.current))
        setSelectedItems([]);setEditMode(false);setEditDirty(false);setHoverPreviewSite(null);setRevision(r=>r+1)
        navigateWorkspace(recovered.id)
      })
      cloudWrites.current=work;await work
    }catch(error){if(scopeCurrent())setRecoveryMessage(error instanceof Error&&/^(A recovered account copy|The staging (site|workspace) limit)/.test(error.message)?error.message:'Could not verify the account copy. Your original device draft remains intact. Try again or sign out to use it locally.')}
    finally{recoveryLock.current=false;setRecoveryBusy(false)}
  }

  return {recoveryBusy,recoveryMessage,beginGuestSignIn,recoverDeviceDraft}
}
