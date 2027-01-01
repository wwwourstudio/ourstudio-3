import type {ComponentProps,ReactNode} from 'react'
import {auth} from '../firebase'
import type {usePrivateSystemWorkspaceAuthority} from '../usePrivateSystemWorkspaceAuthority'
import type {WorkspaceChromeScope} from './projectWorkspaceChrome'
import {selectWorkspaceProps} from './selectWorkspaceProps'
import {WorkspaceOrdinaryChat} from './ordinary-chat/WorkspaceOrdinaryChat'
import {WorkspaceEditor} from './WorkspaceEditor'
import {WorkspacePreviewRegion} from './WorkspacePreviewRegion'
import {WorkspaceOrdinaryPreview} from './WorkspaceOrdinaryPreview'
import {WorkspaceSiteMap} from './WorkspaceSiteMap'
import {WorkspaceSiteDiagnostics} from './WorkspaceSiteDiagnostics'
import {WorkspaceSystemDiagnostics} from './WorkspaceSystemDiagnostics'
import {WorkspaceSystemView} from './WorkspaceSystemView'
import {WorkspaceSystemChat} from './WorkspaceSystemChat'
import type {WorkspacePreviewToolbar} from './WorkspacePreviewToolbar'

export type WorkspaceEditorSurfaceScope=
  Pick<ComponentProps<typeof WorkspaceEditor>,'expanded'|'mobilePanel'|'setMobilePanel'|'mobileChatToggle'>
  & Pick<ComponentProps<typeof WorkspacePreviewRegion>,'privateAdminActive'|'hasDraft'|'drawerView'|'routeScene'|'wavePulse'|'routeParticleKey'>
  & Pick<WorkspaceChromeScope,'systemUser'|'systemScope'|'systemPresentation'|'privateAdminToken'|'closePrivateAdmin'>
  & Pick<ReturnType<typeof usePrivateSystemWorkspaceAuthority>,'sourceHomeHandoff'>
  & Pick<ComponentProps<typeof WorkspaceSystemDiagnostics>,'hostInstancePair'|'siteInstancePair'>
  & Pick<ComponentProps<typeof WorkspaceSystemView>,'device'>
  & ComponentProps<typeof WorkspaceOrdinaryChat>['scope']
  & ComponentProps<typeof WorkspaceSiteMap>['scope']
  & ComponentProps<typeof WorkspaceSiteDiagnostics>['scope']
  & ComponentProps<typeof WorkspaceOrdinaryPreview>
  & ComponentProps<typeof WorkspacePreviewToolbar>

