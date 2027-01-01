import {useMemo} from 'react'
import {assets} from './builderData'
import {useWorkspaceResponsiveVerification} from './useWorkspaceResponsiveVerification'
import {useWorkspaceChecklist} from './useWorkspaceChecklist'
import {workspaceNextAction} from './workspaceNextAction'
import {useWorkspaceAutomaticRepair} from './useWorkspaceAutomaticRepair'
import {useWorkspaceStaticDiagnostics} from './useWorkspaceRuntimeLogs'
import {useWorkspacePreviewDocument} from './useWorkspacePreviewDocument'

type Scope=Omit<Parameters<typeof useWorkspaceResponsiveVerification>[0]&Parameters<typeof useWorkspaceChecklist>[0]&Parameters<typeof workspaceNextAction>[0]&Parameters<typeof useWorkspaceAutomaticRepair>[0]&Parameters<typeof useWorkspaceStaticDiagnostics>[0]&Parameters<typeof useWorkspacePreviewDocument>[0],'imageUrls'|'layoutKey'|'responsiveEvidence'|'setResponsiveEvidence'|'setResponsiveRecheck'|'responsiveEvidenceRef'|'layoutVerified'|'repairExactResponsiveLayout'|'checklistGraph'|'neoBindings'|'checklist'|'openNextAction'|'previewSrcDoc'|'setLocalMotionPreview'>
/** Compose the existing ordinary responsive evidence, graph checklist, repair and preview hooks in their original order. */
export function useWorkspacePreviewVerification(scope:Scope){
  const {site,versions,current,hasDraft,workspaceView,routeLoading,activeRunMetaRef,localBuildLock,mediaTurnRef,editModeRef,hoverPreviewSite,siteRef,activeProjectIdRef,currentRef,authUser,verifiedAccountReady,cloudHydratedRef,guest,setNotice,commitSite,commitVerifiedLocalRepair,accountDepContext,activeProjectId,messages,activeRun,localBuildBusy,cloudStatus,automaticRepairBlocked,revealMapQuestion,setMobilePanel,input,localMessagesRef,openGuidedBrandKit,openMapOwnerInput,handleQuickFixFromLog,formatTime,setMessages,systemUser,goalPassOwnerReady,editMode,repairDraftRef,attemptedAutomaticRepairs,setAutomaticRepairBlocked,executeSiteNeoDag,setLogs,nextLogId,rawSite,revision,liveManualPreviewSite,selectedItemsRef,lastScrollYRef}=scope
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
  return {imageUrls,layoutKey,responsiveEvidence,setResponsiveEvidence,setResponsiveRecheck,responsiveEvidenceRef,layoutVerified,repairExactResponsiveLayout,checklistGraph,neoBindings,checklist,openNextAction,previewSrcDoc,setLocalMotionPreview}
}
