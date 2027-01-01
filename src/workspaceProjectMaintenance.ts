import type {Dispatch,SetStateAction,RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site,Version,Message,SelectedElement,LogLevel} from './builderData'
import type {TodoRunState} from './ThinkingTodo'
import {isPlaceholderProjectName,projectDisplayName} from './projectDisplayName'
import {createBlankProject,isEmptyPlanningProject,saveProjectsState,exportProjectBackup,importProjectBackup,type ProjectRecord} from './projectStorage'
import {auth,firebaseTarget} from './firebase'
import {saveCloudProject,deleteCloudProject} from './cloudProjects'
import {openOwnerDrafts,draftContent} from './ownerDrafts'
import {slugifyPage} from './aiClient'
import type {CloudFailure,CloudSyncPhase} from './cloudSyncRecovery'

type StateSetter<T>=Dispatch<SetStateAction<T>>
type Scope={
 projects:ProjectRecord[];activeProject:ProjectRecord;activeProjectId:string;versions:Version[];current:number;messages:Message[];guest:boolean;authUser:User|null
 setNotice:StateSetter<string>;setRenamingActiveProject:StateSetter<boolean>;setEditingProjectName:StateSetter<string>;setProjects:StateSetter<ProjectRecord[]>;persistGuestProjects:(next:ProjectRecord[],id:string)=>void;addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void
 activeRun:unknown;localBuildBusy:boolean;verifiedAccountReady:boolean;cloudHydratedRef:RefObject<boolean>;conflicts:RefObject<Set<string>>;cloudWrites:RefObject<Promise<unknown>>;acknowledgedCloud:RefObject<Map<string,string>>;confirmed:RefObject<Map<string,string>>
 setBackupError:StateSetter<string>;cancelProjectRun:()=>void;setActiveProjectId:StateSetter<string>;setVersions:StateSetter<Version[]>;setCurrent:StateSetter<number>;setMessages:StateSetter<Message[]>;setSelectedItems:StateSetter<SelectedElement[]>;setEditMode:StateSetter<boolean>;setEditDirty:StateSetter<boolean>;setHoverPreviewSite:StateSetter<Site|null>;setRevision:StateSetter<number>;setPrompt:StateSetter<string>;navigateWorkspace:(projectId?:string,replace?:boolean)=>void
 privateAdminOwner:string|null;deletingProjects:RefObject<Set<string>>;cloudSnapshotRef:RefObject<{projects:ProjectRecord[];versions:Version[];current:number;messages:Message[]}>;activeProjectIdRef:RefObject<string>;activeRunMetaRef:RefObject<unknown>;localBuildLock:RefObject<boolean>;mediaTurnRef:RefObject<unknown>;drafts:RefObject<Awaited<ReturnType<typeof openOwnerDrafts>>|null>;settleCloudPhase:(phase:CloudSyncPhase,failure?:CloudFailure,projectId?:string)=>void
}

