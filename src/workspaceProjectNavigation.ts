import type {Dispatch,SetStateAction,RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site,Version,Message,SelectedElement,LogLevel,RetryAction,TodoStepItem} from './builderData'
import type {TodoRunState} from './ThinkingTodo'
import type {GraphTimelineSnapshot} from './dependencyTimeline'
import type {RepairQuestionBinding} from './repairQuestion'
import {createBlankProject,isEmptyPlanningProject,type ProjectRecord} from './projectStorage'
import {workspaceHref} from './workspaceRoute'
import {mobilePlanningPanel} from './mobilePlanningPanel'
import {validateHomeAttachment,homeRevisionKey} from './homeComposerContext'
import {auth} from './firebase'

type Set<T>=Dispatch<SetStateAction<T>>
type Scope={
 transitionWorkspace:(nextView:'home'|'builder',nextProject:string|null,verifiedBuild?:boolean,opening?:'new'|'saved')=>boolean
 setWorkspaceView:Set<'home'|'builder'>;launchLockRef:RefObject<boolean>
 brandKitReviewSerial:RefObject<number>;repairDraftRef:RefObject<RepairQuestionBinding|null>
 homeHandoffRef:RefObject<{kind:'new'|'selected';projectId:string;owner:string|null;text:string;revisionKey:string}|null>
 setPendingAttachment:Set<{name:string;kind:'image'|'video';file:File}|null>
 activeAbortRef:RefObject<AbortController|null>;activeRunMetaRef:RefObject<{prompt:string;target?:string;startedAt:number;retryBaseVersion?:number;retryAction?:RetryAction;steps:TodoStepItem[]}|null>
 runTimersRef:RefObject<number[]>;runIntervalRef:RefObject<number|null>;clearAiSkeleton:()=>void
 setActiveRun:Set<{prompt:string;target?:string;run:TodoRunState;dependencyTimeline?:GraphTimelineSnapshot}|null>
 projects:ProjectRecord[];activeProjectId:string;authUser:User|null
 setProjectsOpen:Set<boolean>;setPrompt:Set<string>;setMobilePanel:Set<'chat'|'preview'>;setPublishModalOpen:Set<boolean>;setPublishTarget:Set<{site:Site;versionIndex:number}|null>;setDrawerView:Set<'logs'|'map'>
 setActiveProjectId:Set<string>;setVersions:Set<Version[]>;setCurrent:Set<number>;setMessages:Set<Message[]>;setSelectedItems:Set<SelectedElement[]>;setEditMode:Set<boolean>;setEditDirty:Set<boolean>;setHoverPreviewSite:Set<Site|null>;setRevision:Set<number>;setNotice:Set<string>
 addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void
 setLocalBuildError:Set<string>;siteRef:RefObject<Site>;versionsRef:RefObject<Version[]>;currentRef:RefObject<number>;setExpanded:Set<boolean>;setDrawerOpen:Set<boolean>;setProjects:Set<ProjectRecord[]>;activeProjectIdRef:RefObject<string>;persistGuestProjects:(next:ProjectRecord[],id:string)=>void
}

