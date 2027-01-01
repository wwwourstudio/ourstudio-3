import {projectWorkspacePresentation} from './components/projectWorkspacePresentation'
import {useWorkspaceRuntimeLogs,useWorkspaceRuntimeErrors} from './useWorkspaceRuntimeLogs'
import {useWorkspaceNoticeExpiry} from './useWorkspaceNoticeExpiry'
import {useWorkspaceRunLifecycle,useWorkspaceChatAutoScroll} from './useWorkspaceRunLifecycle'
import {useWorkspaceComposerState} from './useWorkspaceComposerState'
import {useWorkspaceRequestState} from './useWorkspaceRequestState'
import {useWorkspaceConversation} from './useWorkspaceConversation'
import {workspacePageActions} from './workspace-interaction/workspacePageActions'
import {workspaceBrandActions} from './workspace-interaction/workspaceBrandActions'
import {useWorkspaceConversationFlow} from './useWorkspaceConversationFlow'
import {useWorkspacePreviewVerification} from './useWorkspacePreviewVerification'
import {workspaceDiagnosticControls} from './workspaceDiagnosticControls'
import {useWorkspaceVersionSnapshot} from './useWorkspaceVersionSnapshot'
import {useWorkspacePreviewShellState} from './useWorkspacePreviewShellState'
import {useWorkspaceTransientEditorState} from './useWorkspaceTransientEditorState'
import {useWorkspaceProjectLifecycle} from './useWorkspaceProjectLifecycle'
import {bindWorkspaceProjectActions} from './bindWorkspaceProjectActions'
import {bindWorkspaceGraphActions} from './bindWorkspaceGraphActions'
import {type BuilderEditBrief} from './builderEditBrief'
import {OWNER_LOCAL_ONLY} from './localOnlyMode'
import {canonicalJson} from './releaseProtocol'
import {useCloudStatus} from './workspace-owner/useCloudStatus'
import {useAccountDepContext} from './useAccountDepContext'
import {useOwnedProjectGraphWorkspace} from './project-graph/useProjectGraphWorkspace'
import {createSiteAdoptionPort} from './project-graph/site-adoption'
import {useWorkspaceRouteEntrance,useWorkspaceInitialRoute} from './useWorkspaceRouteEntrance'
import {useWorkspaceChromeMenus} from './useWorkspaceChromeMenus'
import {usePrivateSystemWorkspaceAuthority} from './usePrivateSystemWorkspaceAuthority'
import {usePrivateSystemRouteAdmission} from './usePrivateSystemRouteAdmission'
import {WorkspaceSystemUnavailable} from './components/WorkspaceSystemUnavailable'
import {useWorkspaceReleaseState} from './useWorkspaceReleaseState'
import {SYSTEM_PROJECT_ID} from './protectedSystemProject'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  type AccountViewId,
} from './dependencyMap'
import {mobilePlanningPanel} from './mobilePlanningPanel'
import {useWorkspaceAxiomInstances} from './useWorkspaceAxiomInstances'
import {useWorkspaceTourState} from './useWorkspaceTourState'
import {auth,firebaseTarget} from './firebase'
import {WorkspaceIdentityBoundary,type WorkspaceIdentityProps} from './workspaceIdentityBoundary'
import {capabilityReleaseBlockers} from './capabilityInstallFlow'
import {workspaceContentActions} from './workspaceContentActions'
import {useWorkspaceSelectionState} from './useWorkspaceSelectionState'
import {workspaceEditorActions} from './workspaceEditorActions'
import {useWorkspacePreviewEvents} from './useWorkspacePreviewEvents'
import {useWorkspacePreviewBridge} from './useWorkspacePreviewBridge'
import { readSavedTimeline } from './dependencyTimeline'
import {StudioLoader} from './components/StudioLoader'
import {renderWorkspaceEntryGate,renderGuestHandoffStatus} from './components/WorkspaceEntryGate'
import {WorkspaceHomeRoute} from './components/WorkspaceHomeRoute'
import { PortalTransition } from './components/PortalTransition'
import {isSystemGraphLocation} from './workspaceRoute'
import {
  normalizeSite,
  type Site,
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
  const {navigateWorkspace,cancelProjectRun,switchProject,createProject,startFromHome,openHomeProject,approveLocalGraphPlan,finishHomePlanning,renameActiveProject,renameHomeProject,downloadPrivateBackup,importPrivateBackup,deleteProject,exportSite,rollbackToVersion,undoVersion,redoVersion,runPlanFlow,commitSite,stopActiveRun}=bindWorkspaceProjectActions(()=>({transitionWorkspace,setWorkspaceView,launchLockRef,brandKitReviewSerial,repairDraftRef,homeHandoffRef,setPendingAttachment,activeAbortRef,activeRunMetaRef,runTimersRef,runIntervalRef,clearAiSkeleton,setActiveRun,projects,activeProjectId,authUser,setProjectsOpen,setPrompt,setMobilePanel,setPublishModalOpen,setPublishTarget,setDrawerView,setActiveProjectId,setVersions,setCurrent,setMessages,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite,setRevision,setNotice,addLog,setLocalBuildError,siteRef,versionsRef,currentRef,setExpanded,setDrawerOpen,setProjects,activeProjectIdRef,persistGuestProjects,localBuildLock,activeRun,messages,setLocalBuildBusy,setPlanningProgress,localMessagesRef,directHosting,verifiedAccountReady,cloudHydratedRef,ownerStageToken,acknowledgedCloud,activeProject,versions,current,guest,setRenamingActiveProject,setEditingProjectName,localBuildBusy,conflicts,cloudWrites,confirmed,setBackupError,privateAdminOwner,deletingProjects,cloudSnapshotRef,mediaTurnRef,drafts,settleCloudPhase,site,activeProjectName:activeProject.name,imageUrls,setExporting,queuePixelWave,setSelectedSingle,setWavePulse,input,setLogoStudioOpen,formatTime,liveManualPreviewSite,pendingWaveRef,editModeRef}))

  const {versions,setVersions,current,setCurrent,rawSite,site,hasDraft,activePage,sitePages,siteRef,versionsRef,currentRef}=useWorkspaceVersionSnapshot(activeProject)
  const {messages,setMessages,messageClock,conversationMemory,chatRollup,memoryExpanded,setMemoryExpanded,localMessagesRef}=useWorkspaceConversation(activeProject,activeProjectId,versions,current,authUser)
  const {localBuildLock,localBuildBusy,setLocalBuildBusy,neoDagMapRun,setNeoDagMapRun,neoDagUndo,goalUndo,localBuildError,setLocalBuildError,planningProgress,setPlanningProgress,prompt,setPrompt,repairDraftRef,brandKitReviewSerial,brandKitApprovalLock,attemptedAutomaticRepairs,requestedTodo,setRequestedTodo,automaticRepairBlocked,setAutomaticRepairBlocked}=useWorkspaceRequestState(activeProject)
  const {device,setDevice,mobilePanel,setMobilePanel,expanded,setExpanded,mobileChatToggle,revision,setRevision,wavePulse,setWavePulse,notice,setNotice,backupError,setBackupError,exporting,setExporting}=useWorkspacePreviewShellState(activeProject,()=>mobilePlanningPanel(siteRef.current,localMessagesRef.current,activeProjectIdRef.current,currentRef.current))
  const {historyOpen,setHistoryOpen,accountOpen,setAccountOpen,projectsOpen,setProjectsOpen,pagesOpen,setPagesOpen,deviceOpen,setDeviceOpen,newPageName,setNewPageName,accountRef,projectsRef,pagesMenuRef,deviceMenuRef}=useWorkspaceChromeMenus(authUser?.uid??null,activeProjectId)
  const {privateAdminOwner,setPrivateAdminOwner,systemUser,systemScope,sourceHomeHandoff,systemPresentation,verifiedPlatformAdmin,privateAdminToken,adminRouteAttempt,systemRouteEpoch,setSystemRouteEpoch,openPrivateAdmin,closePrivateAdmin}=usePrivateSystemWorkspaceAuthority({authUser,setMobilePanel,setNotice,workspaceViewRef,workspaceProjectRef,showRouteLoader,projects,readCloudHydrated:()=>cloudHydratedRef.current,switchProject,navigateWorkspace})

  const {hoverPreviewSite,setHoverPreviewSite,graphPairPreviewEpoch,graphPairFocus,setGraphPairFocus,abClickSpotlight,setAbClickSpotlight,noticeUndoIndex,setNoticeUndoIndex,abSpotlightTimerRef,drawerOpen,setDrawerOpen,logFilter,setLogFilter,composerDragActive,setComposerDragActive,logoStudioOpen,setLogoStudioOpen,brandingTab,setBrandingTab,drawerView,setDrawerView,isolatedDepNodeId,setIsolatedDepNodeId,mapFocusKey,setMapFocusKey,mapInitialTodo,setMapInitialTodo,renamingActiveProject,setRenamingActiveProject,editingProjectName,setEditingProjectName}=useWorkspaceTransientEditorState()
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
  const chat = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const enhancedBuilderDraft=useRef<{brief:BuilderEditBrief;owner:string|null;projectId:string;version:number;site:string}|null>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const mapPreviewFocusRef=useRef<{projectId:string;version:number;pageId:string;elementId:string}|null>(null)
  const {editMode,setEditMode,editDirty,setEditDirty,selectedItems,setSelectedItems,selected,savedElementStyles,setSavedElementStyles,toolsOpen,setToolsOpen,lastSingleSelectedRef,contextMenu,setContextMenu,inspectorFocus,setInspectorFocus,selectionGraph,selectedRole,selectedRef,selectedItemsRef,editModeRef,moveMeta,parentLabel,hasSelectedOverrides}=useWorkspaceSelectionState({site,versions,current,pageId:activePage.id,guest})
  const {hostInstancePair,siteInstancePair}=useWorkspaceAxiomInstances(authUser,activeProjectId,systemUser)
  const {tourOpen,setTourOpen}=useWorkspaceTourState(workspaceView)

  const {waveSeqRef,pendingWaveRef,lastScrollYRef,liveManualPreviewSite,setAiSkeleton,clearAiSkeleton,queuePixelWave,handleIframeLoad}=useWorkspacePreviewBridge({iframeRef,mapPreviewFocusRef,siteRef,activeProjectIdRef,currentRef,selectedItemsRef,editModeRef,editMode,selectedItems,setToolsOpen,routeLoading,setRoutePreviewReady})

  const {persistGuestProjects,persistGuestStyles,drafts,confirmed,conflicts,cloudSnapshotRef,cloudWrites,ownerNameSave,acknowledgedCloud,deletingProjects,retryCloudSync,reconnect,recoveryBusy,recoveryMessage,beginGuestSignIn,recoverDeviceDraft}=useWorkspaceProjectLifecycle({guest,guestInventoryUnavailable,activeProjectId,versions,current,messages,setProjects,setNotice,formatTime,authUser,verifiedAccountReady,cloudHydratedRef,initialStore,projects,activeProject,activeProjectIdRef,activeAbortRef,runTimersRef,runIntervalRef,openAuthModal,addLog,setActiveProjectId,setVersions,setCurrent,setMessages,setPrompt,setMobilePanel,setRevision,navigateWorkspace,cloudStatus,setCloudStatus,cloudFailuresRef,cloudRetryInFlight,recordCloudFailure,settleCloudPhase,accountOpen,accountRef,setAccountOpen,projectsOpen,projectsRef,setProjectsOpen,pagesOpen,pagesMenuRef,setPagesOpen,deviceOpen,deviceMenuRef,setDeviceOpen,setHistoryOpen,systemUser,redoVersion,undoVersion,privateAdminOwner,adminRouteAttempt,setSystemRouteEpoch,setPrivateAdminOwner,transitionWorkspace,showRouteLoader,launchLockRef,setWorkspaceView,switchProject,workspaceView,guestHandoff,onGuestHandoff,onGuestHandoffError,revision,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,cancelProjectRun,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite})








  async function ownerStageToken() {
    if(!authUser||auth.currentUser?.uid!==authUser.uid||!verifiedAccountReady||!cloudHydratedRef.current)throw Error('Verified owner session required.')
    const token=await authUser.getIdToken()
    if(auth.currentUser?.uid!==authUser.uid)throw Error('Account changed.')
    return token
  }

  const directHosting = firebaseTarget.mode === 'staging' && firebaseTarget.draftStorage === 'firebase-owner-direct'





  const {switchSitePage,createSitePage,deleteSitePage}=workspacePageActions({hoverPreviewSite,messages,currentRef,siteRef,versionsRef,setHoverPreviewSite,setPagesOpen,setVersions,setSelectedItems,lastScrollYRef,setRevision,setNotice,newPageName,setNewPageName,commitSite})

  const {addJourneyCard,duplicateJourneyCard,deleteJourneyCard,addPricingPlan,duplicatePricingPlan,deletePricingPlan,addTestimonial,duplicateTestimonial,deleteTestimonial,addFaqItem,duplicateFaqItem,deleteFaqItem,deletePageSection,setDraftElementVisibility,deleteContextElement,resetElementGeometry}=workspaceContentActions({siteRef,currentRef,commitSite,setNotice,setNoticeUndoIndex,setSelectedItems})

  const {setSelectedSingle,removeSelectedItem,focusSelectedItem,clearSelection,toggleAboutSection,selectParentElement,moveSelectedElement,toggleEditMode,updateElementStyle,updateElementText,updateElementLink,applyMediaFile,previewElementStyle,previewElementAnimation,replayElementAnimation,previewElementText,applyMediaUrl,resetElementOverrides}=workspaceEditorActions({site,siteRef,selected,selectedRef,selectedItemsRef,selectionGraph,activePage,iframeRef,setSelectedItems,editMode,editDirty,current,liveManualPreviewSite,setEditMode,setEditDirty,setWavePulse,setNotice,commitSite,addLog,activeProjectIdRef,editModeRef,hoverPreviewSite})


  const {commitVerifiedLocalRepair,prefillOwnerRepair,revealMapQuestion,openMapBrandReview,openMapOwnerInput,openSiteTodo,openDepMapForNode,handleQuickFixFromLog,handleInspectFromDepMap,executeSiteNeoDag,undoNeoDag,executeGoalPass,undoGoalPass,executeTypedGraphEdit,applyImageAppearanceEdit}=bindWorkspaceGraphActions(()=>({guest,activeProjectIdRef,activeProjectId,siteRef,setNotice,versionsRef,currentRef,formatTime,projects,messages,commitSite,setLogs,activeRun,localBuildBusy,prompt,repairDraftRef,setPrompt,setDrawerView,setDrawerOpen,setMobilePanel,setSelectedItems,input,setLogoStudioOpen,setMemoryExpanded,openGuidedBrandKit,localMessagesRef,setMessages,switchProject,hasDraft,openAuthModal,setMapInitialTodo,setIsolatedDepNodeId,setMapFocusKey,responsiveEvidenceRef,setResponsiveRecheck,authUser,directHosting,ownerStageToken,acknowledgedCloud,hoverPreviewSite,switchSitePage,mapPreviewFocusRef,selectedItemsRef,iframeRef,setEditMode,setToolsOpen,setInspectorFocus,setSelectedSingle,activeRunMetaRef,localBuildLock,mediaTurnRef,goalPassOwnerReady,activeAbortRef,setLocalBuildBusy,setActiveRun,setNeoDagMapRun,neoDagUndo,setAutomaticRepairBlocked,goalUndo,addLog,setNoticeUndoIndex,setEditDirty,systemUser,verifiedAccountReady,cloudHydratedRef}))

  const {brandOwnerScope,openGuidedBrandKit,approveGuidedBrandKit,approveBrandParameters,closeGuidedBrandKit}=workspaceBrandActions({authUser,activeRun,localBuildBusy,brandKitApprovalLock,setNotice,siteRef,repairDraftRef,setPrompt,setHoverPreviewSite,setBrandingTab,setLogoStudioOpen,setSelectedItems,setDrawerView,setDrawerOpen,setMobilePanel,activeProjectIdRef,currentRef,guest,localMessagesRef,commitVerifiedLocalRepair,setMessages,verifiedAccountReady,cloudHydratedRef,ownerNameSave,cloudSnapshotRef,acknowledgedCloud,conflicts,confirmed,cloudWrites,setCloudStatus,recordCloudFailure,queuePixelWave,versionsRef,setProjects,setVersions,setCurrent,setWavePulse,settleCloudPhase,addLog,projects,messages,formatTime,commitSite})


  useWorkspacePreviewEvents({iframeRef,input,siteRef,editModeRef,lastScrollYRef,expanded,setExpanded,setContextMenu,setSelectedItems,setHoverPreviewSite,setMobilePanel,setEditMode,setEditDirty,updateElementText,updateElementStyle,switchSitePage,commitSite})

  useWorkspaceRuntimeErrors(addLog)

  useWorkspaceChatAutoScroll({runTimersRef,runIntervalRef,activeRun,messages,mobilePanel,chat})

  useWorkspaceNoticeExpiry(notice,noticeUndoIndex,setNotice,setNoticeUndoIndex)

  const {imageUrls,layoutKey,responsiveEvidence,setResponsiveEvidence,setResponsiveRecheck,responsiveEvidenceRef,layoutVerified,repairExactResponsiveLayout,checklistGraph,neoBindings,checklist,openNextAction,previewSrcDoc,setLocalMotionPreview}=useWorkspacePreviewVerification({site,versions,current,hasDraft,workspaceView,routeLoading,activeRunMetaRef,localBuildLock,mediaTurnRef,editModeRef,hoverPreviewSite,siteRef,activeProjectIdRef,currentRef,authUser,verifiedAccountReady,cloudHydratedRef,guest,setNotice,commitSite,commitVerifiedLocalRepair,accountDepContext,activeProjectId,messages,activeRun,localBuildBusy,cloudStatus,automaticRepairBlocked,revealMapQuestion,setMobilePanel,input,localMessagesRef,openGuidedBrandKit,openMapOwnerInput,handleQuickFixFromLog,formatTime,setMessages,systemUser,goalPassOwnerReady,editMode,repairDraftRef,attemptedAutomaticRepairs,setAutomaticRepairBlocked,executeSiteNeoDag,setLogs,nextLogId,rawSite,revision,liveManualPreviewSite,selectedItemsRef,lastScrollYRef})

  function openCurrentReleaseReview(){
    if(OWNER_LOCAL_ONLY){setNotice('Publishing is disabled in this owner-local build. Export a private backup from the project menu.');return}
    setPublishConnectionsOpen(false)
    if(siteRef.current.buildPhase==='awaiting-clarification'){setNotice('Complete planning and build a draft before publishing.');return}
    const blockers=capabilityReleaseBlockers(versionsRef.current[currentRef.current]?.capabilityBindings,siteRef.current)
    if(blockers.length){setNotice(blockers[0]);return}
    setPublishProgress('idle');setPublishCompletion(0)
    setPublishTarget({site:siteRef.current,versionIndex:currentRef.current});setPublishModalOpen(true)
  }

  function goalPassOwnerReady(owner:string|null){return owner===(authUser?.uid??null)&&(owner===null?guest:verifiedAccountReady&&cloudHydratedRef.current&&acknowledgedCloud.current.has(activeProjectIdRef.current)&&!conflicts.current.has(activeProjectIdRef.current))}

  const {startGraphPair,previewGraphPair,cancelGraphPair,handleChooseAB,handleAnswerClarifyingQuestion,handleSubmitClarifyingQuestions,handleEditClarifyingQuestions,handleApprovePlan,handleAdjustPlanAnswers,handleDismissPlan,handleRetryAction,copyAssistantMessage,reuseAssistantMessage,requestRewind,handleRewindPreview,handleRewindResetSiteAndChat,saveFooterSocialRequest,finishCapabilityQuestionnaire,confirmCapabilityRemoval,builderDrafts,builderIdlePhrases,builderShowTyping,ranked,prefillBuilderDraft,submit,onDraftChange,promptAssistProps,routeMediaFile,handleAttachFile,mediaActions,handleGenerateLogoPair,handleChooseLogo,handleNextLogoPair,startAiImageTurn,handleChooseAiImage,handleSwitchToCuratedVisual,handleChooseVisualPreset,runPrompt,builderComposerLocked,builderComposerExpanded}=useWorkspaceConversationFlow({siteRef,activeProjectIdRef,currentRef,localBuildLock,mediaTurnRef,activeAbortRef,activeRunMetaRef,setActiveRun,setLocalBuildBusy,setMessages,setPrompt,setMobilePanel,setNotice,setHoverPreviewSite,commitSite,abSpotlightTimerRef,setAbClickSpotlight,waveSeqRef,pendingWaveRef,iframeRef,goalPassOwnerReady,repairDraftRef,pendingAttachment,graphPairPreviewEpoch,localMessagesRef,setGraphPairFocus,setEditMode,setEditDirty,setSelectedItems,setToolsOpen,setNoticeUndoIndex,messages,authUser,verifiedAccountReady,cloudHydratedRef,versionsRef,setDrawerOpen,setDrawerView,runPlanFlow,addLog,setProjects,setLogoStudioOpen,setWavePulse,current,imageUrls,selectedItemsRef,brandKitReviewSerial,setMediaTurn,setBrandingTab,chat,activeRun,openGuidedBrandKit,commitVerifiedLocalRepair,localBuildBusy,prompt,input,selectedItems,activeProjectId,setRewindConfirm,rewindConfirm,rollbackToVersion,formatTime,setVersions,setCurrent,setRevision,guest,projects,enhancedBuilderDraft,projectGraphWorkspace,hasDraft,responsiveEvidenceRef,executeSiteNeoDag,activeProject,executeGoalPass,checklistGraph,checklist,setRequestedTodo,revealMapQuestion,openMapOwnerInput,handleInspectFromDepMap,ownerNameSave,cloudSnapshotRef,acknowledgedCloud,conflicts,confirmed,cloudWrites,setCloudStatus,queuePixelWave,settleCloudPhase,recordCloudFailure,reconnect,updateElementStyle,updateElementText,executeTypedGraphEdit,homeHandoffRef,workspaceView,routeScene,versions,site,selectedRole,activePage,systemUser,setBuilderComposerFocused,selectionGraph,selected,editMode,applyMediaFile,setPendingAttachment,mediaTurn,authModalOpen,accountOpen,projectsOpen,pagesOpen,deviceOpen,tourOpen,historyOpen,publishModalOpen,publishConnectionsOpen,contextMenu,logoStudioOpen,toolsOpen,builderAttachmentOpen,requestedTodo,builderComposerFocused,goalUndo})

  const {errorCount,warningCount,infoCount,visibleLogs,toggleLogFilter}=workspaceDiagnosticControls({logs,logFilter,drawerOpen,drawerView,setDrawerOpen,setLogFilter,setDrawerView})

  const entryGate=renderWorkspaceEntryGate({guestInventoryUnavailable,authUser,verifiedAccountReady,authModalOpen,openAuthModal,setAuthModalOpen,setVerifiedAccountReady,setAuthTick,cloudHydratedRef,privateAdminOwner,cloudStatus})
  if(entryGate)return entryGate
  const guestHandoffStatus=renderGuestHandoffStatus({authUser,guestHandoffError,guestHandoff,recoveryMessage,recoveryBusy,recoverDeviceDraft})
  const privateAdminActive=Boolean(authUser&&privateAdminOwner===authUser.uid)
  const routeOverlay=routeLoading ? <PortalTransition key={routeLoading.id} entrance={routeLoading} ready={!routeLoading.waitForPreview||privateAdminActive||workspaceView==='home'||!hasDraft||routePreviewReady===routeLoading.id} target={routeTargetRef} onDone={()=>finishRouteLoader(routeLoading)} /> : null
  if(privateAdminActive&&!systemScope.ready&&!systemScope.failed)return <StudioLoader brief />
  if(privateAdminActive&&!systemScope.ready)return <WorkspaceSystemUnavailable failed={systemScope.failed} onRetry={systemScope.retry} onClose={()=>closePrivateAdmin()}/>

  if (!privateAdminActive && workspaceView === 'home') return <WorkspaceHomeRoute projects={projects} activeProjectId={activeProjectId} routeTargetRef={routeTargetRef} routeScene={routeScene} startFromHome={startFromHome} sourceHomeHandoff={sourceHomeHandoff} authUser={authUser} routeParticleKey={routeParticleKey} openHomeProject={openHomeProject} renameHomeProject={renameHomeProject} setPendingAttachment={setPendingAttachment} finishHomePlanning={finishHomePlanning} authModalOpen={authModalOpen} privateAdminToken={privateAdminToken} openPrivateAdmin={openPrivateAdmin} verifiedPlatformAdmin={verifiedPlatformAdmin} openSiteTodo={openSiteTodo} openAuthModal={openAuthModal} cloudStatus={cloudStatus} setNotice={setNotice} activeRun={activeRun} localBuildBusy={localBuildBusy} pendingAttachment={pendingAttachment} switchProject={switchProject} importPrivateBackup={importPrivateBackup} backupError={backupError} beginGuestSignIn={beginGuestSignIn} guestHandoffStatus={guestHandoffStatus} authModalView={authModalView} setAuthModalOpen={setAuthModalOpen} setAuthTick={setAuthTick} routeOverlay={routeOverlay} />


  const presentation=projectWorkspacePresentation({projectsRef,accountRef,privateAdminActive,activeProject,activeProjectId,verifiedPlatformAdmin,authUser,projects,verifiedAccountReady,cloudHydratedRef,current,projectsOpen,setProjectsOpen,renamingActiveProject,setRenamingActiveProject,editingProjectName,setEditingProjectName,renameActiveProject,systemScope,openPrivateAdmin,adminRouteAttempt,setPrivateAdminOwner,switchProject,setMapInitialTodo,setIsolatedDepNodeId,setMapFocusKey,setMobilePanel,setDrawerOpen,setDrawerView,navigateWorkspace,showRouteLoader,deleteProject,finishHomePlanning,setHistoryOpen,downloadPrivateBackup,importPrivateBackup,accountOpen,setAccountOpen,cloudStatus,publishProgress,publishCompletion,openCurrentReleaseReview,setNotice,setPublishProgress,setPublishCompletion,setPublishTarget,siteRef,currentRef,setPublishConnectionsOpen,setPublishModalOpen,privateAdminToken,closePrivateAdmin,openAuthModal,openSiteTodo,setTourOpen,publishModalOpen,publishConnectionsOpen,versions,publishTarget,domainDraftAt,updateDomainDraft,site,responsiveEvidence,exporting,setAuthModalOpen,activeProjectIdRef,setResponsiveEvidence,setResponsiveRecheck,openDepMapForNode,responsiveEvidenceRef,prefillOwnerRepair,handleQuickFixFromLog,formatTime,exportSite,setVersions,addLog,beginGuestSignIn,guestHandoffStatus,authModalOpen,authModalView,setAuthTick,contextMenu,selected,activePage,parentLabel,hasSelectedOverrides,moveMeta,hoverPreviewSite,selectionGraph,activeRun,localBuildBusy,setContextMenu,setToolsOpen,setInspectorFocus,startGraphPair,setDraftElementVisibility,duplicateJourneyCard,duplicatePricingPlan,duplicateTestimonial,duplicateFaqItem,moveSelectedElement,selectParentElement,resetElementOverrides,resetElementGeometry,deleteContextElement,notice,noticeUndoIndex,rollbackToVersion,setNoticeUndoIndex,tourOpen,systemUser,systemPresentation,historyOpen,expanded,mobilePanel,mobileChatToggle,hasDraft,drawerOpen,drawerView,routeScene,wavePulse,routeParticleKey,device,sourceHomeHandoff,hostInstancePair,siteInstancePair,messages,localMessagesRef,prompt,input,pendingAttachment,repairDraftRef,handleRetryAction,setSelectedItems,setPrompt,saveFooterSocialRequest,setMessages,prefillBuilderDraft,neoDagUndo,undoNeoDag,goalUndo,undoGoalPass,finishCapabilityQuestionnaire,confirmCapabilityRemoval,handleChooseLogo,handleNextLogoPair,handleChooseAiImage,startAiImageTurn,handleSwitchToCuratedVisual,applyMediaFile,imageUrls,handleChooseVisualPreset,graphPairFocus,cancelGraphPair,previewGraphPair,setHoverPreviewSite,handleChooseAB,guest,setLocalMotionPreview,approveLocalGraphPlan,handleApprovePlan,handleAdjustPlanAnswers,handleDismissPlan,acknowledgedCloud,conflicts,approveGuidedBrandKit,closeGuidedBrandKit,openGuidedBrandKit,handleAnswerClarifyingQuestion,handleSubmitClarifyingQuestions,handleEditClarifyingQuestions,messageClock,rewindConfirm,requestRewind,copyAssistantMessage,reuseAssistantMessage,handleRewindPreview,handleRewindResetSiteAndChat,setRewindConfirm,chat,logoStudioOpen,commitSite,setBrandingTab,setLogoStudioOpen,conversationMemory,chatRollup,memoryExpanded,setMemoryExpanded,requestedTodo,checklist,openNextAction,setRequestedTodo,projectGraphWorkspace,brandingTab,approveBrandParameters,handleGenerateLogoPair,mediaActions,selectedItems,lastSingleSelectedRef,toolsOpen,clearSelection,previewElementStyle,updateElementStyle,previewElementAnimation,replayElementAnimation,previewElementText,updateElementText,updateElementLink,switchSitePage,applyMediaUrl,toggleAboutSection,addJourneyCard,deleteJourneyCard,addPricingPlan,deletePricingPlan,addTestimonial,deleteTestimonial,addFaqItem,deleteFaqItem,applyImageAppearanceEdit,inspectorFocus,savedElementStyles,setSavedElementStyles,persistGuestStyles,runPrompt,brandOwnerScope,submit,builderComposerExpanded,builderDrafts,ranked,builderComposerLocked,builderComposerFocused,setBuilderComposerFocused,activeRunMetaRef,localBuildLock,mediaTurnRef,dragDepthRef,setComposerDragActive,composerDragActive,routeMediaFile,editMode,focusSelectedItem,removeSelectedItem,setPendingAttachment,setEditMode,setEditDirty,builderShowTyping,onDraftChange,builderIdlePhrases,handleAttachFile,setBuilderAttachmentOpen,promptAssistProps,stopActiveRun,isolatedDepNodeId,mapFocusKey,accountDepContext,repairExactResponsiveLayout,retryCloudSync,openMapOwnerInput,openMapBrandReview,goalPassOwnerReady,neoDagMapRun,neoBindings,executeSiteNeoDag,automaticRepairBlocked,layoutKey,commitVerifiedLocalRepair,executeTypedGraphEdit,mapInitialTodo,handleInspectFromDepMap,logFilter,setLogFilter,toggleLogFilter,logs,visibleLogs,errorCount,warningCount,infoCount,setLogs,layoutVerified,editDirty,toggleEditMode,pagesMenuRef,pagesOpen,setPagesOpen,sitePages,deleteSitePage,newPageName,setNewPageName,createSitePage,deviceMenuRef,deviceOpen,setDeviceOpen,setDevice,undoVersion,redoVersion,setExpanded,localBuildError,planningProgress,abClickSpotlight,abSpotlightTimerRef,setAbClickSpotlight,iframeRef,revision,handleIframeLoad,previewSrcDoc})
  return <><div ref={routeTargetRef} tabIndex={-1} inert={routeScene!=='settled'} data-studio-route-scene={routeScene} data-studio-route-view="builder" data-workspace-mode={privateAdminActive?'super-admin':undefined} data-system-project={privateAdminActive?SYSTEM_PROJECT_ID:undefined} className="os-route-target os-builder-viewport flex min-h-0 flex-col overflow-clip bg-shell text-sm text-ink">
    {presentation.editor}

    {presentation.drawers}
  </div>{routeOverlay}</>
}
