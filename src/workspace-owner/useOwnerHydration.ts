import {useEffect,type Dispatch,type SetStateAction,type RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {ProjectRecord} from '../projectStorage'
import type {Version,Message} from '../builderData'
import {auth,firebaseTarget} from '../firebase'
import {openOwnerDrafts,recoverDrafts,draftContent} from '../ownerDrafts'
import {loadCloudProjects,syncUserProfile} from '../cloudProjects'
import {hydratedWorkspaceRoute} from '../workspaceRoute'
import {mobilePlanningPanel} from '../mobilePlanningPanel'
import type {useCloudStatus} from './useCloudStatus'
type Setter<T>=Dispatch<SetStateAction<T>>
type Scope={
 authUser:User|null;verifiedAccountReady:boolean;initialStore:{projects:ProjectRecord[];activeId:string};drafts:RefObject<Awaited<ReturnType<typeof openOwnerDrafts>>|null>;confirmed:RefObject<Map<string,string>>;conflicts:RefObject<Set<string>>;acknowledgedCloud:RefObject<Map<string,string>>;cloudHydratedRef:RefObject<boolean>;
 activeAbortRef:RefObject<AbortController|null>;runTimersRef:RefObject<number[]>;runIntervalRef:RefObject<number|null>;
 setProjects:Setter<ProjectRecord[]>;setActiveProjectId:Setter<string>;setVersions:Setter<Version[]>;setCurrent:Setter<number>;setMessages:Setter<Message[]>;setPrompt:Setter<string>;setMobilePanel:Setter<'chat'|'preview'>;setRevision:Setter<number>;setNotice:Setter<string>;navigateWorkspace:(id?:string,replace?:boolean)=>void;
 setCloudStatus:ReturnType<typeof useCloudStatus>['setCloudStatus'];recordCloudFailure:ReturnType<typeof useCloudStatus>['recordCloudFailure'];settleCloudPhase:ReturnType<typeof useCloudStatus>['settleCloudPhase'];localFailure:string
}
export function useOwnerHydration({authUser,verifiedAccountReady,initialStore,drafts,confirmed,conflicts,acknowledgedCloud,cloudHydratedRef,activeAbortRef,runTimersRef,runIntervalRef,setProjects,setActiveProjectId,setVersions,setCurrent,setMessages,setPrompt,setMobilePanel,setRevision,setNotice,navigateWorkspace,setCloudStatus,recordCloudFailure,settleCloudPhase,localFailure}:Scope){
  // Keep the account, database and staging storage mode in separate namespaces.
  useEffect(() => {
    if (!authUser || !verifiedAccountReady) return
    let active = true
    const sameOwner = () => active && auth.currentUser?.uid === authUser.uid
    confirmed.current.clear();conflicts.current.clear();acknowledgedCloud.current.clear()
    setCloudStatus('syncing')
    void (async () => {
      try {
        const target = firebaseTarget
        const scope = [target.config.projectId,target.config.firestoreDatabaseId,
          target.mode==='staging'?target.draftStorage:'legacy',authUser.uid]
        let local:Awaited<ReturnType<NonNullable<typeof drafts.current>['load']>> = [],localReadable=true
        try {
          const store = await openOwnerDrafts(scope,sameOwner)
          if (!sameOwner()) { store.close(); return }
          drafts.current = store
          local = await store.load(true)
        } catch {
          localReadable=false;drafts.current?.close()
          drafts.current = null
          if (sameOwner()) setNotice(localFailure)
        }
        if (!sameOwner()) return
        let remote:ProjectRecord[]|null = null
        try {
          if (!navigator.onLine && local.length) throw Error('offline')
          remote = await loadCloudProjects(authUser)
        } catch (error) {
          if (!sameOwner()) return
          const code = String((error as {code?:string})?.code ?? '')
          if (!local.length || (navigator.onLine && !/unavailable|deadline-exceeded|network|offline|Failed to fetch/i.test(code+' '+String(error)))) throw error
          setNotice('Recovered this device’s drafts. Cloud changes are unconfirmed. Reconnect to sync.')
          recordCloudFailure('hydrate',error)
        }
        if (!sameOwner()) return
        const recovered = recoverDrafts(remote,local)
        conflicts.current = recovered.conflicts
        for (const p of remote??[]) {
          confirmed.current.set(p.id,draftContent(p))
          if (p.cloudRevision && !recovered.conflicts.has(p.id)) acknowledgedCloud.current.set(p.id,p.cloudRevision)
        }
        if (!remote) for (const d of local) {
          if (!d.pending) confirmed.current.set(d.project.id,draftContent(d.project))
        }
        const restored = recovered.projects.length ? recovered.projects : initialStore.projects
        const {chosen,redirect,profileProjectId}=hydratedWorkspaceRoute(restored,initialStore.activeId,authUser.uid,window.location,window.history.state,localReadable,remote!==null)
        setProjects(restored)
        setActiveProjectId(chosen.id)
        setVersions(chosen.versions)
        setCurrent(chosen.current)
        setMessages(chosen.messages)
        setPrompt(chosen.messages.length === 0 ? chosen.initialPrompt ?? '' : '')
        setMobilePanel(mobilePlanningPanel(chosen.versions[chosen.current]?.site,chosen.messages,chosen.id,chosen.current))
        if(redirect!==undefined)navigateWorkspace(redirect??undefined,true)
        setRevision(r => r + 1)
        cloudHydratedRef.current = true
        if (!remote) return
        await syncUserProfile(authUser,profileProjectId)
        if(sameOwner())settleCloudPhase('profile')
      } catch(error) {
        if (!sameOwner()) return
        setNotice(recordCloudFailure(cloudHydratedRef.current?'profile':'hydrate',error))
      }
    })()
    return () => {
      active=false
      drafts.current?.close()
      drafts.current=null
      cloudHydratedRef.current=false
      activeAbortRef.current?.abort()
      runTimersRef.current.forEach(id=>window.clearTimeout(id))
      if (runIntervalRef.current) window.clearInterval(runIntervalRef.current)
    }
  }, [authUser,verifiedAccountReady])

}
