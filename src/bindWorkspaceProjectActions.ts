import {workspaceProjectNavigation} from './workspaceProjectNavigation'
import {workspaceApprovedLocalPlanActions} from './workspaceApprovedLocalPlanActions'
import {workspaceProjectMaintenance} from './workspaceProjectMaintenance'
import {workspaceVersionNavigation} from './workspaceVersionNavigation'
import {workspacePlanRunActions} from './workspacePlanRunActions'
import {commitWorkspaceSite} from './workspaceSiteCommit'
import {stopWorkspaceActiveRun} from './workspaceStopRun'

type CommitArguments=Parameters<typeof commitWorkspaceSite> extends [unknown,...infer Rest]?Rest:never
export type WorkspaceProjectActions=ReturnType<typeof workspaceProjectNavigation>&ReturnType<typeof workspaceApprovedLocalPlanActions>&ReturnType<typeof workspaceProjectMaintenance>&ReturnType<typeof workspaceVersionNavigation>&ReturnType<typeof workspacePlanRunActions>&{commitSite:(...args:CommitArguments)=>ReturnType<typeof commitWorkspaceSite>;stopActiveRun:()=>ReturnType<typeof stopWorkspaceActiveRun>}
export type WorkspaceProjectActionScope=Omit<Parameters<typeof workspaceProjectNavigation>[0]&Parameters<typeof workspaceApprovedLocalPlanActions>[0]&Parameters<typeof workspaceProjectMaintenance>[0]&Parameters<typeof workspaceVersionNavigation>[0]&Parameters<typeof workspacePlanRunActions>[0]&Parameters<typeof commitWorkspaceSite>[0]&Parameters<typeof stopWorkspaceActiveRun>[0],keyof WorkspaceProjectActions>

/** Read existing render-scoped inputs only when a project action is invoked.
 * Each existing controller receives exactly its own dependencies; no new authority. */
