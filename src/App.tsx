import {WorkspaceOrdinaryChat} from './components/ordinary-chat/WorkspaceOrdinaryChat'
import {useWorkspaceRunLifecycle,useWorkspaceChatAutoScroll} from './useWorkspaceRunLifecycle'
import {workspacePromptDispatcher} from './workspacePromptDispatcher'
import {workspaceComposerActions} from './workspaceComposerActions'
import {useWorkspaceComposerSuggestions} from './useWorkspaceComposerSuggestions'
import {useWorkspaceHomePromptHandoff} from './useWorkspaceHomePromptHandoff'
import {useWorkspaceComposerState} from './useWorkspaceComposerState'
import {useWorkspaceRequestState} from './useWorkspaceRequestState'
import {useWorkspaceConversation} from './useWorkspaceConversation'
import {workspacePlanQuestionnaireActions} from './workspace-interaction/workspacePlanQuestionnaireActions'
import {workspaceCapabilityQuestionnaireActions} from './workspace-interaction/workspaceCapabilityQuestionnaireActions'
import {workspacePageActions} from './workspace-interaction/workspacePageActions'
import {workspaceBrandActions} from './workspace-interaction/workspaceBrandActions'
import {workspaceMessageActions} from './workspace-interaction/workspaceMessageActions'
import {workspaceProjectMaintenance} from './workspaceProjectMaintenance'
import {workspaceMediaActions} from './workspaceMediaActions'
import {workspaceProjectNavigation} from './workspaceProjectNavigation'
import {type BuilderEditBrief} from './builderEditBrief'
import {OWNER_LOCAL_ONLY} from './localOnlyMode'
import {canonicalJson} from './releaseProtocol'
import {bindSiteNeoDagScope} from './siteNeoDependencyDag'
import {neoIdForNode} from './neoDependencyDag'
import {workspaceApprovedLocalPlanActions} from './workspaceApprovedLocalPlanActions'
import {useCloudStatus} from './workspace-owner/useCloudStatus'
import {useOwnerPersistence} from './workspace-owner/useOwnerPersistence'
import {useGuestPersistence} from './workspace-owner/useGuestPersistence'
import {useGuestRecovery} from './workspace-owner/useGuestRecovery'
import {deriveProjectChecklist} from './projectChecklist'
import {workspaceMediaAttachmentActions} from './workspaceMediaAttachmentActions'
import {WorkspaceEditor} from './components/WorkspaceEditor'
import {ProjectPreviewCanvas} from './components/ProjectPreviewCanvas'
import {useAccountDepContext} from './useAccountDepContext'
import {useOwnedProjectGraphWorkspace} from './project-graph/useProjectGraphWorkspace'
import {createSiteAdoptionPort} from './project-graph/site-adoption'
import {commitWorkspaceSite} from './workspaceSiteCommit'
import {WorkspaceSiteMap} from './components/WorkspaceSiteMap'
import {WorkspaceSiteDiagnostics} from './components/WorkspaceSiteDiagnostics'
import {useWorkspaceRouteEntrance,useWorkspaceInitialRoute} from './useWorkspaceRouteEntrance'
import {WorkspaceHistoryDrawer} from './components/WorkspaceHistoryDrawer'
import {useScopedHistory} from './useScopedHistory'
import {WorkspaceSystemDiagnostics} from './components/WorkspaceSystemDiagnostics'
import {useWorkspaceSystemPresentation} from './useWorkspaceSystemPresentation'
import {WorkspaceSystemView} from './components/WorkspaceSystemView'
import {WorkspaceSystemDrawers} from './components/WorkspaceSystemDrawers'
import {WorkspaceSystemUnavailable} from './components/WorkspaceSystemUnavailable'
import {WorkspaceSystemChat} from './components/WorkspaceSystemChat'
import {WorkspaceNotice} from './components/WorkspaceNotice'
import {nextLeafAction,type BuilderNextAction} from './builderNextActions'
import {exportWorkspaceSite} from './workspaceSiteExport'
import {useWorkspaceReleaseState} from './useWorkspaceReleaseState'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminAccess'
import {useSystemEditorScope} from './useSystemEditorScope'
import {SYSTEM_PROJECT_ID} from './protectedSystemProject'
import {queueQuestionBlock as composerQuestionBlock} from './promptQueue'
import { RESPONSIVE_LEAF_ID, responsiveKey, validResponsiveEvidence, verifyResponsiveSite, type ResponsiveEvidence } from './responsiveVerification'
import { GRAPH_RECIPE_VERSION } from './graphSiteCompiler'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  buildDependencyMap,
  type AccountViewId,
} from './dependencyMap'
import {WorkspaceBuilderHeader} from './components/WorkspaceBuilderHeader'
import {WorkspacePreviewToolbar} from './components/WorkspacePreviewToolbar'
import {WorkspaceSitePublishReview} from './components/WorkspaceSitePublishReview'
import {WorkspaceSiteAccountDialog} from './components/WorkspaceSiteAccountDialog'
import {WorkspaceSelectionActionsMenu} from './components/WorkspaceSelectionActionsMenu'
import {mobilePlanningPanel} from './mobilePlanningPanel'
import {PlanningWorkingMap} from './components/PlanningWorkingMap'
import {resolveNewerBuiltVersion} from './revisionCoherence'
import {bindAxiomInstancePair,type AxiomInstancePair} from './axiomSiteInstance'
import {OnboardingTour,readTourPersistence} from './components/OnboardingTour'
import {mapLeafAction} from './mapLeafAction'
import {auth,firebaseTarget} from './firebase'
import {WorkspaceIdentityBoundary,type WorkspaceIdentityProps} from './workspaceIdentityBoundary'
import { type AiImageOption } from './ImageABCard'
import { type CustomLogoSpec, type LogoPairRequest } from './logoStudio'
import { type BrandingTabId } from './SiteBrandingCard'
import {projectDisplayName} from './projectDisplayName'
import {capabilityReleaseBlockers,type CapabilityBindings} from './capabilityInstallFlow'
import {workspaceVerifiedRepairActions} from './workspaceVerifiedRepairActions'
import {workspaceMapOwnerInputActions} from './workspaceMapOwnerInputActions'
import {workspaceResponsiveRepairActions} from './workspaceResponsiveRepairActions'
import {workspaceMapDiagnosticActions} from './workspaceMapDiagnosticActions'
import {workspaceSiteDagActions} from './workspaceSiteDagActions'
import {workspaceGoalPassActions} from './workspaceGoalPassActions'
import {workspaceTypedGraphEditActions} from './workspaceTypedGraphEditActions'
import {workspacePlanRunActions} from './workspacePlanRunActions'
import {stopWorkspaceActiveRun} from './workspaceStopRun'
import {workspaceContentActions} from './workspaceContentActions'
import {useWorkspaceSelectionState} from './useWorkspaceSelectionState'
import {workspaceEditorActions} from './workspaceEditorActions'
import {workspaceGraphPairActions} from './workspaceGraphPairActions'
import {workspacePreviewPairActions} from './workspacePreviewPairActions'
import {workspaceFirstDraftPairActions} from './workspaceFirstDraftPairActions'
import {useWorkspacePreviewEvents} from './useWorkspacePreviewEvents'
import {useWorkspacePreviewBridge} from './useWorkspacePreviewBridge'
import {useWorkspacePreviewDocument} from './useWorkspacePreviewDocument'
import { type VisualPreset } from './VisualABCard'
import { WaveguideBackground } from './WaveguideBackground'
import { readSavedTimeline } from './dependencyTimeline'
import {StudioLoader} from './components/StudioLoader'
import {renderWorkspaceEntryGate,renderGuestHandoffStatus} from './components/WorkspaceEntryGate'
import {WorkspaceHomeRoute} from './components/WorkspaceHomeRoute'
import { PortalTransition } from './components/PortalTransition'
import { DOJO_RUNTIME_NODE_ID, DOJO_UNAVAILABLE,isDojoUnavailableMessage } from './dojoCapabilities'
import { readWorkspaceLocation, workspaceRouteProject, isSystemGraphLocation, SYSTEM_PREVIEW_HREF, systemWorkspaceReturnState, systemWorkspaceReturnProject } from './workspaceRoute'
import {
  assets,
  getActivePage,
  normalizeSite,
  original,
  type LogEntry,
  type LogFilter,
  type LogLevel,
  type Site,
  type Version,
} from './builderData'

