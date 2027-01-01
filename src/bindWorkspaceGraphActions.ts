import {workspaceVerifiedRepairActions} from './workspaceVerifiedRepairActions'
import {workspaceMapOwnerInputActions} from './workspaceMapOwnerInputActions'
import {workspaceMapDiagnosticActions} from './workspaceMapDiagnosticActions'
import {workspaceSiteDagActions} from './workspaceSiteDagActions'
import {workspaceGoalPassActions} from './workspaceGoalPassActions'
import {workspaceTypedGraphEditActions} from './workspaceTypedGraphEditActions'

export type WorkspaceGraphActions=ReturnType<typeof workspaceVerifiedRepairActions>&ReturnType<typeof workspaceMapOwnerInputActions>&ReturnType<typeof workspaceMapDiagnosticActions>&ReturnType<typeof workspaceSiteDagActions>&ReturnType<typeof workspaceGoalPassActions>&ReturnType<typeof workspaceTypedGraphEditActions>
export type WorkspaceGraphActionScope=Omit<Parameters<typeof workspaceVerifiedRepairActions>[0]&Parameters<typeof workspaceMapOwnerInputActions>[0]&Parameters<typeof workspaceMapDiagnosticActions>[0]&Parameters<typeof workspaceSiteDagActions>[0]&Parameters<typeof workspaceGoalPassActions>[0]&Parameters<typeof workspaceTypedGraphEditActions>[0],keyof WorkspaceGraphActions>