/** Scoped workflow actions; the editor retains its existing state and hook lifecycle. */
export function workspaceProjectNavigation({transitionWorkspace,setWorkspaceView,launchLockRef,brandKitReviewSerial,repairDraftRef,homeHandoffRef,setPendingAttachment,activeAbortRef,activeRunMetaRef,runTimersRef,runIntervalRef,clearAiSkeleton,setActiveRun,projects,activeProjectId,authUser,setProjectsOpen,setPrompt,setMobilePanel,setPublishModalOpen,setPublishTarget,setDrawerView,setActiveProjectId,setVersions,setCurrent,setMessages,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite,setRevision,setNotice,addLog,setLocalBuildError,siteRef,versionsRef,currentRef,setExpanded,setDrawerOpen,setProjects,activeProjectIdRef,persistGuestProjects}:Scope){
  function navigateWorkspace(projectId?: string, replace = false, verifiedBuild = false, opening:'new'|'saved'='saved') {
    const href = workspaceHref(projectId)
    const nextView=projectId?'builder':'home'
    transitionWorkspace(nextView,projectId??null,verifiedBuild,opening)
    if (window.location.pathname + window.location.search !== href) {
      if (replace) window.history.replaceState(null, '', href)
      else window.history.pushState(null, '', href)
    }
    setWorkspaceView(nextView)
    if (!projectId) launchLockRef.current = false
  }

  function cancelProjectRun() {
    brandKitReviewSerial.current++
    repairDraftRef.current=null
    homeHandoffRef.current=null
    setPendingAttachment(null)
    activeAbortRef.current?.abort()
    activeAbortRef.current = null
    activeRunMetaRef.current = null
    runTimersRef.current.forEach(id => window.clearTimeout(id))
    runTimersRef.current = []
    if (runIntervalRef.current) window.clearInterval(runIntervalRef.current)
    runIntervalRef.current = null
    clearAiSkeleton()
    setActiveRun(null)
  }

  function switchProject(projectId: string, navigate = true) {
    const target = projects.find(p => p.id === projectId)
    if (!target || isEmptyPlanningProject(target)) {
      setProjectsOpen(false)
      if(navigate)navigateWorkspace(undefined,true)
      return
    }
    if (navigate) navigateWorkspace(target.id)
    if (target.id === activeProjectId) {
      setProjectsOpen(false)
      return
    }
    cancelProjectRun()
    setPrompt(target.messages.length === 0 ? target.initialPrompt ?? '' : '')
    setMobilePanel(mobilePlanningPanel(target.versions[target.current]?.site,target.messages,target.id,target.current))
    setPublishModalOpen(false)
    setPublishTarget(null)
    setDrawerView('logs')
    setActiveProjectId(target.id)
    setVersions(target.versions)
    setCurrent(Math.min(target.current, target.versions.length - 1))
    setMessages(target.messages)
    setSelectedItems([])
    setEditMode(false)
    setEditDirty(false)
    setHoverPreviewSite(null)
    setRevision(r => r + 1)
    setProjectsOpen(false)
    setNotice(`Switched to ${target.name}.`)
    addLog('info', 'Project', `Opened ${target.name} (V${target.current + 1}).`)
  }

  function createProject(firstPrompt: string) {
    const text = firstPrompt.trim()
    if (!text) return
    const name = 'Untitled project'
    setNotice('') // Clear stale notice before persisting; preserve a real storage failure.
    setLocalBuildError('')
    cancelProjectRun()
    const created = { ...createBlankProject(name, text), homePlanning: false }
    // Drop only unused empty placeholders, not actual customer projects.
    const next = [created, ...projects.filter(p => !isEmptyPlanningProject(p))]
    // Exact blank snapshot must be ready synchronously before the first request runs.
    siteRef.current = created.versions[0].site
    versionsRef.current = created.versions
    currentRef.current = 0
    setPrompt('')
    setMobilePanel('chat')
    setExpanded(false)
    setDrawerOpen(false)
    setPublishModalOpen(false)
    setPublishTarget(null)
    setDrawerView('logs')
    setProjects(next)
    activeProjectIdRef.current=created.id
    setActiveProjectId(created.id)
    setVersions(created.versions)
    setCurrent(0)
    setMessages([])
    setSelectedItems([])
    setEditMode(false)
    setEditDirty(false)
    setHoverPreviewSite(null)
    setProjectsOpen(false)
    setRevision(r => r + 1)
    persistGuestProjects(next, created.id)
    // Home is only the handoff. Persist the exact brief, then navigate. The
    // first planning request starts once the exact builder is fully settled.
    homeHandoffRef.current={kind:'new',projectId:created.id,owner:authUser?.uid??null,text,revisionKey:homeRevisionKey(created)}
    navigateWorkspace(created.id,false,false,'new')
    // Header identifies the new project; the diagnostic receipt is sufficient.
    addLog('info', 'Project', `Created new project ${created.name}.`)
  }

  function startFromHome(firstPrompt: string, attachment?: File) {
    if (!firstPrompt.trim() || launchLockRef.current) return
    launchLockRef.current = true
    createProject(firstPrompt)
    if (attachment && !validateHomeAttachment(attachment)) setPendingAttachment({ name: attachment.name, kind: attachment.type.startsWith('video/')?'video':'image', file: attachment })
  }

  function openHomeProject(projectId: string, text?: string, attachment?: File) {
    const project = projects.find(p => p.id === projectId && !isEmptyPlanningProject(p))
    if (!project || (authUser ? auth.currentUser?.uid !== authUser.uid : !!auth.currentUser)) return
    switchProject(projectId)
    // Resuming an existing unresolved initial questionnaire must reveal it,
    // even when the chosen project is already active behind the home route.
    if(mobilePlanningPanel(project.versions[project.current]?.site,project.messages,project.id,project.current)==='chat'){setMobilePanel('chat');setExpanded(false);setDrawerOpen(false);setDrawerView('logs')}
    if (text !== undefined) {
      setPrompt('')
      setMobilePanel('chat')
      if(text.trim())homeHandoffRef.current={kind:'selected',projectId,owner:authUser?.uid??null,text:text.trim(),revisionKey:homeRevisionKey(project)}
    }
    setProjects(prev=>prev.map(p=>p.id===projectId&&p.homePlanning?{...p,homePlanning:false}:p))
    if (attachment && !validateHomeAttachment(attachment)) {
      setPendingAttachment({name: attachment.name,kind: attachment.type.startsWith('video/')?'video':'image',file:attachment})
      setMobilePanel('chat')
    } else if (projectId !== activeProjectId) setPendingAttachment(null)
  }

  return {navigateWorkspace,cancelProjectRun,switchProject,createProject,startFromHome,openHomeProject}
}