/** Same editor surface for both scopes; select only exact declared props for each slot. */
export function projectWorkspaceEditorSurface(scope:WorkspaceEditorSurfaceScope,header:ReactNode){
 const {expanded,mobilePanel,setMobilePanel,mobileChatToggle,privateAdminActive,hasDraft,drawerOpen,drawerView,systemUser,systemScope,systemPresentation,privateAdminToken,closePrivateAdmin,routeScene,wavePulse,routeParticleKey,device,setNotice,sourceHomeHandoff,hostInstancePair,siteInstancePair}=scope
 const chat=systemUser?<WorkspaceSystemChat systemUser={systemUser} systemScope={systemScope} sourceProjectSite={systemPresentation.sourceProjectSite} getToken={privateAdminToken} setMobilePanel={setMobilePanel} onClose={()=>closePrivateAdmin()}/>:<WorkspaceOrdinaryChat scope={selectWorkspaceProps(scope,
      'messages','current','activeRun','localBuildBusy','activeProjectIdRef','activeProjectId','currentRef','authUser',
      'localMessagesRef','prompt','input','pendingAttachment','repairDraftRef','setNotice','handleRetryAction','setSelectedItems',
      'setPrompt','setMobilePanel','saveFooterSocialRequest','setMessages','openDepMapForNode','prefillBuilderDraft','neoDagUndo','undoNeoDag',
      'goalUndo','undoGoalPass','finishCapabilityQuestionnaire','confirmCapabilityRemoval','site','handleChooseLogo','handleNextLogoPair','addLog',
      'handleChooseAiImage','startAiImageTurn','handleSwitchToCuratedVisual','applyMediaFile','imageUrls','handleChooseVisualPreset','graphPairFocus','cancelGraphPair',
      'previewGraphPair','setHoverPreviewSite','handleChooseAB','rollbackToVersion','hasDraft','openCurrentReleaseReview','domainDraftAt','updateDomainDraft',
      'guest','setLocalMotionPreview','approveLocalGraphPlan','handleApprovePlan','handleAdjustPlanAnswers','handleDismissPlan','verifiedAccountReady','cloudHydratedRef',
      'acknowledgedCloud','conflicts','approveGuidedBrandKit','closeGuidedBrandKit','openGuidedBrandKit','handleAnswerClarifyingQuestion','handleSubmitClarifyingQuestions','handleEditClarifyingQuestions',
      'versions','messageClock','rewindConfirm','requestRewind','copyAssistantMessage','reuseAssistantMessage','handleRewindPreview','handleRewindResetSiteAndChat',
      'setRewindConfirm','chat','activeProject','logoStudioOpen','commitSite','setBrandingTab','setLogoStudioOpen','openAuthModal',
      'conversationMemory','chatRollup','memoryExpanded','setMemoryExpanded','requestedTodo','checklist','openNextAction','setRequestedTodo',
      'projectGraphWorkspace','selected','brandingTab','approveBrandParameters','handleGenerateLogoPair','mediaActions','selectedItems','lastSingleSelectedRef',
      'toolsOpen','parentLabel','hasSelectedOverrides','moveMeta','selectParentElement','moveSelectedElement','clearSelection','previewElementStyle',
      'updateElementStyle','previewElementAnimation','replayElementAnimation','previewElementText','updateElementText','updateElementLink','switchSitePage','applyMediaUrl',
      'toggleAboutSection','addJourneyCard','duplicateJourneyCard','deleteJourneyCard','addPricingPlan','duplicatePricingPlan','deletePricingPlan','addTestimonial',
      'duplicateTestimonial','deleteTestimonial','addFaqItem','duplicateFaqItem','deleteFaqItem','applyImageAppearanceEdit','inspectorFocus','savedElementStyles',
      'setSavedElementStyles','persistGuestStyles','resetElementOverrides','resetElementGeometry','runPrompt','brandOwnerScope','submit','builderComposerExpanded',
      'builderDrafts','ranked','builderComposerLocked','builderComposerFocused','setBuilderComposerFocused','activeRunMetaRef','localBuildLock','mediaTurnRef',
      'dragDepthRef','setComposerDragActive','composerDragActive','routeMediaFile','editMode','focusSelectedItem','setContextMenu','removeSelectedItem',
      'setToolsOpen','setPendingAttachment','setEditMode','setEditDirty','builderShowTyping','onDraftChange','builderIdlePhrases','handleAttachFile',
      'setBuilderAttachmentOpen','promptAssistProps','stopActiveRun'
    )}/>
 const content=systemUser?<WorkspaceSystemView user={systemUser} systemScope={systemScope} presentation={systemPresentation} device={device} onNotice={setNotice} onOpenHome={()=>{if(auth.currentUser?.uid===systemUser.uid)closePrivateAdmin(true)}} onContinueHome={(text,attachment)=>{if(auth.currentUser?.uid!==systemUser.uid)return;sourceHomeHandoff.current={owner:systemUser.uid,text,attachment};closePrivateAdmin(true)}}/>:<WorkspaceOrdinaryPreview {...selectWorkspaceProps(scope,
      'hasDraft','versions','current','messages','rollbackToVersion','activeProjectId','activeRun','localBuildBusy',
      'localBuildError','planningProgress','abClickSpotlight','abSpotlightTimerRef','setAbClickSpotlight','setHoverPreviewSite','iframeRef','revision',
      'handleIframeLoad','activeProject','previewSrcDoc','device','editMode'
    )}/>
 const map=<WorkspaceSiteMap scope={selectWorkspaceProps(scope,
      'drawerView','projectGraphWorkspace','prompt','setNotice','setDrawerView','setDrawerOpen','setMobilePanel','setPrompt',
      'isolatedDepNodeId','mapFocusKey','site','accountDepContext','responsiveEvidence','setResponsiveEvidence','setResponsiveRecheck','repairExactResponsiveLayout',
      'retryCloudSync','openMapOwnerInput','openMapBrandReview','goalPassOwnerReady','neoDagMapRun','activeProjectId','current','messages',
      'neoBindings','authUser','executeSiteNeoDag','siteRef','responsiveEvidenceRef','setMessages','guest','verifiedAccountReady',
      'cloudStatus','automaticRepairBlocked','layoutKey','switchSitePage','setEditMode','commitVerifiedLocalRepair','executeTypedGraphEdit','handleQuickFixFromLog',
      'formatTime','mapInitialTodo','commitSite','handleInspectFromDepMap','openAuthModal','addLog'
    )}/>
 const diagnostics=privateAdminActive?<WorkspaceSystemDiagnostics systemScope={systemScope} presentation={systemPresentation} setMobilePanel={setMobilePanel} hostInstancePair={hostInstancePair} siteInstancePair={siteInstancePair}/>:<WorkspaceSiteDiagnostics scope={selectWorkspaceProps(scope,
      'drawerOpen','setDrawerOpen','logFilter','setLogFilter','toggleLogFilter','logs','visibleLogs','errorCount',
      'warningCount','infoCount','setLogs','handleQuickFixFromLog','siteRef','accountDepContext','responsiveEvidenceRef','guest',
      'messages','openDepMapForNode','openSiteTodo','drawerView','mapInitialTodo','current','hasDraft','layoutVerified',
      'responsiveEvidence','layoutKey','hostInstancePair','siteInstancePair','setTourOpen'
    )}/>
 const preview=<WorkspacePreviewRegion privateAdminActive={privateAdminActive} hasDraft={hasDraft} drawerView={drawerView} toolbarProps={selectWorkspaceProps(scope,
      'privateAdminActive','systemScope','editMode','editDirty','toggleEditMode','pagesMenuRef','pagesOpen','setPagesOpen',
      'activePage','sitePages','switchSitePage','deleteSitePage','newPageName','setNewPageName','createSitePage','deviceMenuRef',
      'deviceOpen','setDeviceOpen','device','setDevice','current','versions','undoVersion','redoVersion',
      'historyOpen','setHistoryOpen','expanded','setExpanded','site','setDraftElementVisibility'
    )} staticGutter={Boolean(systemUser&&systemScope.view==='preview'&&routeScene==='settled')} routeScene={routeScene} wavePulse={wavePulse} routeParticleKey={routeParticleKey}
    content={content} map={map} diagnostics={diagnostics}/>
 return <WorkspaceEditor expanded={expanded} mobilePanel={mobilePanel} setMobilePanel={setMobilePanel} mobileChatToggle={mobileChatToggle} planning={!privateAdminActive&&!hasDraft&&!drawerOpen&&drawerView!=='map'} previewLabel={privateAdminActive?'OurStudio system workspace':drawerView==='map'?'Compiler dependency map':'Live website preview'} header={header} chat={chat} preview={preview}/>
}