function formatTime() {
  return new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

/** The owner is the lifecycle boundary for every editor state, ref, async callback and cache. */
export default function App() {
  return <WorkspaceIdentityBoundary Workspace={WorkspaceApp}/>
}

export function WorkspaceApp({ authUser,guestHandoff,onGuestHandoff,guestHandoffError,onGuestHandoffError }: WorkspaceIdentityProps) {
  const guest = authUser === null
  const {initialStore,projects,setProjects,workspaceView,setWorkspaceView,activeProjectId,setActiveProjectId,guestInventoryUnavailable}=useWorkspaceInitialRoute(guest)
  const {workspaceViewRef,workspaceProjectRef,routeTargetRef,routeLoading,routePreviewReady,setRoutePreviewReady,routeParticleKey,routeScene,showRouteLoader,transitionWorkspace,finishRouteLoader}=useWorkspaceRouteEntrance(workspaceView,activeProjectId)
  const launchLockRef = useRef(false)
  const homeHandoffRef=useRef<{kind:'new'|'selected';projectId:string;owner:string|null;text:string;revisionKey:string}|null>(null)
  const activeProject = projects.find(p => p.id === activeProjectId) ?? projects[0]

  const [versions, setVersions] = useState<Version[]>(activeProject.versions)
  const [current, setCurrent] = useState<number>(activeProject.current)
  const {messages,setMessages,messageClock,conversationMemory,chatRollup,memoryExpanded,setMemoryExpanded,localMessagesRef}=useWorkspaceConversation(activeProject,activeProjectId,versions,current,authUser)
  const {localBuildLock,localBuildBusy,setLocalBuildBusy,neoDagMapRun,setNeoDagMapRun,neoDagUndo,goalUndo,localBuildError,setLocalBuildError,planningProgress,setPlanningProgress,prompt,setPrompt,repairDraftRef,brandKitReviewSerial,brandKitApprovalLock,attemptedAutomaticRepairs,requestedTodo,setRequestedTodo,automaticRepairBlocked,setAutomaticRepairBlocked}=useWorkspaceRequestState(activeProject)
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')
  const [mobilePanel, setMobilePanel] = useState<'chat' | 'preview'>(() => mobilePlanningPanel(activeProject.versions[activeProject.current]?.site,activeProject.messages,activeProject.id,activeProject.current))
  const [expanded, setExpanded] = useState(false)
  const mobileChatToggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const small = window.matchMedia('(max-width:1023px)')
    const update = () => { if (small.matches) { setExpanded(false); if(mobilePlanningPanel(siteRef.current,localMessagesRef.current,activeProjectIdRef.current,currentRef.current)==='chat')setMobilePanel('chat') } }
    update(); small.addEventListener('change', update)
    return () => small.removeEventListener('change', update)
  }, [])
  const [revision, setRevision] = useState(0)
  const [wavePulse, setWavePulse] = useState(0)
  const [notice, setNotice] = useState('')
  const [backupError,setBackupError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [historyOpen,setHistoryOpen]=useScopedHistory(isSystemGraphLocation(window.location)?'system:'+(authUser?.uid??'pending'):'site:'+activeProjectId)
  const [accountOpen, setAccountOpen] = useState(false)
  const [privateAdminOwner,setPrivateAdminOwner]=useState<string|null>(null)
  const systemUser=authUser&&privateAdminOwner===authUser.uid?authUser:null
  const systemScope=useSystemEditorScope(systemUser)
  const sourceHomeHandoff=useRef<{owner:string;text:string;attachment?:File}|null>(null)
  useEffect(()=>{if(sourceHomeHandoff.current?.owner!==authUser?.uid)sourceHomeHandoff.current=null},[authUser?.uid])
  const systemPresentation=useWorkspaceSystemPresentation(systemUser,systemScope,{setMobilePanel,setNotice})

  const [verifiedPlatformAdmin,setVerifiedPlatformAdmin]=useState(false)
  const privateAdminToken=useMemo(()=>async()=>{
    if(!authUser||auth.currentUser?.uid!==authUser.uid)throw Error('Account changed.')
    const token=await authUser.getIdToken()
    if(auth.currentUser?.uid!==authUser.uid)throw Error('Account changed.')
    return token
  },[authUser])
  const adminRouteAttempt=useRef(0),[systemRouteEpoch,setSystemRouteEpoch]=useState(0)
  const openPrivateAdmin=useCallback(()=>{if(!authUser||auth.currentUser?.uid!==authUser.uid)return;const attempt=++adminRouteAttempt.current,from=window.location.pathname+window.location.search;void checkOwnerAdminGraphAccess(authUser).then(allowed=>{if(adminRouteAttempt.current!==attempt||auth.currentUser?.uid!==authUser.uid||window.location.pathname+window.location.search!==from)return;if(!allowed){setVerifiedPlatformAdmin(false);setNotice('Verified Super Admin graph access is unavailable.');return}if(!isSystemGraphLocation(window.location)){const returnProject=workspaceViewRef.current==='builder'?workspaceProjectRef.current??undefined:undefined;window.history.pushState(systemWorkspaceReturnState(authUser.uid,returnProject),'',SYSTEM_PREVIEW_HREF);setMobilePanel('preview')}showRouteLoader({portal:false});setPrivateAdminOwner(authUser.uid)}).catch(()=>{})},[authUser])
  useEffect(()=>{setVerifiedPlatformAdmin(false);if(!authUser)return;let active=true;const check=()=>{void checkOwnerAdminGraphAccess(authUser).then(ok=>{if(active){setVerifiedPlatformAdmin(ok)}})};check();window.addEventListener('ourstudio-local-admin-paired',check);window.addEventListener('focus',check);return()=>{active=false;window.removeEventListener('ourstudio-local-admin-paired',check);window.removeEventListener('focus',check)}},[authUser?.uid,privateAdminToken])
  const closePrivateAdmin=(homeOnly=false)=>{adminRouteAttempt.current++;const requested=homeOnly||!authUser?undefined:systemWorkspaceReturnProject(window.history.state,authUser.uid);const target=requested&&(!cloudHydratedRef.current||projects.some(p=>p.id===requested))?requested:undefined;setPrivateAdminOwner(null);if(target&&projects.some(p=>p.id===target))switchProject(target,false);navigateWorkspace(target,true);showRouteLoader({portal:false,waitForPreview:Boolean(target)})}

  const [projectsOpen, setProjectsOpen] = useState(false)
  const [pagesOpen, setPagesOpen] = useState(false)
  const [deviceOpen, setDeviceOpen] = useState(false)
  const [newPageName, setNewPageName] = useState('')
  const [hoverPreviewSite, setHoverPreviewSite] = useState<Site | null>(null)
  const graphPairPreviewEpoch=useRef(0)
  const [graphPairFocus,setGraphPairFocus]=useState<{project:string;version:number;index:number;choice:'A'|'B'}|null>(null)
  const [abClickSpotlight, setAbClickSpotlight] = useState<{ label: string; ids: string[] } | null>(null)
  const [noticeUndoIndex, setNoticeUndoIndex] = useState<number | null>(null)
  const abSpotlightTimerRef = useRef<number | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [logFilter, setLogFilter] = useState<LogFilter>('all')
  const [composerDragActive, setComposerDragActive] = useState(false)
  const [logoStudioOpen, setLogoStudioOpen] = useState(false)
  const [brandingTab, setBrandingTab] = useState<BrandingTabId>('logo')
  const [drawerView, setDrawerView] = useState<'logs' | 'map'>('logs')
  const [isolatedDepNodeId, setIsolatedDepNodeId] = useState<string | null>(null)
  const [mapFocusKey, setMapFocusKey] = useState(0)
  const [mapInitialTodo,setMapInitialTodo]=useState(false)
  const [renamingActiveProject, setRenamingActiveProject] = useState(false)
  const [editingProjectName, setEditingProjectName] = useState('')
  const [verifiedAccountReady,setVerifiedAccountReady]=useState(Boolean(authUser?.emailVerified))
  const [authModalOpen, setAuthModalOpen] = useState(Boolean(authUser&&!authUser.emailVerified))
  const [authModalView, setAuthModalView] = useState<AccountViewId>(authUser&&!authUser.emailVerified?'verify':'signin')
  const {publishModalOpen,setPublishModalOpen,publishConnectionsOpen,setPublishConnectionsOpen,domainDraftAt,updateDomainDraft,publishCompletion,setPublishCompletion,publishProgress,setPublishProgress,publishTarget,setPublishTarget}=useWorkspaceReleaseState(authUser?.uid??null,activeProjectId,current)
  const activeProjectIdRef = useRef(activeProjectId)
  activeProjectIdRef.current = activeProjectId
  const {rewindConfirm,setRewindConfirm,pendingAttachment,setPendingAttachment,activeRun,setActiveRun,builderComposerFocused,setBuilderComposerFocused,builderAttachmentOpen,setBuilderAttachmentOpen,mediaTurnRef,mediaTurn,setMediaTurn}=useWorkspaceComposerState(activeProjectId,current)
  const [authTick, setAuthTick] = useState(0)
  const {cloudStatus,setCloudStatus,cloudFailures,cloudFailuresRef,cloudRetryInFlight,settleCloudPhase,recordCloudFailure}=useCloudStatus(guest)
  const accountDepContext=useAccountDepContext(authUser,authTick,cloudStatus,cloudFailures,activeProjectId)
  const openAuthModal = (view: AccountViewId = 'signin') => {
    if(OWNER_LOCAL_ONLY){setNotice('Cloud accounts are disabled in the owner-local build.');return}
    setAuthModalView(view)
    setAuthModalOpen(true)
  }
  useEffect(()=>{if(OWNER_LOCAL_ONLY||!isSystemGraphLocation(window.location))return;if(!authUser){setAuthModalView('signin');setAuthModalOpen(true);return}if(verifiedAccountReady&&verifiedPlatformAdmin&&privateAdminOwner!==authUser.uid){setAuthModalOpen(false);openPrivateAdmin()}},[authUser?.uid,verifiedAccountReady,verifiedPlatformAdmin,privateAdminOwner,systemRouteEpoch,openPrivateAdmin])
  const {cloudHydratedRef,projectGraphWorkspace}=useOwnedProjectGraphWorkspace(authUser,{...activeProject,versions,current},activeProjectId,!!(authUser&&verifiedAccountReady&&privateAdminOwner!==authUser.uid&&workspaceView==='builder'),()=>activeProjectIdRef.current,createSiteAdoptionPort(()=>auth.currentUser===authUser&&authUser&&cloudHydratedRef.current&&versionsRef.current[currentRef.current]&&(siteRef.current===versionsRef.current[currentRef.current].site||canonicalJson(siteRef.current)===canonicalJson(normalizeSite(versionsRef.current[currentRef.current].site)))?{ownerUid:authUser.uid,projectId:activeProjectIdRef.current,index:currentRef.current,version:versionsRef.current[currentRef.current],nextIndex:versionsRef.current.length}:null,(next,label,leaf)=>{const old=currentRef.current;commitSite(next,label,'Dojo / Neo','Exact authorized graph candidate adopted in the draft. Private sync remains separate.',leaf);setNoticeUndoIndex(old);setMobilePanel('preview')}))
  const {runTimersRef,runIntervalRef,activeAbortRef,activeRunMetaRef}=useWorkspaceRunLifecycle()
  const [logs, setLogs] = useState<LogEntry[]>(() => {
    const latest = activeProject.messages.at(-1)
    const restoredRuntimeBlock = readSavedTimeline(latest?.dependencyTimeline)?.state === 'blocked' &&
      latest?.todo?.stepItems?.some(step => isDojoUnavailableMessage(step.error??''))
    return [
      ...(restoredRuntimeBlock ? [{ id: 2, level: 'error' as const, source: 'Dojo runtime', message: DOJO_UNAVAILABLE, time: formatTime(), depNodeId: DOJO_RUNTIME_NODE_ID }] : []),
      { id: 1, level: 'info', source: 'Preview', message: activeProject.versions[activeProject.current]?.site.buildPhase === 'awaiting-clarification' ? 'Planning workspace ready. No website built.' : `Rendered ${activeProject.name} draft (Version ${activeProject.current + 1}).`, time: formatTime() },
    ]
  })
  const nextLogId = useRef(3)
  const dragDepthRef = useRef(0)
  const accountRef = useRef<HTMLDivElement>(null)
  const projectsRef = useRef<HTMLDivElement>(null)
  const pagesMenuRef = useRef<HTMLDivElement>(null)
  const deviceMenuRef = useRef<HTMLDivElement>(null)
  const chat = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const enhancedBuilderDraft=useRef<{brief:BuilderEditBrief;owner:string|null;projectId:string;version:number;site:string}|null>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const mapPreviewFocusRef=useRef<{projectId:string;version:number;pageId:string;elementId:string}|null>(null)
  const rawSite=versions[Math.min(current,versions.length-1)]?.site??original
  const site=useMemo(()=>normalizeSite(rawSite),[rawSite])
  const hasDraft = site.buildPhase !== 'awaiting-clarification'
  const activePage = getActivePage(site)
  const {editMode,setEditMode,editDirty,setEditDirty,selectedItems,setSelectedItems,selected,savedElementStyles,setSavedElementStyles,toolsOpen,setToolsOpen,lastSingleSelectedRef,contextMenu,setContextMenu,inspectorFocus,setInspectorFocus,selectionGraph,selectedRole,selectedRef,selectedItemsRef,editModeRef,moveMeta,parentLabel,hasSelectedOverrides}=useWorkspaceSelectionState({site,versions,current,pageId:activePage.id,guest})
  const sitePages = site.pages ?? []
  const [hostInstancePair,setHostInstancePair]=useState<AxiomInstancePair|null>(null)
  const [siteInstancePair,setSiteInstancePair]=useState<AxiomInstancePair|null>(null)
  const [tourOpen,setTourOpen]=useState(false)
  useEffect(()=>{
    let alive=true
    const scope=authUser?`private:${authUser.uid}`:'guest'
    void bindAxiomInstancePair('ourstudio-host',scope,'ourstudio-shell').then(pair=>{if(alive)setHostInstancePair(pair)}).catch(()=>{})
    return()=>{alive=false}
  },[authUser?.uid])
  useEffect(()=>{
    let alive=true
    const scope=authUser?`private:${authUser.uid}`:'guest'
    void bindAxiomInstancePair('site',scope,systemUser?SYSTEM_PROJECT_ID:activeProjectId).then(pair=>{if(alive)setSiteInstancePair(pair)}).catch(()=>{})
    return()=>{alive=false}
  },[authUser?.uid,activeProjectId,systemUser?.uid])
  useEffect(()=>{
    if(workspaceView==='builder'&&!readTourPersistence().dismissed){
      setTourOpen(true)
    }
  },[workspaceView])

  const siteRef = useRef(site)
  siteRef.current = site
  const versionsRef = useRef(versions)
  versionsRef.current = versions
  const currentRef = useRef(current)
  currentRef.current = current
  const {waveSeqRef,pendingWaveRef,lastScrollYRef,liveManualPreviewSite,setAiSkeleton,clearAiSkeleton,queuePixelWave,handleIframeLoad}=useWorkspacePreviewBridge({iframeRef,mapPreviewFocusRef,siteRef,activeProjectIdRef,currentRef,selectedItemsRef,editModeRef,editMode,selectedItems,setToolsOpen,routeLoading,setRoutePreviewReady})

  const {persistGuestProjects,persistGuestStyles}=useGuestPersistence({guest,guestInventoryUnavailable,activeProjectId,versions,current,messages,setProjects,setNotice,formatTime})

  const {drafts,confirmed,conflicts,cloudSnapshotRef,cloudWrites,ownerNameSave,acknowledgedCloud,deletingProjects,retryCloudSync,reconnect}=useOwnerPersistence({authUser,verifiedAccountReady,cloudHydratedRef,initialStore,projects,activeProject,activeProjectId,activeProjectIdRef,versions,current,messages,activeAbortRef,runTimersRef,runIntervalRef,openAuthModal,addLog,setProjects,setActiveProjectId,setVersions,setCurrent,setMessages,setPrompt,setMobilePanel,setRevision,setNotice,navigateWorkspace,cloudStatus,setCloudStatus,cloudFailuresRef,cloudRetryInFlight,recordCloudFailure,settleCloudPhase})

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (accountOpen && accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false)
      }
      if (projectsOpen && projectsRef.current && !projectsRef.current.contains(event.target as Node)) {
        setProjectsOpen(false)
      }
      if (pagesOpen && pagesMenuRef.current && !pagesMenuRef.current.contains(event.target as Node)) {
        setPagesOpen(false)
      }
      if (deviceOpen && deviceMenuRef.current && !deviceMenuRef.current.contains(event.target as Node)) {
        setDeviceOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountOpen(false)
        setProjectsOpen(false)
        setHistoryOpen(false)
        setPagesOpen(false)
        setDeviceOpen(false)
        return
      }
      if(systemUser)return
      const target = event.target as HTMLElement | null
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      if (isEditable) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) {
          redoVersion()
        } else {
          undoVersion()
        }
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        redoVersion()
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [accountOpen, projectsOpen, pagesOpen, deviceOpen, current, versions.length,systemUser])

  function navigationActions(){return workspaceProjectNavigation({transitionWorkspace,setWorkspaceView,launchLockRef,brandKitReviewSerial,repairDraftRef,homeHandoffRef,setPendingAttachment,activeAbortRef,activeRunMetaRef,runTimersRef,runIntervalRef,clearAiSkeleton,setActiveRun,projects,activeProjectId,authUser,setProjectsOpen,setPrompt,setMobilePanel,setPublishModalOpen,setPublishTarget,setDrawerView,setActiveProjectId,setVersions,setCurrent,setMessages,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite,setRevision,setNotice,addLog,setLocalBuildError,siteRef,versionsRef,currentRef,setExpanded,setDrawerOpen,setProjects,activeProjectIdRef,persistGuestProjects})}
  function navigateWorkspace(projectId?: string, replace=false, verifiedBuild=false, opening:'new'|'saved'='saved'){return navigationActions().navigateWorkspace(projectId,replace,verifiedBuild,opening)}
  function cancelProjectRun(){return navigationActions().cancelProjectRun()}
  function switchProject(projectId:string,navigate=true){return navigationActions().switchProject(projectId,navigate)}
  function createProject(firstPrompt:string){return navigationActions().createProject(firstPrompt)}
  function startFromHome(firstPrompt:string,attachment?:File){return navigationActions().startFromHome(firstPrompt,attachment)}
  function openHomeProject(projectId:string,text?:string,attachment?:File){return navigationActions().openHomeProject(projectId,text,attachment)}

  useEffect(() => {
    const onPopState = () => {
      adminRouteAttempt.current++;if(isSystemGraphLocation(window.location)){setSystemRouteEpoch(n=>n+1);return}const leavingAdmin=privateAdminOwner!==null;setPrivateAdminOwner(null);
      const location = readWorkspaceLocation(window.location)
      if (location.view === 'home') {
        if(!transitionWorkspace('home',null)&&leavingAdmin)showRouteLoader({portal:false})
        launchLockRef.current = false
        setWorkspaceView('home')
        return
      }
      if((authUser&&!cloudHydratedRef.current)||(guestInventoryUnavailable))return
      const target=workspaceRouteProject(projects,location.projectId,activeProjectId)
      if (!target) {
        navigateWorkspace(undefined, true)
        return
      }
      if(!transitionWorkspace('builder',target.id)&&leavingAdmin)showRouteLoader({portal:false,waitForPreview:true})
      switchProject(target.id, false)
      setWorkspaceView('builder')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [projects, activeProjectId, privateAdminOwner])

  async function ownerStageToken() {
    if(!authUser||auth.currentUser?.uid!==authUser.uid||!verifiedAccountReady||!cloudHydratedRef.current)throw Error('Verified owner session required.')
    const token=await authUser.getIdToken()
    if(auth.currentUser?.uid!==authUser.uid)throw Error('Account changed.')
    return token
  }

  const directHosting = firebaseTarget.mode === 'staging' && firebaseTarget.draftStorage === 'firebase-owner-direct'

  function approvedLocalPlanActions(){return workspaceApprovedLocalPlanActions({localBuildLock,activeRun,siteRef,messages,activeProjectId,currentRef,setNotice,setLocalBuildBusy,setLocalBuildError,setPlanningProgress,activeProjectIdRef,localMessagesRef,directHosting,authUser,verifiedAccountReady,cloudHydratedRef,ownerStageToken,acknowledgedCloud,commitSite,setMessages,versionsRef,setProjects,setMobilePanel,setSelectedItems,setEditMode,navigateWorkspace,stopActiveRun,setPendingAttachment,persistGuestProjects,setProjectsOpen})}
  function approveLocalGraphPlan(messageIndex:number){return approvedLocalPlanActions().approveLocalGraphPlan(messageIndex)}
  function finishHomePlanning(openEditor:boolean){return approvedLocalPlanActions().finishHomePlanning(openEditor)}

  function maintenanceActions(){return workspaceProjectMaintenance({projects,activeProject,activeProjectId,versions,current,messages,guest,authUser,setNotice,setRenamingActiveProject,setEditingProjectName,setProjects,persistGuestProjects,addLog,activeRun,localBuildBusy,verifiedAccountReady,cloudHydratedRef,conflicts,cloudWrites,acknowledgedCloud,confirmed,setBackupError,cancelProjectRun,setActiveProjectId,setVersions,setCurrent,setMessages,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite,setRevision,setPrompt,navigateWorkspace,privateAdminOwner,deletingProjects,cloudSnapshotRef,activeProjectIdRef,activeRunMetaRef,localBuildLock,mediaTurnRef,drafts,settleCloudPhase})}
  function renameActiveProject(rawName:string){return maintenanceActions().renameActiveProject(rawName)}
  async function renameHomeProject(projectId:string,rawName:string):Promise<void>{return maintenanceActions().renameHomeProject(projectId,rawName)}
  function downloadPrivateBackup(){return maintenanceActions().downloadPrivateBackup()}
  async function importPrivateBackup(file:File){return maintenanceActions().importPrivateBackup(file)}
  async function deleteProject(projectId:string){return maintenanceActions().deleteProject(projectId)}

  const {recoveryBusy,recoveryMessage,beginGuestSignIn,recoverDeviceDraft}=useGuestRecovery({guest,workspaceView,authUser,verifiedAccountReady,guestHandoff,onGuestHandoff,onGuestHandoffError,projects,activeProjectId,versions,current,messages,revision,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,cloudHydratedRef,drafts,cloudWrites,cloudSnapshotRef,conflicts,confirmed,acknowledgedCloud,cancelProjectRun,setProjects,setActiveProjectId,setVersions,setCurrent,setMessages,setPrompt,setMobilePanel,setRevision,navigateWorkspace,setSelectedItems,setEditMode,setEditDirty:value=>setEditDirty(value),setHoverPreviewSite})

  const {switchSitePage,createSitePage,deleteSitePage}=workspacePageActions({hoverPreviewSite,messages,currentRef,siteRef,versionsRef,setHoverPreviewSite,setPagesOpen,setVersions,setSelectedItems,lastScrollYRef,setRevision,setNotice,newPageName,setNewPageName,commitSite})

  const {addJourneyCard,duplicateJourneyCard,deleteJourneyCard,addPricingPlan,duplicatePricingPlan,deletePricingPlan,addTestimonial,duplicateTestimonial,deleteTestimonial,addFaqItem,duplicateFaqItem,deleteFaqItem,deletePageSection,setDraftElementVisibility,deleteContextElement,resetElementGeometry}=workspaceContentActions({siteRef,currentRef,commitSite,setNotice,setNoticeUndoIndex,setSelectedItems})

  function addLog(level: LogLevel, source: string, message: string, depNodeId?: string) {
    const id = nextLogId.current++
    // A missing AI runtime is an external dependency, never a site-content defect.
    const blocked = level === 'error' && isDojoUnavailableMessage(message)
    setLogs(prev => [{ id, level, source: blocked ? 'Dojo runtime' : source, message, time: formatTime(), depNodeId: blocked ? DOJO_RUNTIME_NODE_ID : depNodeId }, ...prev].slice(0, 100))
  }

  const {setSelectedSingle,removeSelectedItem,focusSelectedItem,clearSelection,toggleAboutSection,selectParentElement,moveSelectedElement,toggleEditMode,updateElementStyle,updateElementText,updateElementLink,applyMediaFile,previewElementStyle,previewElementAnimation,replayElementAnimation,previewElementText,applyMediaUrl,resetElementOverrides}=workspaceEditorActions({site,siteRef,selected,selectedRef,selectedItemsRef,selectionGraph,activePage,iframeRef,setSelectedItems,editMode,editDirty,current,liveManualPreviewSite,setEditMode,setEditDirty,setWavePulse,setNotice,commitSite,addLog,activeProjectIdRef,editModeRef,hoverPreviewSite})

  function commitSite(nextSite: Site, label: string, source = 'Editor', logMessage?: string, depNodeId?: string, capabilityBindings?: CapabilityBindings, keepLivePreview=false) {
    commitWorkspaceSite({versionsRef,currentRef,siteRef,activeProjectIdRef,guest,projects,messages,formatTime,liveManualPreviewSite,pendingWaveRef,clearAiSkeleton,queuePixelWave,setHoverPreviewSite,setVersions,setCurrent,setWavePulse,setNotice,editModeRef,setEditDirty,addLog},nextSite,label,source,logMessage,depNodeId,capabilityBindings,keepLivePreview)
  }

  function workspaceVerifiedRepairActionsContext(){return workspaceVerifiedRepairActions({guest,activeProjectIdRef,activeProjectId,siteRef,setNotice,versionsRef,currentRef,formatTime,projects,messages,commitSite,setLogs})}
  function commitVerifiedLocalRepair(...args:Parameters<ReturnType<typeof workspaceVerifiedRepairActions>['commitVerifiedLocalRepair']>){return workspaceVerifiedRepairActionsContext().commitVerifiedLocalRepair(...args)}

  const {brandOwnerScope,openGuidedBrandKit,approveGuidedBrandKit,approveBrandParameters,closeGuidedBrandKit}=workspaceBrandActions({authUser,activeRun,localBuildBusy,brandKitApprovalLock,setNotice,siteRef,repairDraftRef,setPrompt,setHoverPreviewSite,setBrandingTab,setLogoStudioOpen,setSelectedItems,setDrawerView,setDrawerOpen,setMobilePanel,activeProjectIdRef,currentRef,guest,localMessagesRef,commitVerifiedLocalRepair,setMessages,verifiedAccountReady,cloudHydratedRef,ownerNameSave,cloudSnapshotRef,acknowledgedCloud,conflicts,confirmed,cloudWrites,setCloudStatus,recordCloudFailure,queuePixelWave,versionsRef,setProjects,setVersions,setCurrent,setWavePulse,settleCloudPhase,addLog,projects,messages,formatTime,commitSite})

  function workspaceMapOwnerInputActionsContext(){return workspaceMapOwnerInputActions({activeRun,localBuildBusy,setNotice,siteRef,activeProjectIdRef,currentRef,prompt,repairDraftRef,setPrompt,setDrawerView,setDrawerOpen,setMobilePanel,setSelectedItems,input,setLogoStudioOpen,setMemoryExpanded,openGuidedBrandKit,guest,localMessagesRef,setMessages})}
  function prefillOwnerRepair(...args:Parameters<ReturnType<typeof workspaceMapOwnerInputActions>['prefillOwnerRepair']>){return workspaceMapOwnerInputActionsContext().prefillOwnerRepair(...args)}
  function revealMapQuestion(...args:Parameters<ReturnType<typeof workspaceMapOwnerInputActions>['revealMapQuestion']>){return workspaceMapOwnerInputActionsContext().revealMapQuestion(...args)}
  function openMapBrandReview(...args:Parameters<ReturnType<typeof workspaceMapOwnerInputActions>['openMapBrandReview']>){return workspaceMapOwnerInputActionsContext().openMapBrandReview(...args)}
  function openMapOwnerInput(...args:Parameters<ReturnType<typeof workspaceMapOwnerInputActions>['openMapOwnerInput']>){return workspaceMapOwnerInputActionsContext().openMapOwnerInput(...args)}

  useWorkspacePreviewEvents({iframeRef,input,siteRef,editModeRef,lastScrollYRef,expanded,setExpanded,setContextMenu,setSelectedItems,setHoverPreviewSite,setMobilePanel,setEditMode,setEditDirty,updateElementText,updateElementStyle,switchSitePage,commitSite})

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      if(isSystemGraphLocation(window.location))return
      const msg = event.message || 'An unexpected runtime error occurred.'
      if (/websocket closed without opened|\[vite\] failed to connect/i.test(msg)) return
      addLog('error', 'Runtime', msg)
    }
    const onRejection = (event: PromiseRejectionEvent) => {
      if(isSystemGraphLocation(window.location))return
      const reason = event.reason instanceof Error ? event.reason.message : String(event.reason || 'Unhandled promise rejection.')
      if (/websocket closed without opened|\[vite\] failed to connect/i.test(reason)) return
      addLog('error', 'Runtime', reason)
    }
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    return () => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [])

  useWorkspaceChatAutoScroll({runTimersRef,runIntervalRef,activeRun,messages,mobilePanel,chat})

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => {
      setNotice('')
      setNoticeUndoIndex(null)
    }, noticeUndoIndex !== null ? 6000 : 3500)
    return () => window.clearTimeout(timer)
  }, [notice, noticeUndoIndex])

  const imageUrls = useMemo(
    () => assets.map(file => new URL(`/${file.replace(/^\/+/, '')}`, window.location.origin).href),
    [assets],
  )
  const layoutKey = useMemo(() => responsiveKey(site), [versions, current])
  const [responsiveEvidence, setResponsiveEvidence] = useState<ResponsiveEvidence | null>(null)
  const [responsiveRecheck, setResponsiveRecheck] = useState(0)
  const responsiveEvidenceRef = useRef(responsiveEvidence)
  responsiveEvidenceRef.current = responsiveEvidence
  const layoutVerified = useMemo(() => validResponsiveEvidence(site, responsiveEvidence), [layoutKey, responsiveEvidence])
  const responsiveRepairLock=useRef(false)
  function workspaceResponsiveRepairActionsContext(){return workspaceResponsiveRepairActions({responsiveRepairLock,activeRunMetaRef,localBuildLock,mediaTurnRef,editModeRef,hoverPreviewSite,siteRef,activeProjectIdRef,currentRef,responsiveEvidenceRef,authUser,verifiedAccountReady,cloudHydratedRef,guest,setNotice,imageUrls,commitSite,commitVerifiedLocalRepair,setResponsiveEvidence})}
  function repairExactResponsiveLayout(...args:Parameters<ReturnType<typeof workspaceResponsiveRepairActions>['repairExactResponsiveLayout']>){return workspaceResponsiveRepairActionsContext().repairExactResponsiveLayout(...args)}

  useEffect(() => {
    if (!hasDraft || workspaceView !== 'builder' || routeLoading !== null) return
    const abort = new AbortController()
    const timer = window.setTimeout(() => {
      void verifyResponsiveSite(siteRef.current, imageUrls, abort.signal).then(result => {
        if (!abort.signal.aborted && result.key === responsiveKey(siteRef.current)) setResponsiveEvidence(result)
      })
    }, 180)
    return () => { window.clearTimeout(timer); abort.abort() }
  }, [layoutKey, hasDraft, workspaceView, routeLoading, imageUrls, responsiveRecheck])
  const checklistGraph = useMemo(()=>hasDraft?buildDependencyMap(site,accountDepContext,responsiveEvidence):undefined,[versions,current,hasDraft,accountDepContext,responsiveEvidence])
  const neoBindingKey=useMemo(()=>JSON.stringify(Object.values(checklistGraph?.nodeMap??{}).filter(n=>!n.accountRoute&&n.id!=='group-account').map(n=>n.id).sort()),[checklistGraph])
  const [neoBindings,setNeoBindings]=useState<{projectId:string;owner:string|null;ids:Record<string,string>}|null>(null)
  useEffect(()=>{let live=true;const project=activeProjectId,owner=authUser?.uid??null;if(!hasDraft||(auth.currentUser?.uid??null)!==owner)return;void(async()=>{try{const scope=await bindSiteNeoDagScope(site,project,current,owner),ids=Object.fromEntries(await Promise.all((JSON.parse(neoBindingKey) as string[]).map(async id=>[id,await neoIdForNode(scope,id)] as const)));if(live&&activeProjectIdRef.current===project&&(auth.currentUser?.uid??null)===owner)setNeoBindings({projectId:project,owner,ids})}catch{}})();return()=>{live=false}},[activeProjectId,authUser?.uid,hasDraft,neoBindingKey])
  const checklist = useMemo(()=>deriveProjectChecklist({
    projectId:activeProjectId,revision:current,site,version:versions[current],messages,
    graph:checklistGraph,running:Boolean(activeRun)||localBuildBusy,
    humanWork:{automaticRepairEnabled:guest&&!auth.currentUser||Boolean(authUser&&verifiedAccountReady&&cloudStatus==='synced'),automaticRepairBlocked:automaticRepairBlocked?.projectId===activeProjectId&&automaticRepairBlocked.revision===current?automaticRepairBlocked.ids:[],responsiveUnavailable:responsiveEvidence?.key===layoutKey&&responsiveEvidence.state==='unknown'},
  }),[activeProjectId,current,versions,messages,checklistGraph,Boolean(activeRun),localBuildBusy,guest,authUser,automaticRepairBlocked,layoutKey,responsiveEvidence])
  // Next-move pills operate in chat. Only an explicitly requested Map action
  // elsewhere may open Map Mode.
  function openNextAction(action:BuilderNextAction){
    if(activeRun||localBuildBusy||activeProjectIdRef.current!==checklist.projectId||currentRef.current!==checklist.revision||(auth.currentUser?.uid??null)!==(authUser?.uid??null))return
    const item=checklist.items.find(x=>x.key===action.item.key)
    if(!item)return
    if(item?.action?.kind==='message'){revealMapQuestion(item.action.index,item.action.questionIndex);return}
    if(item?.action?.kind==='composer'){setMobilePanel('chat');input.current?.focus();return}
    const nodeId=item.action?.kind==='map'?item.action.nodeId:item.action?.kind==='responsive'?RESPONSIVE_LEAF_ID:null
    if(!nodeId)return
    const base=siteRef.current,project=activeProjectIdRef.current,revision=currentRef.current
    const graph=buildDependencyMap(base,accountDepContext,responsiveEvidenceRef.current),node=graph.nodeMap[nodeId]
    if(!node||!node.issues.length){setNotice('That dependency changed. Current suggestions will refresh.');return}
    const currentMessages=localMessagesRef.current
    if(composerQuestionBlock(currentMessages)){revealMapQuestion(currentMessages.length-1);setNotice('Complete or cancel the required chat decision first.');return}
    const route=nextLeafAction(base,node,{local:guest&&!auth.currentUser,approved:base.sourceKind===GRAPH_RECIPE_VERSION&&currentMessages.some(m=>m.localBuildPlan&&m.localBuildReceipt)})
    {
      if(route.kind==='brand'){void openGuidedBrandKit();return}
      if(route.kind==='answer'){openMapOwnerInput(node.id);return}
      if(route.kind==='restore'||route.kind==='local'){
        void handleQuickFixFromLog({level:node.ownStatus==='error'?'error':'warning',depNodeId:node.id,source:'Dojo next action',message:node.issues[0].message,id:0,time:formatTime()},true)
        return
      }
      // Responsive verification is automatic. A measured failure or unavailable
      // receipt is reported in chat, not presented as a routine user action.
    }
    const details=node.issues.length?node.issues.map(i=>i.severity+': '+i.message).join(' '):'No current static issue is recorded for this node.'
    const reply='Dependency: '+node.label+' ['+node.id+']. '+details+' '+(route.kind==='responsive'?'Automatic browser verification has not cleared this exact issue. No corrective geometry is inferred.':route.detail)+' No website change has been made.'
    const existing=currentMessages.findIndex(m=>!m.prompt&&m.reply===reply)
    if(existing>=0){revealMapQuestion(existing);return}
    setMessages(prev=>{
      if(activeProjectIdRef.current!==project||currentRef.current!==revision||JSON.stringify(siteRef.current)!==JSON.stringify(base)||prev.some(m=>!m.prompt&&m.reply===reply))return prev
      return [...prev,{prompt:'',reply}]
    })
    revealMapQuestion(currentMessages.length)
  }
  useEffect(()=>{
    if(systemUser||(!guest||auth.currentUser)&&!(authUser&&verifiedAccountReady&&cloudHydratedRef.current&&cloudStatus==='synced'&&goalPassOwnerReady(auth.currentUser?.uid??null))||!hasDraft||workspaceView!=='builder'||routeLoading!==null||activeRun||localBuildBusy||localBuildLock.current||editMode||hoverPreviewSite||repairDraftRef.current)return
    const latest=messages.at(-1)
    if(latest?.prompt==='Undo last change'&&latest.versionIndex===current)return
    if(latest&&(latest.clarifyingQuestions?.length&&!latest.clarifySubmitted||latest.footerSocialRequest?.status==='pending'||latest.capabilityInstall?.status==='pending'||latest.capabilityRemove?.status==='pending'||latest.planReview?.status==='pending'||latest.localBuildPlan&&!latest.localBuildReceipt))return
    const base=siteRef.current,initial=buildDependencyMap(base)
    const signature=activeProjectId+':'+current+':'+Object.values(initial.nodeMap).filter(n=>n.issues.length).map(n=>n.id+':'+n.issues.map(i=>i.id+':'+i.code).join(',')).join('|')
    if(attemptedAutomaticRepairs.current.has(signature))return
    const ids=Object.values(initial.nodeMap).filter(n=>mapLeafAction(base,n,{local:true,approved:false})?.kind==='local').map(n=>n.id)
    if(!ids.length)return
    if(attemptedAutomaticRepairs.current.size>=1000){setAutomaticRepairBlocked({projectId:activeProjectId,revision:current,ids});return}
    attemptedAutomaticRepairs.current.add(signature)
    void executeSiteNeoDag('repair',{source:'automatic',text:'Automatic exact dependency repair',nodeIds:ids})
  },[activeProjectId,current,hasDraft,workspaceView,routeLoading,activeRun,localBuildBusy,editMode,hoverPreviewSite,messages,cloudStatus,authUser?.uid,verifiedAccountReady,systemUser])
  useEffect(()=>{
    if(!hasDraft){
      setLogs(prev=>prev.filter(l=>l.source!=='Dependency validation'))
      return
    }
    const currentGraph=buildDependencyMap(site)
    const staticRows=Object.values(currentGraph.nodeMap).filter(n=>n.id!==RESPONSIVE_LEAF_ID&&!n.accountRoute).flatMap(n=>n.issues.map(issue=>({level:issue.severity,depNodeId:n.id,message:issue.message})))
    setLogs(prev=>{
      const rest=prev.filter(l=>l.source!=='Dependency validation')
      const added=staticRows.filter(row=>!rest.some(l=>l.depNodeId===row.depNodeId&&l.level===row.level)).map(row=>({...row,source:'Dependency validation',id:nextLogId.current++,time:formatTime()}))
      return [...added,...rest].slice(0,100)
    })
  },[activeProjectId,current,hasDraft])
  const {previewSrcDoc,setLocalMotionPreview}=useWorkspacePreviewDocument({rawSite,site,hoverPreviewSite,activeProjectId,current,revision,hasDraft,editMode,imageUrls,liveManualPreviewSite,editModeRef,selectedItemsRef,lastScrollYRef})

  const {triggerAbSpotlight,startGraphPair,previewGraphPair,cancelGraphPair,chooseGraphPair}=workspaceGraphPairActions({siteRef,activeProjectIdRef,currentRef,localBuildLock,mediaTurnRef,activeAbortRef,activeRunMetaRef,setActiveRun,setLocalBuildBusy,setMessages,setPrompt,setMobilePanel,setNotice,setHoverPreviewSite,commitSite,abSpotlightTimerRef,setAbClickSpotlight,waveSeqRef,pendingWaveRef,iframeRef,goalPassOwnerReady,repairDraftRef,pendingAttachment,graphPairPreviewEpoch,localMessagesRef,setGraphPairFocus,setEditMode,setEditDirty,setSelectedItems,setToolsOpen,setNoticeUndoIndex})
  const {handleChooseAB}=workspacePreviewPairActions({siteRef,activeProjectIdRef,currentRef,localBuildLock,mediaTurnRef,activeAbortRef,activeRunMetaRef,setActiveRun,setLocalBuildBusy,setMessages,setPrompt,setMobilePanel,setNotice,setHoverPreviewSite,commitSite,messages,authUser,verifiedAccountReady,cloudHydratedRef,versionsRef,chooseGraphPair,triggerAbSpotlight,setDrawerOpen,setDrawerView,runPlanFlow,addLog})
  const {startFirstDraftPair}=workspaceFirstDraftPairActions({siteRef,activeProjectIdRef,currentRef,localBuildLock,setLocalBuildBusy,setMessages,setPrompt,setMobilePanel,setNotice,commitSite,authUser,verifiedAccountReady,cloudHydratedRef,setProjects})
  function mediaActions(){return workspaceMediaActions({setLogoStudioOpen,setSelectedItems,setWavePulse,setMessages,setMobilePanel,setNotice,addLog,siteRef,commitSite,triggerAbSpotlight,messages,current,imageUrls,authUser,selectedItemsRef,brandKitReviewSerial,activeRunMetaRef,localBuildLock,mediaTurnRef,setMediaTurn,activeProjectIdRef,currentRef})}
  function handleGenerateLogoPair(request:LogoPairRequest){return mediaActions().handleGenerateLogoPair(request)}
  function handleChooseLogo(msgIndex:number,choice:'A'|'B',spec:CustomLogoSpec){return mediaActions().handleChooseLogo(msgIndex,choice,spec)}
  function handleNextLogoPair(msgIndex:number){return mediaActions().handleNextLogoPair(msgIndex)}
  function startAiImageTurn(imagePrompt:string,targetId:string,targetLabel:string,batch=0,existingIndex?:number){return mediaActions().startAiImageTurn(imagePrompt,targetId,targetLabel,batch,existingIndex)}
  function handleChooseAiImage(msgIndex:number,choice:'A'|'B',option:AiImageOption){return mediaActions().handleChooseAiImage(msgIndex,choice,option)}
  function handleSwitchToCuratedVisual(msgIndex:number){return mediaActions().handleSwitchToCuratedVisual(msgIndex)}
  function handleChooseVisualPreset(msgIndex:number,choice:'A'|'B',preset:VisualPreset){return mediaActions().handleChooseVisualPreset(msgIndex,choice,preset)}

  const {handleFollowUp,handleAnswerClarifyingQuestion,handleSubmitClarifyingQuestions,handleEditClarifyingQuestions,handleApprovePlan,handleAdjustPlanAnswers,handleDismissPlan,handleRetryAction}=workspacePlanQuestionnaireActions({setHoverPreviewSite,setBrandingTab,setLogoStudioOpen,setSelectedItems,setMobilePanel,setNotice,chat,runPrompt,setMessages,messages,activeRun,openGuidedBrandKit,siteRef,activeProjectIdRef,currentRef,commitVerifiedLocalRepair,runPlanFlow,addLog,handleChooseAB})

  const {copyAssistantMessage,reuseAssistantMessage,requestRewind,handleRewindPreview,handleRewindResetSiteAndChat}=workspaceMessageActions({activeProjectIdRef,localMessagesRef,setNotice,activeRun,localBuildBusy,prompt,input,repairDraftRef,pendingAttachment,selectedItems,setPrompt,setMobilePanel,activeProjectId,versionsRef,currentRef,setRewindConfirm,rewindConfirm,rollbackToVersion,setDrawerView,formatTime,setVersions,setCurrent,setMessages,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite,setRevision,setWavePulse,addLog})

  function workspaceMapDiagnosticActionsContext(){return workspaceMapDiagnosticActions({switchProject,hasDraft,openAuthModal,setMapInitialTodo,setIsolatedDepNodeId,setMapFocusKey,setMobilePanel,setDrawerOpen,setDrawerView,siteRef,responsiveEvidenceRef,setNotice,setResponsiveRecheck,guest,messages,openMapBrandReview,openMapOwnerInput,currentRef,authUser,directHosting,activeProjectId,ownerStageToken,acknowledgedCloud,activeProjectIdRef,commitSite,commitVerifiedLocalRepair,executeSiteNeoDag,hoverPreviewSite,switchSitePage,mapPreviewFocusRef,selectedItemsRef,iframeRef,setEditMode,setToolsOpen,setLogoStudioOpen,setInspectorFocus,setSelectedSingle})}
  function openSiteTodo(...args:Parameters<ReturnType<typeof workspaceMapDiagnosticActions>['openSiteTodo']>){return workspaceMapDiagnosticActionsContext().openSiteTodo(...args)}
  function openDepMapForNode(...args:Parameters<ReturnType<typeof workspaceMapDiagnosticActions>['openDepMapForNode']>){return workspaceMapDiagnosticActionsContext().openDepMapForNode(...args)}
  function handleQuickFixFromLog(...args:Parameters<ReturnType<typeof workspaceMapDiagnosticActions>['handleQuickFixFromLog']>){return workspaceMapDiagnosticActionsContext().handleQuickFixFromLog(...args)}
  function handleInspectFromDepMap(...args:Parameters<ReturnType<typeof workspaceMapDiagnosticActions>['handleInspectFromDepMap']>){return workspaceMapDiagnosticActionsContext().handleInspectFromDepMap(...args)}

  function runPlanFlow(...args:Parameters<ReturnType<typeof workspacePlanRunActions>['runPlanFlow']>){return workspacePlanRunActions({siteRef,currentRef,versionsRef,activeProjectIdRef,activeProjectName:activeProject.name,activeAbortRef,activeRunMetaRef,input,setPrompt,setLogoStudioOpen,setWavePulse,setActiveRun,setMessages,setNotice,addLog,commitSite}).runPlanFlow(...args)}
  function stopActiveRun(){return stopWorkspaceActiveRun({activeAbortRef,activeRunMetaRef,runIntervalRef,runTimersRef,clearAiSkeleton,activeRun,input,setActiveRun,setNotice,addLog,setMessages})}

  const {commitFooterSocialLinks,saveFooterSocialRequest,finishCapabilityQuestionnaire,scopedModuleRemoval,confirmCapabilityRemoval}=workspaceCapabilityQuestionnaireActions({guest,activeProjectIdRef,activeProjectId,setNotice,siteRef,versionsRef,currentRef,projects,messages,commitSite,activeRun,localBuildBusy,setMessages,authUser,setSelectedItems})

  function openCurrentReleaseReview(){
    if(OWNER_LOCAL_ONLY){setNotice('Publishing is disabled in this owner-local build. Export a private backup from the project menu.');return}
    setPublishConnectionsOpen(false)
    if(siteRef.current.buildPhase==='awaiting-clarification'){setNotice('Complete planning and build a draft before publishing.');return}
    const blockers=capabilityReleaseBlockers(versionsRef.current[currentRef.current]?.capabilityBindings,siteRef.current)
    if(blockers.length){setNotice(blockers[0]);return}
    setPublishProgress('idle');setPublishCompletion(0)
    setPublishTarget({site:siteRef.current,versionIndex:currentRef.current});setPublishModalOpen(true)
  }

  useEffect(()=>{const u=goalUndo.current;if(u&&(u.projectId!==activeProjectId||u.owner!==(authUser?.uid??null)||u.version!==current))goalUndo.current=null},[activeProjectId,authUser?.uid,current])

  function goalPassOwnerReady(owner:string|null){return owner===(authUser?.uid??null)&&(owner===null?guest:verifiedAccountReady&&cloudHydratedRef.current&&acknowledgedCloud.current.has(activeProjectIdRef.current)&&!conflicts.current.has(activeProjectIdRef.current))}
  function workspaceSiteDagActionsContext(){return workspaceSiteDagActions({siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,hasDraft,goalPassOwnerReady,setNotice,responsiveEvidenceRef,activeAbortRef,setLocalBuildBusy,setActiveRun,setMobilePanel,setNeoDagMapRun,localMessagesRef,commitVerifiedLocalRepair,commitSite,neoDagUndo,setMessages,setPrompt,setAutomaticRepairBlocked})}
  function executeSiteNeoDag(...args:Parameters<ReturnType<typeof workspaceSiteDagActions>['executeSiteNeoDag']>){return workspaceSiteDagActionsContext().executeSiteNeoDag(...args)}
  function undoNeoDag(...args:Parameters<ReturnType<typeof workspaceSiteDagActions>['undoNeoDag']>){return workspaceSiteDagActionsContext().undoNeoDag(...args)}
  function workspaceGoalPassActionsContext(){return workspaceGoalPassActions({siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,goalPassOwnerReady,setNotice,responsiveEvidenceRef,setLocalBuildBusy,setMessages,setPrompt,commitSite,goalUndo,addLog,setMobilePanel,executeSiteNeoDag})}
  function executeGoalPass(...args:Parameters<ReturnType<typeof workspaceGoalPassActions>['executeGoalPass']>){return workspaceGoalPassActionsContext().executeGoalPass(...args)}
  function undoGoalPass(...args:Parameters<ReturnType<typeof workspaceGoalPassActions>['undoGoalPass']>){return workspaceGoalPassActionsContext().undoGoalPass(...args)}
  function workspaceTypedGraphEditActionsContext(){return workspaceTypedGraphEditActions({siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,hasDraft,setNotice,setLocalBuildBusy,activeAbortRef,setActiveRun,setMessages,setPrompt,commitSite,setNoticeUndoIndex,setEditMode,setEditDirty,setSelectedItems,setMobilePanel,systemUser,authUser,verifiedAccountReady,cloudHydratedRef})}
  function executeTypedGraphEdit(...args:Parameters<ReturnType<typeof workspaceTypedGraphEditActions>['executeTypedGraphEdit']>){return workspaceTypedGraphEditActionsContext().executeTypedGraphEdit(...args)}
  function applyImageAppearanceEdit(...args:Parameters<ReturnType<typeof workspaceTypedGraphEditActions>['applyImageAppearanceEdit']>){return workspaceTypedGraphEditActionsContext().applyImageAppearanceEdit(...args)}
  function runPrompt(...args:Parameters<ReturnType<typeof workspacePromptDispatcher>['runPrompt']>){return workspacePromptDispatcher({enhancedBuilderDraft,siteRef,selectedItems,activeProjectIdRef,currentRef,setNotice,activeRun,localBuildBusy,activeRunMetaRef,localBuildLock,mediaTurnRef,pendingAttachment,repairDraftRef,setPrompt,setMobilePanel,setLocalBuildBusy,projectGraphWorkspace,setMessages,hasDraft,authUser,verifiedAccountReady,cloudHydratedRef,startGraphPair,goalPassOwnerReady,commitSite,responsiveEvidenceRef,executeSiteNeoDag,activeProject,executeGoalPass,checklistGraph,checklist,guest,setRequestedTodo,chat,localMessagesRef,revealMapQuestion,openGuidedBrandKit,openMapOwnerInput,handleInspectFromDepMap,startFirstDraftPair,runPlanFlow,builderDraftOptions,ownerNameSave,cloudSnapshotRef,acknowledgedCloud,conflicts,confirmed,cloudWrites,setCloudStatus,queuePixelWave,versionsRef,setProjects,setHoverPreviewSite,setVersions,setCurrent,setWavePulse,settleCloudPhase,addLog,recordCloudFailure,reconnect,formatTime,updateElementStyle,updateElementText,executeTypedGraphEdit,commitFooterSocialLinks,current,scopedModuleRemoval,setSelectedItems,setNoticeUndoIndex,handleGenerateLogoPair,startAiImageTurn}).runPrompt(...args)}

  useWorkspaceHomePromptHandoff({homeHandoffRef,workspaceView,routeScene,activeRun,activeProjectId,projects,versions,current,messages,setPrompt,setNotice,siteRef,commitSite,setProjects,setMessages,currentRef,setMobilePanel,startFirstDraftPair,runPlanFlow,runPrompt})

  const builderComposerLocked=Boolean(activeRun||localBuildBusy||mediaTurn)
  const builderComposerDialog=Boolean(authModalOpen||accountOpen||projectsOpen||pagesOpen||deviceOpen||tourOpen||historyOpen||publishModalOpen||publishConnectionsOpen||contextMenu||logoStudioOpen||(selected&&toolsOpen)||builderAttachmentOpen||(requestedTodo?.projectId===activeProjectId&&requestedTodo.revision===current&&requestedTodo.owner===(authUser?.uid??null))||composerQuestionBlock(messages))
  const builderComposerExpanded=Boolean(builderComposerFocused||prompt.trim()||pendingAttachment||builderAttachmentOpen||builderComposerLocked)
  const {builderDraftOptions,builderDrafts,builderIdlePhrases,builderShowTyping,ranked}=useWorkspaceComposerSuggestions({hasDraft,site,checklist,selectedItems,selectedRole,checklistGraph,activeProjectId,current,activePage,authUser,workspaceView,systemUser,builderComposerLocked,builderComposerDialog,prompt,repairDraftRef,pendingAttachment,builderComposerExpanded})
  const {prefillBuilderDraft,submit,onDraftChange,promptAssistProps}=workspaceComposerActions({activeRunMetaRef,localBuildLock,mediaTurnRef,input,activeProjectIdRef,activeProjectId,currentRef,current,authUser,hasDraft,siteRef,activePage,selectedItemsRef,selectedItems,setPrompt,setMobilePanel,setBuilderComposerFocused,builderComposerLocked,runPrompt,prompt,enhancedBuilderDraft,site,selectionGraph,messages,repairDraftRef,pendingAttachment,activeRun,localBuildBusy})

  const {routeMediaFile,handleAttachFile}=workspaceMediaAttachmentActions({builderComposerLocked,interactionLocked:()=>Boolean(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current),authUser,selected,editMode,setNotice,addLog,applyMediaFile,setPendingAttachment})

  const exportSite=(targetSite:Site=site,versionIndex:number=current)=>exportWorkspaceSite(targetSite,versionIndex,activeProject.name,imageUrls,setNotice,setExporting,addLog)

  function rollbackToVersion(index: number) {
    const target = versions[index]
    if (!target) return
    queuePixelWave(siteRef.current, target.site)
    setCurrent(index)
    setSelectedSingle(null)
    setRevision(r => r + 1)
    setWavePulse(p => p + 1)
    setNotice(`Rolled back to V${index + 1}.`)
    addLog('info', 'History', `Rolled back preview to V${index + 1} · ${target.label}`)
  }

  function undoVersion() {
    if (current <= 0) return
    rollbackToVersion(current - 1)
  }

  function redoVersion() {
    if (current >= versions.length - 1) return
    rollbackToVersion(current + 1)
  }

  const errorCount = logs.filter(entry => entry.level === 'error').length
  const warningCount = logs.filter(entry => entry.level === 'warning').length
  const infoCount = logs.filter(entry => entry.level === 'info').length
  const visibleLogs = logFilter === 'all' ? logs : logs.filter(entry => entry.level === logFilter)

  function toggleLogFilter(filter: LogFilter) {
    if (drawerOpen && drawerView === 'logs' && logFilter === filter) {
      setDrawerOpen(false)
    } else {
      setLogFilter(filter)
      setDrawerView('logs')
      setDrawerOpen(true)
    }
  }


  const entryGate=renderWorkspaceEntryGate({guestInventoryUnavailable,authUser,verifiedAccountReady,authModalOpen,openAuthModal,setAuthModalOpen,setVerifiedAccountReady,setAuthTick,cloudHydratedRef,privateAdminOwner,cloudStatus})
  if(entryGate)return entryGate
  const guestHandoffStatus=renderGuestHandoffStatus({authUser,guestHandoffError,guestHandoff,recoveryMessage,recoveryBusy,recoverDeviceDraft})
  const privateAdminActive=Boolean(authUser&&privateAdminOwner===authUser.uid)
  const routeOverlay=routeLoading ? <PortalTransition key={routeLoading.id} entrance={routeLoading} ready={!routeLoading.waitForPreview||privateAdminActive||workspaceView==='home'||!hasDraft||routePreviewReady===routeLoading.id} target={routeTargetRef} onDone={()=>finishRouteLoader(routeLoading)} /> : null
  if(privateAdminActive&&!systemScope.ready&&!systemScope.failed)return <StudioLoader brief />
  if(privateAdminActive&&!systemScope.ready)return <WorkspaceSystemUnavailable failed={systemScope.failed} onRetry={systemScope.retry} onClose={()=>closePrivateAdmin()}/>

  if (!privateAdminActive && workspaceView === 'home') return <WorkspaceHomeRoute projects={projects} activeProjectId={activeProjectId} routeTargetRef={routeTargetRef} routeScene={routeScene} startFromHome={startFromHome} sourceHomeHandoff={sourceHomeHandoff} authUser={authUser} routeParticleKey={routeParticleKey} openHomeProject={openHomeProject} renameHomeProject={renameHomeProject} setPendingAttachment={setPendingAttachment} finishHomePlanning={finishHomePlanning} authModalOpen={authModalOpen} privateAdminToken={privateAdminToken} openPrivateAdmin={openPrivateAdmin} verifiedPlatformAdmin={verifiedPlatformAdmin} openSiteTodo={openSiteTodo} openAuthModal={openAuthModal} cloudStatus={cloudStatus} setNotice={setNotice} activeRun={activeRun} localBuildBusy={localBuildBusy} pendingAttachment={pendingAttachment} switchProject={switchProject} importPrivateBackup={importPrivateBackup} backupError={backupError} beginGuestSignIn={beginGuestSignIn} guestHandoffStatus={guestHandoffStatus} authModalView={authModalView} setAuthModalOpen={setAuthModalOpen} setAuthTick={setAuthTick} routeOverlay={routeOverlay} />


  return <><div ref={routeTargetRef} tabIndex={-1} inert={routeScene!=='settled'} data-studio-route-scene={routeScene} data-studio-route-view="builder" data-workspace-mode={privateAdminActive?'super-admin':undefined} data-system-project={privateAdminActive?SYSTEM_PROJECT_ID:undefined} className="os-route-target os-builder-viewport flex min-h-0 flex-col overflow-clip bg-shell text-sm text-ink">
    <WorkspaceEditor expanded={expanded} mobilePanel={mobilePanel} setMobilePanel={setMobilePanel} mobileChatToggle={mobileChatToggle} planning={!privateAdminActive&&!hasDraft&&!drawerOpen&&drawerView!=='map'} previewLabel={privateAdminActive?'OurStudio system workspace':drawerView==='map'?'Compiler dependency map':'Live website preview'} header={<WorkspaceBuilderHeader projectsRef={projectsRef} accountRef={accountRef} privateAdminActive={privateAdminActive} activeProject={activeProject} activeProjectId={activeProjectId} verifiedPlatformAdmin={verifiedPlatformAdmin} authUser={authUser} projects={projects} verifiedAccountReady={verifiedAccountReady} cloudHydratedRef={cloudHydratedRef} current={current} projectsOpen={projectsOpen} setProjectsOpen={setProjectsOpen} renamingActiveProject={renamingActiveProject} setRenamingActiveProject={setRenamingActiveProject} editingProjectName={editingProjectName} setEditingProjectName={setEditingProjectName} renameActiveProject={renameActiveProject} systemScope={systemScope} openPrivateAdmin={openPrivateAdmin} adminRouteAttempt={adminRouteAttempt} setPrivateAdminOwner={setPrivateAdminOwner} switchProject={switchProject} setMapInitialTodo={setMapInitialTodo} setIsolatedDepNodeId={setIsolatedDepNodeId} setMapFocusKey={setMapFocusKey} setMobilePanel={setMobilePanel} setDrawerOpen={setDrawerOpen} setDrawerView={setDrawerView} navigateWorkspace={navigateWorkspace} showRouteLoader={showRouteLoader} deleteProject={deleteProject} finishHomePlanning={finishHomePlanning} setHistoryOpen={setHistoryOpen} downloadPrivateBackup={downloadPrivateBackup} importPrivateBackup={importPrivateBackup} accountOpen={accountOpen} setAccountOpen={setAccountOpen} cloudStatus={cloudStatus} publishProgress={publishProgress} publishCompletion={publishCompletion} openCurrentReleaseReview={openCurrentReleaseReview} setNotice={setNotice} setPublishProgress={setPublishProgress} setPublishCompletion={setPublishCompletion} setPublishTarget={setPublishTarget} siteRef={siteRef} currentRef={currentRef} setPublishConnectionsOpen={setPublishConnectionsOpen} setPublishModalOpen={setPublishModalOpen} privateAdminToken={privateAdminToken} closePrivateAdmin={closePrivateAdmin} openAuthModal={openAuthModal} openSiteTodo={openSiteTodo} setTourOpen={setTourOpen} />} chat={systemUser?<WorkspaceSystemChat systemUser={systemUser} systemScope={systemScope} sourceProjectSite={systemPresentation.sourceProjectSite} getToken={privateAdminToken} setMobilePanel={setMobilePanel} onClose={()=>closePrivateAdmin()}/>:<WorkspaceOrdinaryChat scope={{messages,current,activeRun,localBuildBusy,activeProjectIdRef,activeProjectId,currentRef,authUser,localMessagesRef,prompt,input,pendingAttachment,repairDraftRef,setNotice,handleRetryAction,setSelectedItems,setPrompt,setMobilePanel,saveFooterSocialRequest,setMessages,openDepMapForNode,prefillBuilderDraft,neoDagUndo,undoNeoDag,goalUndo,undoGoalPass,finishCapabilityQuestionnaire,confirmCapabilityRemoval,site,handleChooseLogo,handleNextLogoPair,addLog,handleChooseAiImage,startAiImageTurn,handleSwitchToCuratedVisual,applyMediaFile,imageUrls,handleChooseVisualPreset,graphPairFocus,cancelGraphPair,previewGraphPair,setHoverPreviewSite,handleChooseAB,rollbackToVersion,hasDraft,openCurrentReleaseReview,domainDraftAt,updateDomainDraft,guest,setLocalMotionPreview,approveLocalGraphPlan,handleApprovePlan,handleAdjustPlanAnswers,handleDismissPlan,verifiedAccountReady,cloudHydratedRef,acknowledgedCloud,conflicts,approveGuidedBrandKit,closeGuidedBrandKit,openGuidedBrandKit,handleAnswerClarifyingQuestion,handleSubmitClarifyingQuestions,handleEditClarifyingQuestions,versions,messageClock,rewindConfirm,requestRewind,copyAssistantMessage,reuseAssistantMessage,handleRewindPreview,handleRewindResetSiteAndChat,setRewindConfirm,chat,activeProject,logoStudioOpen,commitSite,setBrandingTab,setLogoStudioOpen,openAuthModal,conversationMemory,chatRollup,memoryExpanded,setMemoryExpanded,requestedTodo,checklist,openNextAction,setRequestedTodo,projectGraphWorkspace,selected,brandingTab,approveBrandParameters,handleGenerateLogoPair,mediaActions,selectedItems,lastSingleSelectedRef,toolsOpen,parentLabel,hasSelectedOverrides,moveMeta,selectParentElement,moveSelectedElement,clearSelection,previewElementStyle,updateElementStyle,previewElementAnimation,replayElementAnimation,previewElementText,updateElementText,updateElementLink,switchSitePage,applyMediaUrl,toggleAboutSection,addJourneyCard,duplicateJourneyCard,deleteJourneyCard,addPricingPlan,duplicatePricingPlan,deletePricingPlan,addTestimonial,duplicateTestimonial,deleteTestimonial,addFaqItem,duplicateFaqItem,deleteFaqItem,applyImageAppearanceEdit,inspectorFocus,savedElementStyles,setSavedElementStyles,persistGuestStyles,resetElementOverrides,resetElementGeometry,runPrompt,brandOwnerScope,submit,builderComposerExpanded,builderDrafts,ranked,builderComposerLocked,builderComposerFocused,setBuilderComposerFocused,activeRunMetaRef,localBuildLock,mediaTurnRef,dragDepthRef,setComposerDragActive,composerDragActive,routeMediaFile,editMode,focusSelectedItem,setContextMenu,removeSelectedItem,setToolsOpen,setPendingAttachment,setEditMode,setEditDirty,builderShowTyping,onDraftChange,builderIdlePhrases,handleAttachFile,setBuilderAttachmentOpen,promptAssistProps,stopActiveRun}}/>} preview={<>
        <div className="relative min-h-0 flex-1 overflow-clip">
          <div
            aria-hidden={!privateAdminActive&&drawerView === 'map'}
            inert={!privateAdminActive&&drawerView === 'map'}
            className={`absolute inset-0 flex min-h-0 flex-col transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              !privateAdminActive&&drawerView === 'map'
                ? 'pointer-events-none scale-[0.985] opacity-0'
                : 'pointer-events-auto scale-100 opacity-100'
            }`}
          >
        {(privateAdminActive||hasDraft) && <WorkspacePreviewToolbar privateAdminActive={privateAdminActive} systemScope={systemScope} editMode={editMode} editDirty={editDirty} toggleEditMode={toggleEditMode} pagesMenuRef={pagesMenuRef} pagesOpen={pagesOpen} setPagesOpen={setPagesOpen} activePage={activePage} sitePages={sitePages} switchSitePage={switchSitePage} deleteSitePage={deleteSitePage} newPageName={newPageName} setNewPageName={setNewPageName} createSitePage={createSitePage} deviceMenuRef={deviceMenuRef} deviceOpen={deviceOpen} setDeviceOpen={setDeviceOpen} device={device} setDevice={setDevice} current={current} versions={versions} undoVersion={undoVersion} redoVersion={redoVersion} historyOpen={historyOpen} setHistoryOpen={setHistoryOpen} expanded={expanded} setExpanded={setExpanded} site={site} setDraftElementVisibility={setDraftElementVisibility} />}
        <div className="relative flex min-h-0 flex-1 justify-center overflow-clip bg-panel p-2 sm:p-4 xl:p-5">
          {/* The full-width protected homepage already renders the same moving field. Keep the visible surrounding gutter static instead of allocating a second animated canvas. */}
          {systemUser&&systemScope.view==='preview'&&routeScene==='settled'?<div aria-hidden="true" data-system-static-gutter className="pointer-events-none absolute inset-0 bg-[#101012]" style={{backgroundImage:'radial-gradient(circle at center,rgba(110,110,110,.35) 0 1px,transparent 1.3px)',backgroundSize:'22px 22px'}}/>:<WaveguideBackground pulseKey={wavePulse+routeParticleKey} active={routeScene!=='loading'} interactive={routeScene==='settled'} background="#101012" />}
          {systemUser?<WorkspaceSystemView user={systemUser} systemScope={systemScope} presentation={systemPresentation} device={device} onNotice={setNotice} onOpenHome={()=>{if(auth.currentUser?.uid===systemUser.uid)closePrivateAdmin(true)}} onContinueHome={(text,attachment)=>{if(auth.currentUser?.uid!==systemUser.uid)return;sourceHomeHandoff.current={owner:systemUser.uid,text,attachment};closePrivateAdmin(true)}}/>:!hasDraft ? (() => {
            const newerBuilt = resolveNewerBuiltVersion(versions, current, messages)
            return (
              <div className="relative z-10 flex min-h-0 w-full min-w-0 flex-col gap-2">
                {newerBuilt && (
                  <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-shell/95 px-3 py-2 text-xs text-ink">
                    <span className="min-w-0">Viewing planning seed V{current + 1}. A newer built draft (V{newerBuilt.versionNumber}) is saved in this project.</span>
                    <button
                      type="button"
                      onClick={() => rollbackToVersion(newerBuilt.index)}
                      className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-black hover:bg-white/90"
                    >
                      Switch to Draft V{newerBuilt.versionNumber}
                    </button>
                  </div>
                )}
                <PlanningWorkingMap projectId={activeProjectId} revision={current}
                  plan={messages.at(-1)?.localBuildReceipt?undefined:messages.at(-1)?.localBuildPlan}
                  timeline={activeRun?.dependencyTimeline??readSavedTimeline([...messages].reverse().find(m=>m.dependencyTimeline)?.dependencyTimeline)}
                  busy={localBuildBusy} error={localBuildError} progress={planningProgress}/>
              </div>
            )
          })() : (() => {
            const spotlightIds = abClickSpotlight?.ids ?? []
            const activeBadge = abClickSpotlight ? abClickSpotlight.label : null
            const badgeCount = abClickSpotlight ? spotlightIds.length : 0
            return (
              <ProjectPreviewCanvas frameRef={iframeRef} revision={revision} onLoad={handleIframeLoad} title={`${projectDisplayName(activeProject)} website preview`} srcDoc={previewSrcDoc} device={device} editing={editMode} localOnly={OWNER_LOCAL_ONLY}>
                {activeBadge && (
                  <button
                    type="button"
                    onClick={() => {
                      if (abSpotlightTimerRef.current) {
                        window.clearTimeout(abSpotlightTimerRef.current)
                        abSpotlightTimerRef.current = null
                      }
                      setAbClickSpotlight(null)
                      setHoverPreviewSite(null)
                    }}
                    className="os-fade-in absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/80 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-sm transition-colors hover:border-white/45"
                  >
                    <span className="size-1.5 rounded-full bg-white" aria-hidden="true" />
                    <span>
                      {activeBadge}{badgeCount > 0 ? ` · ${badgeCount} ${badgeCount === 1 ? 'change' : 'changes'}` : ''}
                    </span>
                  </button>
                )}
              </ProjectPreviewCanvas>
            )
          })()}
        </div>
          </div>

          {!privateAdminActive&&<WorkspaceSiteMap scope={{drawerView,projectGraphWorkspace,prompt,setNotice,setDrawerView,setDrawerOpen,setMobilePanel,setPrompt,isolatedDepNodeId,mapFocusKey,site,accountDepContext,responsiveEvidence,setResponsiveEvidence,setResponsiveRecheck,repairExactResponsiveLayout,retryCloudSync,openMapOwnerInput,openMapBrandReview,goalPassOwnerReady,neoDagMapRun,activeProjectId,current,messages,neoBindings,authUser,executeSiteNeoDag,siteRef,responsiveEvidenceRef,setMessages,guest,verifiedAccountReady,cloudStatus,automaticRepairBlocked,layoutKey,switchSitePage,setEditMode,commitVerifiedLocalRepair,executeTypedGraphEdit,handleQuickFixFromLog,formatTime,mapInitialTodo,commitSite,handleInspectFromDepMap,openAuthModal,addLog}}/>}
        </div>
        {privateAdminActive?<WorkspaceSystemDiagnostics systemScope={systemScope} presentation={systemPresentation} setMobilePanel={setMobilePanel} hostInstancePair={hostInstancePair} siteInstancePair={siteInstancePair}/>:<WorkspaceSiteDiagnostics scope={{drawerOpen,setDrawerOpen,logFilter,setLogFilter,toggleLogFilter,logs,visibleLogs,errorCount,warningCount,infoCount,setLogs,handleQuickFixFromLog,siteRef,accountDepContext,responsiveEvidenceRef,guest,messages,openDepMapForNode,openSiteTodo,drawerView,mapInitialTodo,current,hasDraft,layoutVerified,responsiveEvidence,layoutKey,hostInstancePair,siteInstancePair,setTourOpen}}/>}
      </>} />

    {systemUser&&systemScope.ready?<WorkspaceSystemDrawers user={systemUser} systemScope={systemScope} presentation={systemPresentation} publishEnabled={privateAdminActive} historyOpen={historyOpen} onCloseHistory={()=>setHistoryOpen(false)}/>:!isSystemGraphLocation(window.location)&&<WorkspaceHistoryDrawer mode="site" historyOpen={historyOpen} versions={versions} current={current} onClose={()=>setHistoryOpen(false)} onRollback={rollbackToVersion} onPublish={(version,index)=>{
      if(version.site.buildPhase==='awaiting-clarification'||isSystemGraphLocation(window.location))return
      const blockers=capabilityReleaseBlockers(version.capabilityBindings,version.site);if(blockers.length){setNotice(blockers[0]);return}
      setPublishConnectionsOpen(false);setPublishTarget({site:version.site,versionIndex:index});setPublishModalOpen(true)
    }}/>}

    {!privateAdminActive&&<>
    <WorkspaceSitePublishReview publishModalOpen={publishModalOpen} privateAdminActive={privateAdminActive} publishConnectionsOpen={publishConnectionsOpen} projectsRef={projectsRef} activeProject={activeProject} versions={versions} publishTarget={publishTarget} current={current} domainDraftAt={domainDraftAt} updateDomainDraft={updateDomainDraft} site={site} responsiveEvidence={responsiveEvidence} authUser={authUser} exporting={exporting} setPublishModalOpen={setPublishModalOpen} setPublishConnectionsOpen={setPublishConnectionsOpen} setAuthModalOpen={setAuthModalOpen} activeProjectIdRef={activeProjectIdRef} activeProjectId={activeProjectId} currentRef={currentRef} siteRef={siteRef} setNotice={setNotice} setMobilePanel={setMobilePanel} setDrawerOpen={setDrawerOpen} setDrawerView={setDrawerView} setResponsiveEvidence={setResponsiveEvidence} setResponsiveRecheck={setResponsiveRecheck} openDepMapForNode={openDepMapForNode} responsiveEvidenceRef={responsiveEvidenceRef} prefillOwnerRepair={prefillOwnerRepair} handleQuickFixFromLog={handleQuickFixFromLog} formatTime={formatTime} exportSite={exportSite} setPublishProgress={setPublishProgress} setPublishCompletion={setPublishCompletion} setVersions={setVersions} addLog={addLog} />
    <WorkspaceSiteAccountDialog beginGuestSignIn={beginGuestSignIn} guestHandoffStatus={guestHandoffStatus} authModalOpen={authModalOpen} authModalView={authModalView} authUser={authUser} cloudStatus={cloudStatus} projects={projects} switchProject={switchProject} finishHomePlanning={finishHomePlanning} setAuthModalOpen={setAuthModalOpen} setAuthTick={setAuthTick} setNotice={setNotice} setMapInitialTodo={setMapInitialTodo} setIsolatedDepNodeId={setIsolatedDepNodeId} setMapFocusKey={setMapFocusKey} setDrawerView={setDrawerView} setMobilePanel={setMobilePanel} />
    <WorkspaceSelectionActionsMenu contextMenu={contextMenu} selected={selected} site={site} activePage={activePage} parentLabel={parentLabel} hasSelectedOverrides={hasSelectedOverrides} moveMeta={moveMeta} hoverPreviewSite={hoverPreviewSite} selectionGraph={selectionGraph} activeRun={activeRun} localBuildBusy={localBuildBusy} setContextMenu={setContextMenu} setToolsOpen={setToolsOpen} setInspectorFocus={setInspectorFocus} setMobilePanel={setMobilePanel} currentRef={currentRef} current={current} activeProjectIdRef={activeProjectIdRef} activeProjectId={activeProjectId} siteRef={siteRef} setNotice={setNotice} openDepMapForNode={openDepMapForNode} startGraphPair={startGraphPair} setDraftElementVisibility={setDraftElementVisibility} duplicateJourneyCard={duplicateJourneyCard} duplicatePricingPlan={duplicatePricingPlan} duplicateTestimonial={duplicateTestimonial} duplicateFaqItem={duplicateFaqItem} moveSelectedElement={moveSelectedElement} selectParentElement={selectParentElement} resetElementOverrides={resetElementOverrides} resetElementGeometry={resetElementGeometry} deleteContextElement={deleteContextElement} />
    <WorkspaceNotice notice={notice} noticeUndoIndex={noticeUndoIndex} onUndo={index=>{rollbackToVersion(index);setNoticeUndoIndex(null);setNotice('')}} onDismiss={()=>{setNotice('');setNoticeUndoIndex(null)}}/>
    <OnboardingTour open={tourOpen} onClose={() => setTourOpen(false)} />
    </>}
  </div>{routeOverlay}</>
}
