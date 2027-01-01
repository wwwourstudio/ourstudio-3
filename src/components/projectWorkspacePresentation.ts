import {projectWorkspaceChrome,type WorkspaceChromeScope} from './projectWorkspaceChrome'
import {projectWorkspaceEditorSurface,type WorkspaceEditorSurfaceScope} from './projectWorkspaceEditorSurface'
import {selectWorkspaceProps} from './selectWorkspaceProps'

export type WorkspacePresentationScope=WorkspaceChromeScope&WorkspaceEditorSurfaceScope
/** Split shared presentation into chrome and editor; each receives precisely its declared scope. */
export function projectWorkspacePresentation(scope:WorkspacePresentationScope){
 const chrome=projectWorkspaceChrome(selectWorkspaceProps(scope,
      'projectsRef','accountRef','privateAdminActive','activeProject','activeProjectId','verifiedPlatformAdmin','authUser','projects',
      'verifiedAccountReady','cloudHydratedRef','current','projectsOpen','setProjectsOpen','renamingActiveProject','setRenamingActiveProject','editingProjectName',
      'setEditingProjectName','renameActiveProject','systemScope','openPrivateAdmin','adminRouteAttempt','setPrivateAdminOwner','switchProject','setMapInitialTodo',
      'setIsolatedDepNodeId','setMapFocusKey','setMobilePanel','setDrawerOpen','setDrawerView','navigateWorkspace','showRouteLoader','deleteProject',
      'finishHomePlanning','setHistoryOpen','downloadPrivateBackup','importPrivateBackup','accountOpen','setAccountOpen','cloudStatus','publishProgress',
      'publishCompletion','openCurrentReleaseReview','setNotice','setPublishProgress','setPublishCompletion','setPublishTarget','siteRef','currentRef',
      'setPublishConnectionsOpen','setPublishModalOpen','privateAdminToken','closePrivateAdmin','openAuthModal','openSiteTodo','setTourOpen','publishModalOpen',
      'publishConnectionsOpen','versions','publishTarget','domainDraftAt','updateDomainDraft','site','responsiveEvidence','exporting',
      'setAuthModalOpen','activeProjectIdRef','setResponsiveEvidence','setResponsiveRecheck','openDepMapForNode','responsiveEvidenceRef','prefillOwnerRepair','handleQuickFixFromLog',
      'formatTime','exportSite','setVersions','addLog','beginGuestSignIn','guestHandoffStatus','authModalOpen','authModalView',
      'setAuthTick','contextMenu','selected','activePage','parentLabel','hasSelectedOverrides','moveMeta','hoverPreviewSite',
      'selectionGraph','activeRun','localBuildBusy','setContextMenu','setToolsOpen','setInspectorFocus','startGraphPair','setDraftElementVisibility',
      'duplicateJourneyCard','duplicatePricingPlan','duplicateTestimonial','duplicateFaqItem','moveSelectedElement','selectParentElement','resetElementOverrides','resetElementGeometry',
      'deleteContextElement','notice','noticeUndoIndex','rollbackToVersion','setNoticeUndoIndex','tourOpen','systemUser','systemPresentation',
      'historyOpen'
    ))
 const editor=projectWorkspaceEditorSurface(selectWorkspaceProps(scope,
      'expanded','mobilePanel','setMobilePanel','mobileChatToggle','privateAdminActive','hasDraft','drawerOpen','drawerView',
      'systemUser','systemScope','systemPresentation','privateAdminToken','closePrivateAdmin','routeScene','wavePulse','routeParticleKey',
      'device','setNotice','sourceHomeHandoff','hostInstancePair','siteInstancePair','messages','current','activeRun',
      'localBuildBusy','activeProjectIdRef','activeProjectId','currentRef','authUser','localMessagesRef','prompt','input',
      'pendingAttachment','repairDraftRef','handleRetryAction','setSelectedItems','setPrompt','saveFooterSocialRequest','setMessages','openDepMapForNode',
      'prefillBuilderDraft','neoDagUndo','undoNeoDag','goalUndo','undoGoalPass','finishCapabilityQuestionnaire','confirmCapabilityRemoval','site',
      'handleChooseLogo','handleNextLogoPair','addLog','handleChooseAiImage','startAiImageTurn','handleSwitchToCuratedVisual','applyMediaFile','imageUrls',
      'handleChooseVisualPreset','graphPairFocus','cancelGraphPair','previewGraphPair','setHoverPreviewSite','handleChooseAB','rollbackToVersion','openCurrentReleaseReview',
      'domainDraftAt','updateDomainDraft','guest','setLocalMotionPreview','approveLocalGraphPlan','handleApprovePlan','handleAdjustPlanAnswers','handleDismissPlan',
      'verifiedAccountReady','cloudHydratedRef','acknowledgedCloud','conflicts','approveGuidedBrandKit','closeGuidedBrandKit','openGuidedBrandKit','handleAnswerClarifyingQuestion',
      'handleSubmitClarifyingQuestions','handleEditClarifyingQuestions','versions','messageClock','rewindConfirm','requestRewind','copyAssistantMessage','reuseAssistantMessage',
      'handleRewindPreview','handleRewindResetSiteAndChat','setRewindConfirm','chat','activeProject','logoStudioOpen','commitSite','setBrandingTab',
      'setLogoStudioOpen','openAuthModal','conversationMemory','chatRollup','memoryExpanded','setMemoryExpanded','requestedTodo','checklist',
      'openNextAction','setRequestedTodo','projectGraphWorkspace','selected','brandingTab','approveBrandParameters','handleGenerateLogoPair','mediaActions',
      'selectedItems','lastSingleSelectedRef','toolsOpen','parentLabel','hasSelectedOverrides','moveMeta','selectParentElement','moveSelectedElement',
      'clearSelection','previewElementStyle','updateElementStyle','previewElementAnimation','replayElementAnimation','previewElementText','updateElementText','updateElementLink',
      'switchSitePage','applyMediaUrl','toggleAboutSection','addJourneyCard','duplicateJourneyCard','deleteJourneyCard','addPricingPlan','duplicatePricingPlan',
      'deletePricingPlan','addTestimonial','duplicateTestimonial','deleteTestimonial','addFaqItem','duplicateFaqItem','deleteFaqItem','applyImageAppearanceEdit',
      'inspectorFocus','savedElementStyles','setSavedElementStyles','persistGuestStyles','resetElementOverrides','resetElementGeometry','runPrompt','brandOwnerScope',
      'submit','builderComposerExpanded','builderDrafts','ranked','builderComposerLocked','builderComposerFocused','setBuilderComposerFocused','activeRunMetaRef',
      'localBuildLock','mediaTurnRef','dragDepthRef','setComposerDragActive','composerDragActive','routeMediaFile','editMode','focusSelectedItem',
      'setContextMenu','removeSelectedItem','setToolsOpen','setPendingAttachment','setEditMode','setEditDirty','builderShowTyping','onDraftChange',
      'builderIdlePhrases','handleAttachFile','setBuilderAttachmentOpen','promptAssistProps','stopActiveRun','setDrawerView','setDrawerOpen','isolatedDepNodeId',
      'mapFocusKey','accountDepContext','responsiveEvidence','setResponsiveEvidence','setResponsiveRecheck','repairExactResponsiveLayout','retryCloudSync','openMapOwnerInput',
      'openMapBrandReview','goalPassOwnerReady','neoDagMapRun','neoBindings','executeSiteNeoDag','siteRef','responsiveEvidenceRef','cloudStatus',
      'automaticRepairBlocked','layoutKey','commitVerifiedLocalRepair','executeTypedGraphEdit','handleQuickFixFromLog','formatTime','mapInitialTodo','handleInspectFromDepMap',
      'logFilter','setLogFilter','toggleLogFilter','logs','visibleLogs','errorCount','warningCount','infoCount',
      'setLogs','openSiteTodo','layoutVerified','setTourOpen','editDirty','toggleEditMode','pagesMenuRef','pagesOpen',
      'setPagesOpen','activePage','sitePages','deleteSitePage','newPageName','setNewPageName','createSitePage','deviceMenuRef',
      'deviceOpen','setDeviceOpen','setDevice','undoVersion','redoVersion','historyOpen','setHistoryOpen','setExpanded',
      'setDraftElementVisibility','localBuildError','planningProgress','abClickSpotlight','abSpotlightTimerRef','setAbClickSpotlight','iframeRef','revision',
      'handleIframeLoad','previewSrcDoc'
    ),chrome.header)
 return {editor,drawers:chrome.drawers}
}