// Defer every read until an action is invoked, preserving the render-scoped closures.
export function bindWorkspaceGraphActions(readScope:()=>WorkspaceGraphActionScope):WorkspaceGraphActions {
  function workspaceVerifiedRepairActionsContext(){
    const {guest,activeProjectIdRef,activeProjectId,siteRef,setNotice,versionsRef,currentRef,formatTime,projects,messages,commitSite,setLogs}=readScope()
    return workspaceVerifiedRepairActions({guest,activeProjectIdRef,activeProjectId,siteRef,setNotice,versionsRef,currentRef,formatTime,projects,messages,commitSite,setLogs})
  }
  function workspaceMapOwnerInputActionsContext(){
    const {activeRun,localBuildBusy,setNotice,siteRef,activeProjectIdRef,currentRef,prompt,repairDraftRef,setPrompt,setDrawerView,setDrawerOpen,setMobilePanel,setSelectedItems,input,setLogoStudioOpen,setMemoryExpanded,openGuidedBrandKit,guest,localMessagesRef,setMessages}=readScope()
    return workspaceMapOwnerInputActions({activeRun,localBuildBusy,setNotice,siteRef,activeProjectIdRef,currentRef,prompt,repairDraftRef,setPrompt,setDrawerView,setDrawerOpen,setMobilePanel,setSelectedItems,input,setLogoStudioOpen,setMemoryExpanded,openGuidedBrandKit,guest,localMessagesRef,setMessages})
  }
  function workspaceMapDiagnosticActionsContext(){
    const {switchProject,hasDraft,openAuthModal,setMapInitialTodo,setIsolatedDepNodeId,setMapFocusKey,setMobilePanel,setDrawerOpen,setDrawerView,siteRef,responsiveEvidenceRef,setNotice,setResponsiveRecheck,guest,messages,currentRef,authUser,directHosting,activeProjectId,ownerStageToken,acknowledgedCloud,activeProjectIdRef,commitSite,hoverPreviewSite,switchSitePage,mapPreviewFocusRef,selectedItemsRef,iframeRef,setEditMode,setToolsOpen,setLogoStudioOpen,setInspectorFocus,setSelectedSingle}=readScope()
    return workspaceMapDiagnosticActions({switchProject,hasDraft,openAuthModal,setMapInitialTodo,setIsolatedDepNodeId,setMapFocusKey,setMobilePanel,setDrawerOpen,setDrawerView,siteRef,responsiveEvidenceRef,setNotice,setResponsiveRecheck,guest,messages,openMapBrandReview:actions.openMapBrandReview,openMapOwnerInput:actions.openMapOwnerInput,currentRef,authUser,directHosting,activeProjectId,ownerStageToken,acknowledgedCloud,activeProjectIdRef,commitSite,commitVerifiedLocalRepair:actions.commitVerifiedLocalRepair,executeSiteNeoDag:actions.executeSiteNeoDag,hoverPreviewSite,switchSitePage,mapPreviewFocusRef,selectedItemsRef,iframeRef,setEditMode,setToolsOpen,setLogoStudioOpen,setInspectorFocus,setSelectedSingle})
  }
  function workspaceSiteDagActionsContext(){
    const {siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,hasDraft,goalPassOwnerReady,setNotice,responsiveEvidenceRef,activeAbortRef,setLocalBuildBusy,setActiveRun,setMobilePanel,setNeoDagMapRun,localMessagesRef,commitSite,neoDagUndo,setMessages,setPrompt,setAutomaticRepairBlocked}=readScope()
    return workspaceSiteDagActions({siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,hasDraft,goalPassOwnerReady,setNotice,responsiveEvidenceRef,activeAbortRef,setLocalBuildBusy,setActiveRun,setMobilePanel,setNeoDagMapRun,localMessagesRef,commitVerifiedLocalRepair:actions.commitVerifiedLocalRepair,commitSite,neoDagUndo,setMessages,setPrompt,setAutomaticRepairBlocked})
  }
  function workspaceGoalPassActionsContext(){
    const {siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,goalPassOwnerReady,setNotice,responsiveEvidenceRef,setLocalBuildBusy,setMessages,setPrompt,commitSite,goalUndo,addLog,setMobilePanel}=readScope()
    return workspaceGoalPassActions({siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,goalPassOwnerReady,setNotice,responsiveEvidenceRef,setLocalBuildBusy,setMessages,setPrompt,commitSite,goalUndo,addLog,setMobilePanel,executeSiteNeoDag:actions.executeSiteNeoDag})
  }
  function workspaceTypedGraphEditActionsContext(){
    const {siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,hasDraft,setNotice,setLocalBuildBusy,activeAbortRef,setActiveRun,setMessages,setPrompt,commitSite,setNoticeUndoIndex,setEditMode,setEditDirty,setSelectedItems,setMobilePanel,systemUser,authUser,verifiedAccountReady,cloudHydratedRef}=readScope()
    return workspaceTypedGraphEditActions({siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,hasDraft,setNotice,setLocalBuildBusy,activeAbortRef,setActiveRun,setMessages,setPrompt,commitSite,setNoticeUndoIndex,setEditMode,setEditDirty,setSelectedItems,setMobilePanel,systemUser,authUser,verifiedAccountReady,cloudHydratedRef})
  }
  const actions:WorkspaceGraphActions={
    commitVerifiedLocalRepair:(...args)=>workspaceVerifiedRepairActionsContext().commitVerifiedLocalRepair(...args),
    prefillOwnerRepair:(...args)=>workspaceMapOwnerInputActionsContext().prefillOwnerRepair(...args),
    revealMapQuestion:(...args)=>workspaceMapOwnerInputActionsContext().revealMapQuestion(...args),
    openMapBrandReview:(...args)=>workspaceMapOwnerInputActionsContext().openMapBrandReview(...args),
    openMapOwnerInput:(...args)=>workspaceMapOwnerInputActionsContext().openMapOwnerInput(...args),
    openSiteTodo:(...args)=>workspaceMapDiagnosticActionsContext().openSiteTodo(...args),
    openDepMapForNode:(...args)=>workspaceMapDiagnosticActionsContext().openDepMapForNode(...args),
    handleQuickFixFromLog:(...args)=>workspaceMapDiagnosticActionsContext().handleQuickFixFromLog(...args),
    handleInspectFromDepMap:(...args)=>workspaceMapDiagnosticActionsContext().handleInspectFromDepMap(...args),
    executeSiteNeoDag:(...args)=>workspaceSiteDagActionsContext().executeSiteNeoDag(...args),
    undoNeoDag:(...args)=>workspaceSiteDagActionsContext().undoNeoDag(...args),
    executeGoalPass:(...args)=>workspaceGoalPassActionsContext().executeGoalPass(...args),
    undoGoalPass:(...args)=>workspaceGoalPassActionsContext().undoGoalPass(...args),
    executeTypedGraphEdit:(...args)=>workspaceTypedGraphEditActionsContext().executeTypedGraphEdit(...args),
    applyImageAppearanceEdit:(...args)=>workspaceTypedGraphEditActionsContext().applyImageAppearanceEdit(...args),
  }
  return actions
}