export function bindWorkspaceProjectActions(readScope:()=>WorkspaceProjectActionScope):WorkspaceProjectActions {
  function navigationActions(){
    const {transitionWorkspace,setWorkspaceView,launchLockRef,brandKitReviewSerial,repairDraftRef,homeHandoffRef,setPendingAttachment,activeAbortRef,activeRunMetaRef,runTimersRef,runIntervalRef,clearAiSkeleton,setActiveRun,projects,activeProjectId,authUser,setProjectsOpen,setPrompt,setMobilePanel,setPublishModalOpen,setPublishTarget,setDrawerView,setActiveProjectId,setVersions,setCurrent,setMessages,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite,setRevision,setNotice,addLog,setLocalBuildError,siteRef,versionsRef,currentRef,setExpanded,setDrawerOpen,setProjects,activeProjectIdRef,persistGuestProjects}=readScope()
    return workspaceProjectNavigation({transitionWorkspace,setWorkspaceView,launchLockRef,brandKitReviewSerial,repairDraftRef,homeHandoffRef,setPendingAttachment,activeAbortRef,activeRunMetaRef,runTimersRef,runIntervalRef,clearAiSkeleton,setActiveRun,projects,activeProjectId,authUser,setProjectsOpen,setPrompt,setMobilePanel,setPublishModalOpen,setPublishTarget,setDrawerView,setActiveProjectId,setVersions,setCurrent,setMessages,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite,setRevision,setNotice,addLog,setLocalBuildError,siteRef,versionsRef,currentRef,setExpanded,setDrawerOpen,setProjects,activeProjectIdRef,persistGuestProjects})
  }
  function approvedLocalPlanActions(){
    const {localBuildLock,activeRun,siteRef,messages,activeProjectId,currentRef,setNotice,setLocalBuildBusy,setLocalBuildError,setPlanningProgress,activeProjectIdRef,localMessagesRef,directHosting,authUser,verifiedAccountReady,cloudHydratedRef,ownerStageToken,acknowledgedCloud,setMessages,versionsRef,setProjects,setMobilePanel,setSelectedItems,setEditMode,setPendingAttachment,persistGuestProjects,setProjectsOpen}=readScope()
    return workspaceApprovedLocalPlanActions({localBuildLock,activeRun,siteRef,messages,activeProjectId,currentRef,setNotice,setLocalBuildBusy,setLocalBuildError,setPlanningProgress,activeProjectIdRef,localMessagesRef,directHosting,authUser,verifiedAccountReady,cloudHydratedRef,ownerStageToken,acknowledgedCloud,commitSite:actions.commitSite,setMessages,versionsRef,setProjects,setMobilePanel,setSelectedItems,setEditMode,navigateWorkspace:actions.navigateWorkspace,stopActiveRun:actions.stopActiveRun,setPendingAttachment,persistGuestProjects,setProjectsOpen})
  }
  function maintenanceActions(){
    const {projects,activeProject,activeProjectId,versions,current,messages,guest,authUser,setNotice,setRenamingActiveProject,setEditingProjectName,setProjects,persistGuestProjects,addLog,activeRun,localBuildBusy,verifiedAccountReady,cloudHydratedRef,conflicts,cloudWrites,acknowledgedCloud,confirmed,setBackupError,setActiveProjectId,setVersions,setCurrent,setMessages,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite,setRevision,setPrompt,privateAdminOwner,deletingProjects,cloudSnapshotRef,activeProjectIdRef,activeRunMetaRef,localBuildLock,mediaTurnRef,drafts,settleCloudPhase}=readScope()
    return workspaceProjectMaintenance({projects,activeProject,activeProjectId,versions,current,messages,guest,authUser,setNotice,setRenamingActiveProject,setEditingProjectName,setProjects,persistGuestProjects,addLog,activeRun,localBuildBusy,verifiedAccountReady,cloudHydratedRef,conflicts,cloudWrites,acknowledgedCloud,confirmed,setBackupError,cancelProjectRun:actions.cancelProjectRun,setActiveProjectId,setVersions,setCurrent,setMessages,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite,setRevision,setPrompt,navigateWorkspace:actions.navigateWorkspace,privateAdminOwner,deletingProjects,cloudSnapshotRef,activeProjectIdRef,activeRunMetaRef,localBuildLock,mediaTurnRef,drafts,settleCloudPhase})
  }
  function versionNavigation(){
    const {site,current,activeProjectName,imageUrls,setNotice,setExporting,addLog,versions,siteRef,queuePixelWave,setCurrent,setSelectedSingle,setRevision,setWavePulse}=readScope()
    return workspaceVersionNavigation({site,current,activeProjectName,imageUrls,setNotice,setExporting,addLog,versions,siteRef,queuePixelWave,setCurrent,setSelectedSingle,setRevision,setWavePulse})
  }
  function planRunActions(){
    const {siteRef,currentRef,versionsRef,activeProjectIdRef,activeProjectName,activeAbortRef,activeRunMetaRef,input,setPrompt,setLogoStudioOpen,setWavePulse,setActiveRun,setMessages,setNotice,addLog}=readScope()
    return workspacePlanRunActions({siteRef,currentRef,versionsRef,activeProjectIdRef,activeProjectName,activeAbortRef,activeRunMetaRef,input,setPrompt,setLogoStudioOpen,setWavePulse,setActiveRun,setMessages,setNotice,addLog,commitSite:actions.commitSite})
  }
  function commitActions(...args:CommitArguments){
    const {versionsRef,currentRef,siteRef,activeProjectIdRef,guest,projects,messages,formatTime,liveManualPreviewSite,pendingWaveRef,clearAiSkeleton,queuePixelWave,setHoverPreviewSite,setVersions,setCurrent,setWavePulse,setNotice,editModeRef,setEditDirty,addLog}=readScope()
    return commitWorkspaceSite({versionsRef,currentRef,siteRef,activeProjectIdRef,guest,projects,messages,formatTime,liveManualPreviewSite,pendingWaveRef,clearAiSkeleton,queuePixelWave,setHoverPreviewSite,setVersions,setCurrent,setWavePulse,setNotice,editModeRef,setEditDirty,addLog},...args)
  }
  function stopActions(){
    const {activeAbortRef,activeRunMetaRef,runIntervalRef,runTimersRef,clearAiSkeleton,activeRun,input,setActiveRun,setNotice,addLog,setMessages}=readScope()
    return stopWorkspaceActiveRun({activeAbortRef,activeRunMetaRef,runIntervalRef,runTimersRef,clearAiSkeleton,activeRun,input,setActiveRun,setNotice,addLog,setMessages})
  }
  const actions:WorkspaceProjectActions={
    navigateWorkspace:(...args)=>navigationActions().navigateWorkspace(...args),
    cancelProjectRun:(...args)=>navigationActions().cancelProjectRun(...args),
    switchProject:(...args)=>navigationActions().switchProject(...args),
    createProject:(...args)=>navigationActions().createProject(...args),
    startFromHome:(...args)=>navigationActions().startFromHome(...args),
    openHomeProject:(...args)=>navigationActions().openHomeProject(...args),
    approveLocalGraphPlan:(...args)=>approvedLocalPlanActions().approveLocalGraphPlan(...args),
    finishHomePlanning:(...args)=>approvedLocalPlanActions().finishHomePlanning(...args),
    renameActiveProject:(...args)=>maintenanceActions().renameActiveProject(...args),
    renameHomeProject:async (...args)=>maintenanceActions().renameHomeProject(...args),
    downloadPrivateBackup:(...args)=>maintenanceActions().downloadPrivateBackup(...args),
    importPrivateBackup:async (...args)=>maintenanceActions().importPrivateBackup(...args),
    deleteProject:async (...args)=>maintenanceActions().deleteProject(...args),
    exportSite:(...args)=>versionNavigation().exportSite(...args),
    rollbackToVersion:(...args)=>versionNavigation().rollbackToVersion(...args),
    undoVersion:(...args)=>versionNavigation().undoVersion(...args),
    redoVersion:(...args)=>versionNavigation().redoVersion(...args),
    runPlanFlow:(...args)=>planRunActions().runPlanFlow(...args),
    commitSite:(...args)=>commitActions(...args),
    stopActiveRun:(...args)=>stopActions(),
  }
  return actions
}