/** Owner-scoped site naming, explicit backup and deletion; no storage authority changes. */
export function workspaceProjectMaintenance({projects,activeProject,activeProjectId,versions,current,messages,guest,authUser,setNotice,setRenamingActiveProject,setEditingProjectName,setProjects,persistGuestProjects,addLog,activeRun,localBuildBusy,verifiedAccountReady,cloudHydratedRef,conflicts,cloudWrites,acknowledgedCloud,confirmed,setBackupError,cancelProjectRun,setActiveProjectId,setVersions,setCurrent,setMessages,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite,setRevision,setPrompt,navigateWorkspace,privateAdminOwner,deletingProjects,cloudSnapshotRef,activeProjectIdRef,activeRunMetaRef,localBuildLock,mediaTurnRef,drafts,settleCloudPhase}:Scope){
  function renameActiveProject(rawName: string) {
    const trimmed = rawName.trim()
    if (isPlaceholderProjectName(trimmed)||trimmed.length>100) {
      setNotice('Enter a distinct site name up to 100 characters.')
      setRenamingActiveProject(false)
      setEditingProjectName('')
      return
    }
    const next = projects.map(proj =>
      proj.id === activeProjectId ? { ...proj, name: trimmed, updatedAt: new Date().toISOString() } : proj,
    )
    setProjects(next)
    persistGuestProjects(next, activeProjectId)
    setRenamingActiveProject(false)
    setEditingProjectName('')
    setNotice(`Renamed site to ${trimmed}.`)
    addLog('info', 'Project', `Renamed active site to "${trimmed}".`, 'site-root')
  }

  // The index selector does not change the active editor. Rename its exact owner-scoped
  // record; signed-in inactive projects must be saved explicitly, not by the active autosave.
  async function renameHomeProject(projectId: string, rawName: string): Promise<void> {
    const name=rawName.trim()
    if(isPlaceholderProjectName(name)||name.length>100)throw new Error('Enter a distinct site name up to 100 characters.')
    if(activeRun||localBuildBusy)throw new Error('Wait for the current project action to finish.')
    const project=projects.find(p=>p.id===projectId&&!isEmptyPlanningProject(p))
    if(!project)throw new Error('This site is no longer in your workspace.')
    if(name===project.name)return
    const renamed={...project,name,updatedAt:new Date().toISOString(),
      ...(projectId===activeProjectId?{versions,current,messages}:{})}
    if(guest&&!auth.currentUser){
      const next=projects.map(p=>p.id===projectId?renamed:p)
      if(!saveProjectsState(next,activeProjectId))throw new Error('Local storage is full. The site name was not saved.')
      setProjects(next)
      return
    }
    if(!authUser||!verifiedAccountReady||!cloudHydratedRef.current||auth.currentUser?.uid!==authUser.uid)
      throw new Error('Your private workspace is not ready. Reopen it before renaming.')
    if(conflicts.current.has(projectId)) throw Error('Review your local and cloud copies before renaming.')
    const owner=authUser.uid
    const write=cloudWrites.current.catch(()=>{}).then(async()=>{
      if(auth.currentUser?.uid!==owner||!cloudHydratedRef.current)throw new Error('Your private workspace changed. No rename was requested.')
      const result=await saveCloudProject(authUser,{...renamed,cloudRevision:acknowledgedCloud.current.get(projectId)??renamed.cloudRevision})
      if(auth.currentUser?.uid!==owner||!cloudHydratedRef.current)throw new Error('The workspace changed before the save could be displayed.')
      confirmed.current.set(projectId,draftContent(renamed))
      acknowledgedCloud.current.set(projectId,result.revision)
      setProjects(prev=>prev.map(p=>p.id===projectId?{...p,name,updatedAt:renamed.updatedAt,cloudRevision:result.revision}:p))
    })
    cloudWrites.current=write
    await write
  }

  function downloadPrivateBackup() {
    const snapshot={...activeProject,versions,current,messages}
    const url=URL.createObjectURL(new Blob([exportProjectBackup(snapshot)],{type:'application/json'}))
    const link=document.createElement('a')
    link.href=url; link.download=slugifyPage(activeProject.name)+'-private-project.json'; link.click()
    window.setTimeout(()=>URL.revokeObjectURL(url),1000)
  }

  async function importPrivateBackup(file: File) {
    if (!authUser || auth.currentUser?.uid!==authUser.uid || !cloudHydratedRef.current) return
    setBackupError('')
    try {
      if(file.size>20_000_000) throw new Error('Project backup exceeds the import size limit.')
      const project=importProjectBackup(await file.text(), authUser.uid)
      if(auth.currentUser?.uid!==authUser.uid || !cloudHydratedRef.current) return
      const saved=await saveCloudProject(authUser,project)
      project.cloudRevision=saved.revision
      acknowledgedCloud.current.set(project.id,saved.revision)
      if(auth.currentUser?.uid!==authUser.uid || !cloudHydratedRef.current) return
      cancelProjectRun()
      setProjects(prev=>[project,...prev.filter(p=>!isEmptyPlanningProject(p))])
      setActiveProjectId(project.id); setVersions(project.versions); setCurrent(project.current); setMessages(project.messages)
      setSelectedItems([]);setEditMode(false);setEditDirty(false);setHoverPreviewSite(null);setRevision(r=>r+1)
      navigateWorkspace(project.id);setNotice('Private project imported into this account.')
    }catch(error){if(auth.currentUser?.uid===authUser.uid){const message=error instanceof Error?error.message:'Project import failed.';setNotice(message);setBackupError(message)}}
  }

  async function deleteProject(projectId: string) {
    if(authUser&&firebaseTarget.mode==='staging'){
      if(firebaseTarget.draftStorage!=='firebase-owner-direct'||!verifiedAccountReady||!cloudHydratedRef.current||auth.currentUser?.uid!==authUser.uid||privateAdminOwner===authUser.uid){setNotice('Private deletion requires the verified owner workspace. No site was deleted.');return}
      if(deletingProjects.current.has(projectId))return
      const latest=()=>{const snap=cloudSnapshotRef.current,p=snap.projects.find(p=>p.id===projectId);return p&&activeProjectIdRef.current===projectId?{...p,versions:snap.versions,current:snap.current,messages:snap.messages}:p}
      const before=latest(),expected=acknowledgedCloud.current.get(projectId)
      if(!before||!expected||conflicts.current.has(projectId)||confirmed.current.get(projectId)!==draftContent(before)||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current){setNotice('Wait for the exact site to finish saving before deleting it. No site was deleted.');return}
      if(!window.confirm(`Delete ${projectDisplayName(before)} from My Sites? The saved history will be retained in private recovery.`))return
      const sameOwner=()=>auth.currentUser?.uid===authUser.uid&&cloudHydratedRef.current
      deletingProjects.current.add(projectId)
      const store=drafts.current
      try{
        const work=cloudWrites.current.catch(()=>{}).then(async()=>{
          const target=latest()
          if(!sameOwner()||!target||draftContent(target)!==draftContent(before)||acknowledgedCloud.current.get(projectId)!==expected)throw Error('Site changed before deletion.')
          await deleteCloudProject(authUser,projectId,expected)
          if(!sameOwner())return
          const retainConcurrentEdit=async()=>{
            const after=latest()
            if(after&&draftContent(after)===draftContent(before))return false
            conflicts.current.add(projectId)
            if(after)try{await store?.save(after,true)}catch{}
            if(sameOwner())setNotice('The saved site was deleted, but an unsaved edit remains on this device. Export it before leaving.')
            return true
          }
          if(await retainConcurrentEdit()||!sameOwner())return
          // Keep the exact encrypted local checkpoint as nonpending, so normal
          // hydration hides it with the tombstoned remote record, not as unsent work.
          // Never physically remove local recovery bytes during this operation.
          let checkpointConfirmed=true
          try{if(!store)throw Error('Local recovery unavailable');await store.save({...before,cloudRevision:expected},false)}catch{checkpointConfirmed=false}
          if(!sameOwner()||await retainConcurrentEdit()||!sameOwner())return
          confirmed.current.delete(projectId);acknowledgedCloud.current.delete(projectId)
          const remaining=cloudSnapshotRef.current.projects.filter(p=>p.id!==projectId)
          if(!remaining.length)remaining.push(createBlankProject())
          setProjects(remaining)
          if(activeProjectIdRef.current===projectId){
            const next=remaining[0];cancelProjectRun();setActiveProjectId(next.id);setVersions(next.versions);setCurrent(next.current);setMessages(next.messages);setPrompt(next.initialPrompt??'');setSelectedItems([]);setEditMode(false);setEditDirty(false);setHoverPreviewSite(null);navigateWorkspace(next.id,true);setRevision(r=>r+1)
          }
          setNotice('Deleted '+before.name+'.'+(!checkpointConfirmed?' Local recovery checkpoint could not be confirmed.':''));settleCloudPhase('save',undefined,projectId)
        })
        cloudWrites.current=work;await work
      }catch{if(sameOwner())setNotice('Could not verify site deletion. No local project was removed; reload your sites to check.')}
      finally{deletingProjects.current.delete(projectId)}
      return
    }
    if (projects.length <= 1) return
    const target = projects.find(p => p.id === projectId)
    const remaining = projects.filter(p => p.id !== projectId)
    setProjects(remaining)
    const nextActive = activeProjectId === projectId ? remaining[0] : remaining.find(p => p.id === activeProjectId) ?? remaining[0]
    if (activeProjectId === projectId) {
      cancelProjectRun()
      navigateWorkspace(nextActive.id, true)
      setActiveProjectId(nextActive.id)
      setVersions(nextActive.versions)
      setCurrent(Math.min(nextActive.current, nextActive.versions.length - 1))
      setMessages(nextActive.messages)
      setSelectedItems([])
      setRevision(r => r + 1)
    }
    persistGuestProjects(remaining, nextActive.id)
    if (authUser) {
      void deleteCloudProject(authUser, projectId).then(()=>drafts.current?.remove(projectId)).catch(() => {
        setNotice('Deleted locally, could not delete from cloud.')
      })
    }
    setNotice(`Deleted ${target?.name ?? 'project'}.`)
  }

  return {renameActiveProject,renameHomeProject,downloadPrivateBackup,importPrivateBackup,deleteProject}
}
