import {useWorkspaceRuntimeLogs,useWorkspaceRuntimeErrors,useWorkspaceStaticDiagnostics} from './useWorkspaceRuntimeLogs'
import {useWorkspaceNoticeExpiry} from './useWorkspaceNoticeExpiry'
import {useWorkspaceResponsiveVerification} from './useWorkspaceResponsiveVerification'
import {useWorkspaceChecklist} from './useWorkspaceChecklist'
import {workspaceNextAction} from './workspaceNextAction'
import {useWorkspaceAutomaticRepair} from './useWorkspaceAutomaticRepair'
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
import {workspaceApprovedLocalPlanActions} from './workspaceApprovedLocalPlanActions'
import {useCloudStatus} from './workspace-owner/useCloudStatus'
import {useOwnerPersistence} from './workspace-owner/useOwnerPersistence'
import {useGuestPersistence} from './workspace-owner/useGuestPersistence'
import {useGuestRecovery} from './workspace-owner/useGuestRecovery'
import {workspaceMediaAttachmentActions} from './workspaceMediaAttachmentActions'
import {WorkspaceEditor} from './components/WorkspaceEditor'
import {WorkspacePreviewRegion} from './components/WorkspacePreviewRegion'
import {WorkspaceOrdinaryPreview} from './components/WorkspaceOrdinaryPreview'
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
import {usePrivateSystemWorkspaceAuthority} from './usePrivateSystemWorkspaceAuthority'
import {usePrivateSystemRouteAdmission} from './usePrivateSystemRouteAdmission'
import {useWorkspaceRouteHistory} from './useWorkspaceRouteHistory'
import {WorkspaceSystemView} from './components/WorkspaceSystemView'
import {WorkspaceSystemDrawers} from './components/WorkspaceSystemDrawers'
import {WorkspaceSystemUnavailable} from './components/WorkspaceSystemUnavailable'
import {WorkspaceSystemChat} from './components/WorkspaceSystemChat'
import {WorkspaceOrdinaryNotifications} from './components/WorkspaceOrdinaryNotifications'
import {exportWorkspaceSite} from './workspaceSiteExport'
import {useWorkspaceReleaseState} from './useWorkspaceReleaseState'
import {SYSTEM_PROJECT_ID} from './protectedSystemProject'
import {queueQuestionBlock as composerQuestionBlock} from './promptQueue'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  type AccountViewId,
} from './dependencyMap'
import {WorkspaceBuilderHeader} from './components/WorkspaceBuilderHeader'
import {WorkspaceSitePublishReview} from './components/WorkspaceSitePublishReview'
import {WorkspaceSiteAccountDialog} from './components/WorkspaceSiteAccountDialog'
import {WorkspaceSelectionActionsMenu} from './components/WorkspaceSelectionActionsMenu'
import {mobilePlanningPanel} from './mobilePlanningPanel'
import {bindAxiomInstancePair,type AxiomInstancePair} from './axiomSiteInstance'
import {readTourPersistence} from './components/OnboardingTour'
import {auth,firebaseTarget} from './firebase'
import {WorkspaceIdentityBoundary,type WorkspaceIdentityProps} from './workspaceIdentityBoundary'
import { type AiImageOption } from './ImageABCard'
import { type CustomLogoSpec, type LogoPairRequest } from './logoStudio'
import { type BrandingTabId } from './SiteBrandingCard'
import {capabilityReleaseBlockers,type CapabilityBindings} from './capabilityInstallFlow'
import {workspaceVerifiedRepairActions} from './workspaceVerifiedRepairActions'
import {workspaceMapOwnerInputActions} from './workspaceMapOwnerInputActions'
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
import { readSavedTimeline } from './dependencyTimeline'
import {StudioLoader} from './components/StudioLoader'
import {renderWorkspaceEntryGate,renderGuestHandoffStatus} from './components/WorkspaceEntryGate'
import {WorkspaceHomeRoute} from './components/WorkspaceHomeRoute'
import { PortalTransition } from './components/PortalTransition'
import {isSystemGraphLocation} from './workspaceRoute'
import {
  assets,
  getActivePage,
  normalizeSite,
  original,
  type LogFilter,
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
  const {privateAdminOwner,setPrivateAdminOwner,systemUser,systemScope,sourceHomeHandoff,systemPresentation,verifiedPlatformAdmin,privateAdminToken,adminRouteAttempt,systemRouteEpoch,setSystemRouteEpoch,openPrivateAdmin,closePrivateAdmin}=usePrivateSystemWorkspaceAuthority({authUser,setMobilePanel,setNotice,workspaceViewRef,workspaceProjectRef,showRouteLoader,projects,readCloudHydrated:()=>cloudHydratedRef.current,switchProject,navigateWorkspace})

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
  usePrivateSystemRouteAdmission({authUser,verifiedAccountReady,verifiedPlatformAdmin,privateAdminOwner,systemRouteEpoch,openPrivateAdmin,setAuthModalView,setAuthModalOpen})
  const {cloudHydratedRef,projectGraphWorkspace}=useOwnedProjectGraphWorkspace(authUser,{...activeProject,versions,current},activeProjectId,!!(authUser&&verifiedAccountReady&&privateAdminOwner!==authUser.uid&&workspaceView==='builder'),()=>activeProjectIdRef.current,createSiteAdoptionPort(()=>auth.currentUser===authUser&&authUser&&cloudHydratedRef.current&&versionsRef.current[currentRef.current]&&(siteRef.current===versionsRef.current[currentRef.current].site||canonicalJson(siteRef.current)===canonicalJson(normalizeSite(versionsRef.current[currentRef.current].site)))?{ownerUid:authUser.uid,projectId:activeProjectIdRef.current,index:currentRef.current,version:versionsRef.current[currentRef.current],nextIndex:versionsRef.current.length}:null,(next,label,leaf)=>{const old=currentRef.current;commitSite(next,label,'Dojo / Neo','Exact authorized graph candidate adopted in the draft. Private sync remains separate.',leaf);setNoticeUndoIndex(old);setMobilePanel('preview')}))
  const {runTimersRef,runIntervalRef,activeAbortRef,activeRunMetaRef}=useWorkspaceRunLifecycle()
  const {logs,setLogs,nextLogId,addLog}=useWorkspaceRuntimeLogs(activeProject,formatTime)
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

  useWorkspaceRouteHistory({projects,activeProjectId,privateAdminOwner,adminRouteAttempt,setSystemRouteEpoch,setPrivateAdminOwner,transitionWorkspace,showRouteLoader,launchLockRef,setWorkspaceView,authUser,cloudHydratedRef,guestInventoryUnavailable,navigateWorkspace,switchProject})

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

  useWorkspaceRuntimeErrors(addLog)

  useWorkspaceChatAutoScroll({runTimersRef,runIntervalRef,activeRun,messages,mobilePanel,chat})

  useWorkspaceNoticeExpiry(notice,noticeUndoIndex,setNotice,setNoticeUndoIndex)

  const imageUrls = useMemo(
    () => assets.map(file => new URL(`/${file.replace(/^\/+/, '')}`, window.location.origin).href),
    [assets],
  )
  const {layoutKey,responsiveEvidence,setResponsiveEvidence,setResponsiveRecheck,responsiveEvidenceRef,layoutVerified,repairExactResponsiveLayout}=useWorkspaceResponsiveVerification({site,versions,current,hasDraft,workspaceView,routeLoading,activeRunMetaRef,localBuildLock,mediaTurnRef,editModeRef,hoverPreviewSite,siteRef,activeProjectIdRef,currentRef,authUser,verifiedAccountReady,cloudHydratedRef,guest,setNotice,imageUrls,commitSite,commitVerifiedLocalRepair})
  const {checklistGraph,neoBindings,checklist}=useWorkspaceChecklist({site,versions,current,hasDraft,accountDepContext,responsiveEvidence,activeProjectId,activeProjectIdRef,authUser,messages,activeRun,localBuildBusy,guest,verifiedAccountReady,cloudStatus,automaticRepairBlocked,layoutKey})
  const {openNextAction}=workspaceNextAction({activeRun,localBuildBusy,activeProjectIdRef,currentRef,checklist,authUser,revealMapQuestion,setMobilePanel,input,siteRef,accountDepContext,responsiveEvidenceRef,setNotice,localMessagesRef,guest,openGuidedBrandKit,openMapOwnerInput,handleQuickFixFromLog,formatTime,setMessages})
  useWorkspaceAutomaticRepair({systemUser,guest,authUser,verifiedAccountReady,cloudHydratedRef,cloudStatus,goalPassOwnerReady,hasDraft,workspaceView,routeLoading,activeRun,localBuildBusy,localBuildLock,editMode,hoverPreviewSite,repairDraftRef,messages,current,siteRef,activeProjectId,attemptedAutomaticRepairs,setAutomaticRepairBlocked,executeSiteNeoDag})
  useWorkspaceStaticDiagnostics({hasDraft,site,activeProjectId,current,setLogs,nextLogId,formatTime})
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
    <WorkspaceEditor expanded={expanded} mobilePanel={mobilePanel} setMobilePanel={setMobilePanel} mobileChatToggle={mobileChatToggle} planning={!privateAdminActive&&!hasDraft&&!drawerOpen&&drawerView!=='map'} previewLabel={privateAdminActive?'OurStudio system workspace':drawerView==='map'?'Compiler dependency map':'Live website preview'} header={<WorkspaceBuilderHeader projectsRef={projectsRef} accountRef={accountRef} privateAdminActive={privateAdminActive} activeProject={activeProject} activeProjectId={activeProjectId} verifiedPlatformAdmin={verifiedPlatformAdmin} authUser={authUser} projects={projects} verifiedAccountReady={verifiedAccountReady} cloudHydratedRef={cloudHydratedRef} current={current} projectsOpen={projectsOpen} setProjectsOpen={setProjectsOpen} renamingActiveProject={renamingActiveProject} setRenamingActiveProject={setRenamingActiveProject} editingProjectName={editingProjectName} setEditingProjectName={setEditingProjectName} renameActiveProject={renameActiveProject} systemScope={systemScope} openPrivateAdmin={openPrivateAdmin} adminRouteAttempt={adminRouteAttempt} setPrivateAdminOwner={setPrivateAdminOwner} switchProject={switchProject} setMapInitialTodo={setMapInitialTodo} setIsolatedDepNodeId={setIsolatedDepNodeId} setMapFocusKey={setMapFocusKey} setMobilePanel={setMobilePanel} setDrawerOpen={setDrawerOpen} setDrawerView={setDrawerView} navigateWorkspace={navigateWorkspace} showRouteLoader={showRouteLoader} deleteProject={deleteProject} finishHomePlanning={finishHomePlanning} setHistoryOpen={setHistoryOpen} downloadPrivateBackup={downloadPrivateBackup} importPrivateBackup={importPrivateBackup} accountOpen={accountOpen} setAccountOpen={setAccountOpen} cloudStatus={cloudStatus} publishProgress={publishProgress} publishCompletion={publishCompletion} openCurrentReleaseReview={openCurrentReleaseReview} setNotice={setNotice} setPublishProgress={setPublishProgress} setPublishCompletion={setPublishCompletion} setPublishTarget={setPublishTarget} siteRef={siteRef} currentRef={currentRef} setPublishConnectionsOpen={setPublishConnectionsOpen} setPublishModalOpen={setPublishModalOpen} privateAdminToken={privateAdminToken} closePrivateAdmin={closePrivateAdmin} openAuthModal={openAuthModal} openSiteTodo={openSiteTodo} setTourOpen={setTourOpen} />} chat={systemUser?<WorkspaceSystemChat systemUser={systemUser} systemScope={systemScope} sourceProjectSite={systemPresentation.sourceProjectSite} getToken={privateAdminToken} setMobilePanel={setMobilePanel} onClose={()=>closePrivateAdmin()}/>:<WorkspaceOrdinaryChat scope={{messages,current,activeRun,localBuildBusy,activeProjectIdRef,activeProjectId,currentRef,authUser,localMessagesRef,prompt,input,pendingAttachment,repairDraftRef,setNotice,handleRetryAction,setSelectedItems,setPrompt,setMobilePanel,saveFooterSocialRequest,setMessages,openDepMapForNode,prefillBuilderDraft,neoDagUndo,undoNeoDag,goalUndo,undoGoalPass,finishCapabilityQuestionnaire,confirmCapabilityRemoval,site,handleChooseLogo,handleNextLogoPair,addLog,handleChooseAiImage,startAiImageTurn,handleSwitchToCuratedVisual,applyMediaFile,imageUrls,handleChooseVisualPreset,graphPairFocus,cancelGraphPair,previewGraphPair,setHoverPreviewSite,handleChooseAB,rollbackToVersion,hasDraft,openCurrentReleaseReview,domainDraftAt,updateDomainDraft,guest,setLocalMotionPreview,approveLocalGraphPlan,handleApprovePlan,handleAdjustPlanAnswers,handleDismissPlan,verifiedAccountReady,cloudHydratedRef,acknowledgedCloud,conflicts,approveGuidedBrandKit,closeGuidedBrandKit,openGuidedBrandKit,handleAnswerClarifyingQuestion,handleSubmitClarifyingQuestions,handleEditClarifyingQuestions,versions,messageClock,rewindConfirm,requestRewind,copyAssistantMessage,reuseAssistantMessage,handleRewindPreview,handleRewindResetSiteAndChat,setRewindConfirm,chat,activeProject,logoStudioOpen,commitSite,setBrandingTab,setLogoStudioOpen,openAuthModal,conversationMemory,chatRollup,memoryExpanded,setMemoryExpanded,requestedTodo,checklist,openNextAction,setRequestedTodo,projectGraphWorkspace,selected,brandingTab,approveBrandParameters,handleGenerateLogoPair,mediaActions,selectedItems,lastSingleSelectedRef,toolsOpen,parentLabel,hasSelectedOverrides,moveMeta,selectParentElement,moveSelectedElement,clearSelection,previewElementStyle,updateElementStyle,previewElementAnimation,replayElementAnimation,previewElementText,updateElementText,updateElementLink,switchSitePage,applyMediaUrl,toggleAboutSection,addJourneyCard,duplicateJourneyCard,deleteJourneyCard,addPricingPlan,duplicatePricingPlan,deletePricingPlan,addTestimonial,duplicateTestimonial,deleteTestimonial,addFaqItem,duplicateFaqItem,deleteFaqItem,applyImageAppearanceEdit,inspectorFocus,savedElementStyles,setSavedElementStyles,persistGuestStyles,resetElementOverrides,resetElementGeometry,runPrompt,brandOwnerScope,submit,builderComposerExpanded,builderDrafts,ranked,builderComposerLocked,builderComposerFocused,setBuilderComposerFocused,activeRunMetaRef,localBuildLock,mediaTurnRef,dragDepthRef,setComposerDragActive,composerDragActive,routeMediaFile,editMode,focusSelectedItem,setContextMenu,removeSelectedItem,setToolsOpen,setPendingAttachment,setEditMode,setEditDirty,builderShowTyping,onDraftChange,builderIdlePhrases,handleAttachFile,setBuilderAttachmentOpen,promptAssistProps,stopActiveRun}}/>} preview={<WorkspacePreviewRegion privateAdminActive={privateAdminActive} hasDraft={hasDraft} drawerView={drawerView} toolbarProps={{privateAdminActive,systemScope,editMode,editDirty,toggleEditMode,pagesMenuRef,pagesOpen,setPagesOpen,activePage,sitePages,switchSitePage,deleteSitePage,newPageName,setNewPageName,createSitePage,deviceMenuRef,deviceOpen,setDeviceOpen,device,setDevice,current,versions,undoVersion,redoVersion,historyOpen,setHistoryOpen,expanded,setExpanded,site,setDraftElementVisibility}} staticGutter={Boolean(systemUser&&systemScope.view==='preview'&&routeScene==='settled')} routeScene={routeScene} wavePulse={wavePulse} routeParticleKey={routeParticleKey} content={systemUser?<WorkspaceSystemView user={systemUser} systemScope={systemScope} presentation={systemPresentation} device={device} onNotice={setNotice} onOpenHome={()=>{if(auth.currentUser?.uid===systemUser.uid)closePrivateAdmin(true)}} onContinueHome={(text,attachment)=>{if(auth.currentUser?.uid!==systemUser.uid)return;sourceHomeHandoff.current={owner:systemUser.uid,text,attachment};closePrivateAdmin(true)}}/>:<WorkspaceOrdinaryPreview hasDraft={hasDraft} versions={versions} current={current} messages={messages} rollbackToVersion={rollbackToVersion} activeProjectId={activeProjectId} activeRun={activeRun} localBuildBusy={localBuildBusy} localBuildError={localBuildError} planningProgress={planningProgress} abClickSpotlight={abClickSpotlight} abSpotlightTimerRef={abSpotlightTimerRef} setAbClickSpotlight={setAbClickSpotlight} setHoverPreviewSite={setHoverPreviewSite} iframeRef={iframeRef} revision={revision} handleIframeLoad={handleIframeLoad} activeProject={activeProject} previewSrcDoc={previewSrcDoc} device={device} editMode={editMode}/>} map={<WorkspaceSiteMap scope={{drawerView,projectGraphWorkspace,prompt,setNotice,setDrawerView,setDrawerOpen,setMobilePanel,setPrompt,isolatedDepNodeId,mapFocusKey,site,accountDepContext,responsiveEvidence,setResponsiveEvidence,setResponsiveRecheck,repairExactResponsiveLayout,retryCloudSync,openMapOwnerInput,openMapBrandReview,goalPassOwnerReady,neoDagMapRun,activeProjectId,current,messages,neoBindings,authUser,executeSiteNeoDag,siteRef,responsiveEvidenceRef,setMessages,guest,verifiedAccountReady,cloudStatus,automaticRepairBlocked,layoutKey,switchSitePage,setEditMode,commitVerifiedLocalRepair,executeTypedGraphEdit,handleQuickFixFromLog,formatTime,mapInitialTodo,commitSite,handleInspectFromDepMap,openAuthModal,addLog}}/>} diagnostics={privateAdminActive?<WorkspaceSystemDiagnostics systemScope={systemScope} presentation={systemPresentation} setMobilePanel={setMobilePanel} hostInstancePair={hostInstancePair} siteInstancePair={siteInstancePair}/>:<WorkspaceSiteDiagnostics scope={{drawerOpen,setDrawerOpen,logFilter,setLogFilter,toggleLogFilter,logs,visibleLogs,errorCount,warningCount,infoCount,setLogs,handleQuickFixFromLog,siteRef,accountDepContext,responsiveEvidenceRef,guest,messages,openDepMapForNode,openSiteTodo,drawerView,mapInitialTodo,current,hasDraft,layoutVerified,responsiveEvidence,layoutKey,hostInstancePair,siteInstancePair,setTourOpen}}/>}/>}/>

    {systemUser&&systemScope.ready?<WorkspaceSystemDrawers user={systemUser} systemScope={systemScope} presentation={systemPresentation} publishEnabled={privateAdminActive} historyOpen={historyOpen} onCloseHistory={()=>setHistoryOpen(false)}/>:!isSystemGraphLocation(window.location)&&<WorkspaceHistoryDrawer mode="site" historyOpen={historyOpen} versions={versions} current={current} onClose={()=>setHistoryOpen(false)} onRollback={rollbackToVersion} onPublish={(version,index)=>{
      if(version.site.buildPhase==='awaiting-clarification'||isSystemGraphLocation(window.location))return
      const blockers=capabilityReleaseBlockers(version.capabilityBindings,version.site);if(blockers.length){setNotice(blockers[0]);return}
      setPublishConnectionsOpen(false);setPublishTarget({site:version.site,versionIndex:index});setPublishModalOpen(true)
    }}/>}

    {!privateAdminActive&&<>
    <WorkspaceSitePublishReview publishModalOpen={publishModalOpen} privateAdminActive={privateAdminActive} publishConnectionsOpen={publishConnectionsOpen} projectsRef={projectsRef} activeProject={activeProject} versions={versions} publishTarget={publishTarget} current={current} domainDraftAt={domainDraftAt} updateDomainDraft={updateDomainDraft} site={site} responsiveEvidence={responsiveEvidence} authUser={authUser} exporting={exporting} setPublishModalOpen={setPublishModalOpen} setPublishConnectionsOpen={setPublishConnectionsOpen} setAuthModalOpen={setAuthModalOpen} activeProjectIdRef={activeProjectIdRef} activeProjectId={activeProjectId} currentRef={currentRef} siteRef={siteRef} setNotice={setNotice} setMobilePanel={setMobilePanel} setDrawerOpen={setDrawerOpen} setDrawerView={setDrawerView} setResponsiveEvidence={setResponsiveEvidence} setResponsiveRecheck={setResponsiveRecheck} openDepMapForNode={openDepMapForNode} responsiveEvidenceRef={responsiveEvidenceRef} prefillOwnerRepair={prefillOwnerRepair} handleQuickFixFromLog={handleQuickFixFromLog} formatTime={formatTime} exportSite={exportSite} setPublishProgress={setPublishProgress} setPublishCompletion={setPublishCompletion} setVersions={setVersions} addLog={addLog} />
    <WorkspaceSiteAccountDialog beginGuestSignIn={beginGuestSignIn} guestHandoffStatus={guestHandoffStatus} authModalOpen={authModalOpen} authModalView={authModalView} authUser={authUser} cloudStatus={cloudStatus} projects={projects} switchProject={switchProject} finishHomePlanning={finishHomePlanning} setAuthModalOpen={setAuthModalOpen} setAuthTick={setAuthTick} setNotice={setNotice} setMapInitialTodo={setMapInitialTodo} setIsolatedDepNodeId={setIsolatedDepNodeId} setMapFocusKey={setMapFocusKey} setDrawerView={setDrawerView} setMobilePanel={setMobilePanel} />
    <WorkspaceSelectionActionsMenu contextMenu={contextMenu} selected={selected} site={site} activePage={activePage} parentLabel={parentLabel} hasSelectedOverrides={hasSelectedOverrides} moveMeta={moveMeta} hoverPreviewSite={hoverPreviewSite} selectionGraph={selectionGraph} activeRun={activeRun} localBuildBusy={localBuildBusy} setContextMenu={setContextMenu} setToolsOpen={setToolsOpen} setInspectorFocus={setInspectorFocus} setMobilePanel={setMobilePanel} currentRef={currentRef} current={current} activeProjectIdRef={activeProjectIdRef} activeProjectId={activeProjectId} siteRef={siteRef} setNotice={setNotice} openDepMapForNode={openDepMapForNode} startGraphPair={startGraphPair} setDraftElementVisibility={setDraftElementVisibility} duplicateJourneyCard={duplicateJourneyCard} duplicatePricingPlan={duplicatePricingPlan} duplicateTestimonial={duplicateTestimonial} duplicateFaqItem={duplicateFaqItem} moveSelectedElement={moveSelectedElement} selectParentElement={selectParentElement} resetElementOverrides={resetElementOverrides} resetElementGeometry={resetElementGeometry} deleteContextElement={deleteContextElement} />
    <WorkspaceOrdinaryNotifications notice={notice} noticeUndoIndex={noticeUndoIndex} rollbackToVersion={rollbackToVersion} setNoticeUndoIndex={setNoticeUndoIndex} setNotice={setNotice} tourOpen={tourOpen} setTourOpen={setTourOpen}/>
    </>}
  </div>{routeOverlay}</>
}
