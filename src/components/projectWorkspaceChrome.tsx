import type {ComponentProps} from 'react'
import type {User} from 'firebase/auth'
import {WorkspaceSystemDrawers} from './WorkspaceSystemDrawers'
import {WorkspaceHistoryDrawer} from './WorkspaceHistoryDrawer'
import {capabilityReleaseBlockers} from '../capabilityInstallFlow'
import {isSystemGraphLocation} from '../workspaceRoute'
import {WorkspaceBuilderHeader} from './WorkspaceBuilderHeader'
import {WorkspaceSitePublishReview} from './WorkspaceSitePublishReview'
import {WorkspaceSiteAccountDialog} from './WorkspaceSiteAccountDialog'
import {WorkspaceSelectionActionsMenu} from './WorkspaceSelectionActionsMenu'
import {WorkspaceOrdinaryNotifications} from './WorkspaceOrdinaryNotifications'

export type WorkspaceChromeScope=ComponentProps<typeof WorkspaceBuilderHeader>&ComponentProps<typeof WorkspaceSitePublishReview>&ComponentProps<typeof WorkspaceSiteAccountDialog>&ComponentProps<typeof WorkspaceSelectionActionsMenu>&ComponentProps<typeof WorkspaceOrdinaryNotifications>&{systemUser:User|null;systemPresentation:ComponentProps<typeof WorkspaceSystemDrawers>['presentation'];historyOpen:boolean}

function selectProps<T,K extends keyof T>(scope:T,...keys:K[]):Pick<T,K>{
 return Object.fromEntries(keys.map(key=>[key,scope[key]])) as Pick<T,K>
}
export function projectWorkspaceChrome(scope:WorkspaceChromeScope){
 const {privateAdminActive,systemUser,systemScope,systemPresentation,historyOpen,setHistoryOpen,versions,current,rollbackToVersion,setNotice,setPublishConnectionsOpen,setPublishTarget,setPublishModalOpen}=scope
 const header=<WorkspaceBuilderHeader {...selectProps(scope,'projectsRef','accountRef','privateAdminActive','activeProject','activeProjectId','verifiedPlatformAdmin','authUser','projects','verifiedAccountReady','cloudHydratedRef','current','projectsOpen','setProjectsOpen','renamingActiveProject','setRenamingActiveProject','editingProjectName','setEditingProjectName','renameActiveProject','systemScope','openPrivateAdmin','adminRouteAttempt','setPrivateAdminOwner','switchProject','setMapInitialTodo','setIsolatedDepNodeId','setMapFocusKey','setMobilePanel','setDrawerOpen','setDrawerView','navigateWorkspace','showRouteLoader','deleteProject','finishHomePlanning','setHistoryOpen','downloadPrivateBackup','importPrivateBackup','accountOpen','setAccountOpen','cloudStatus','publishProgress','publishCompletion','openCurrentReleaseReview','setNotice','setPublishProgress','setPublishCompletion','setPublishTarget','siteRef','currentRef','setPublishConnectionsOpen','setPublishModalOpen','privateAdminToken','closePrivateAdmin','openAuthModal','openSiteTodo','setTourOpen')}/>
 const drawers=<>{systemUser&&systemScope.ready?<WorkspaceSystemDrawers user={systemUser} systemScope={systemScope} presentation={systemPresentation} publishEnabled={privateAdminActive} historyOpen={historyOpen} onCloseHistory={()=>setHistoryOpen(false)}/>:!isSystemGraphLocation(window.location)&&<WorkspaceHistoryDrawer mode="site" historyOpen={historyOpen} versions={versions} current={current} onClose={()=>setHistoryOpen(false)} onRollback={rollbackToVersion} onPublish={(version,index)=>{
      if(version.site.buildPhase==='awaiting-clarification'||isSystemGraphLocation(window.location))return
      const blockers=capabilityReleaseBlockers(version.capabilityBindings,version.site);if(blockers.length){setNotice(blockers[0]);return}
      setPublishConnectionsOpen(false);setPublishTarget({site:version.site,versionIndex:index});setPublishModalOpen(true)
    }}/>}
 {!privateAdminActive&&<>
  <WorkspaceSitePublishReview {...selectProps(scope,'publishModalOpen','privateAdminActive','publishConnectionsOpen','projectsRef','activeProject','versions','publishTarget','current','domainDraftAt','updateDomainDraft','site','responsiveEvidence','authUser','exporting','setPublishModalOpen','setPublishConnectionsOpen','setAuthModalOpen','activeProjectIdRef','activeProjectId','currentRef','siteRef','setNotice','setMobilePanel','setDrawerOpen','setDrawerView','setResponsiveEvidence','setResponsiveRecheck','openDepMapForNode','responsiveEvidenceRef','prefillOwnerRepair','handleQuickFixFromLog','formatTime','exportSite','setPublishProgress','setPublishCompletion','setVersions','addLog')}/>
  <WorkspaceSiteAccountDialog {...selectProps(scope,'beginGuestSignIn','guestHandoffStatus','authModalOpen','authModalView','authUser','cloudStatus','projects','switchProject','finishHomePlanning','setAuthModalOpen','setAuthTick','setNotice','setMapInitialTodo','setIsolatedDepNodeId','setMapFocusKey','setDrawerView','setMobilePanel')}/>
  <WorkspaceSelectionActionsMenu {...selectProps(scope,'contextMenu','selected','site','activePage','parentLabel','hasSelectedOverrides','moveMeta','hoverPreviewSite','selectionGraph','activeRun','localBuildBusy','setContextMenu','setToolsOpen','setInspectorFocus','setMobilePanel','currentRef','current','activeProjectIdRef','activeProjectId','siteRef','setNotice','openDepMapForNode','startGraphPair','setDraftElementVisibility','duplicateJourneyCard','duplicatePricingPlan','duplicateTestimonial','duplicateFaqItem','moveSelectedElement','selectParentElement','resetElementOverrides','resetElementGeometry','deleteContextElement')}/>
  <WorkspaceOrdinaryNotifications {...selectProps(scope,'notice','noticeUndoIndex','rollbackToVersion','setNoticeUndoIndex','setNotice','tourOpen','setTourOpen')}/>
 </>}</>
 return {header,drawers}
}
