import type {RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site} from '../builderData'
import type {ProjectRecord} from '../projectStorage'
import type {Set} from '../workspaceComparisonTypes'
import type {useSystemEditorScope} from '../useSystemEditorScope'
import {auth,signOutUser} from '../firebase'
import {BuilderHeader,type BuilderHeaderProps} from './BuilderHeader'
import {systemEditorIdentity} from '../useSystemEditorScope'
import {SYSTEM_PROJECT_ID} from '../protectedSystemProject'
import {OWNER_LOCAL_ONLY} from '../localOnlyMode'
import type {RouteEntrance} from './PortalTransition'
import type {AccountViewId} from '../dependencyMap'
const scopeNoop=()=>{}

type Props=Pick<BuilderHeaderProps,'projectsRef'|'accountRef'|'authUser'|'projectsOpen'|'setProjectsOpen'|'renamingActiveProject'|'setRenamingActiveProject'|'editingProjectName'|'setEditingProjectName'|'accountOpen'|'setAccountOpen'|'cloudStatus'>&{
 privateAdminActive:boolean;activeProject:ProjectRecord;activeProjectId:string;verifiedPlatformAdmin:boolean;projects:ProjectRecord[];verifiedAccountReady:boolean;cloudHydratedRef:RefObject<boolean>;current:number;renameActiveProject:BuilderHeaderProps['onRenameActiveProject'];systemScope:ReturnType<typeof useSystemEditorScope>;openPrivateAdmin:()=>void;adminRouteAttempt:RefObject<number>;setPrivateAdminOwner:Set<string|null>;switchProject:(id:string,navigate?:boolean)=>unknown;setMapInitialTodo:Set<boolean>;setIsolatedDepNodeId:Set<string|null>;setMapFocusKey:Set<number>;setMobilePanel:Set<'chat'|'preview'>;setDrawerOpen:Set<boolean>;setDrawerView:Set<'logs'|'map'>;navigateWorkspace:(id?:string,replace?:boolean)=>unknown;showRouteLoader:(options:Omit<RouteEntrance,'id'>)=>void;deleteProject:BuilderHeaderProps['onDeleteProject'];finishHomePlanning:(openEditor:boolean)=>void;setHistoryOpen:Set<boolean>;downloadPrivateBackup:()=>void;importPrivateBackup:(file:File)=>Promise<void>;publishProgress:'idle'|'publishing'|'confirmed';publishCompletion:number;openCurrentReleaseReview:()=>void;setNotice:Set<string>;setPublishProgress:Set<'idle'|'publishing'|'confirmed'>;setPublishCompletion:Set<number>;setPublishTarget:Set<{site:Site;versionIndex:number}|null>;siteRef:RefObject<Site>;currentRef:RefObject<number>;setPublishConnectionsOpen:Set<boolean>;setPublishModalOpen:Set<boolean>;privateAdminToken:()=>Promise<string>;closePrivateAdmin:(homeOnly?:boolean)=>void;openAuthModal:(view:AccountViewId)=>void;openSiteTodo:(projectId?:string)=>void;setTourOpen:Set<boolean>
}
export function WorkspaceBuilderHeader({projectsRef,accountRef,privateAdminActive,activeProject,activeProjectId,verifiedPlatformAdmin,authUser,projects,verifiedAccountReady,cloudHydratedRef,current,projectsOpen,setProjectsOpen,renamingActiveProject,setRenamingActiveProject,editingProjectName,setEditingProjectName,renameActiveProject,systemScope,openPrivateAdmin,adminRouteAttempt,setPrivateAdminOwner,switchProject,setMapInitialTodo,setIsolatedDepNodeId,setMapFocusKey,setMobilePanel,setDrawerOpen,setDrawerView,navigateWorkspace,showRouteLoader,deleteProject,finishHomePlanning,setHistoryOpen,downloadPrivateBackup,importPrivateBackup,accountOpen,setAccountOpen,cloudStatus,publishProgress,publishCompletion,openCurrentReleaseReview,setNotice,setPublishProgress,setPublishCompletion,setPublishTarget,siteRef,currentRef,setPublishConnectionsOpen,setPublishModalOpen,privateAdminToken,closePrivateAdmin,openAuthModal,openSiteTodo,setTourOpen}:Props){
  return <BuilderHeader
      projectsRef={projectsRef}
      accountRef={accountRef}
      activeProject={privateAdminActive?systemEditorIdentity:activeProject}
      activeProjectId={privateAdminActive?SYSTEM_PROJECT_ID:activeProjectId}
      projects={privateAdminActive||verifiedPlatformAdmin&&authUser&&auth.currentUser?.uid===authUser.uid?[systemEditorIdentity,...(verifiedAccountReady&&cloudHydratedRef.current?projects.filter(p=>p.id!==SYSTEM_PROJECT_ID):[])]:projects}
      currentVersionIndex={privateAdminActive?0:current}
      projectsOpen={projectsOpen}
      setProjectsOpen={setProjectsOpen}
      renamingActiveProject={!privateAdminActive&&renamingActiveProject}
      setRenamingActiveProject={privateAdminActive?scopeNoop:setRenamingActiveProject}
      editingProjectName={privateAdminActive?'':editingProjectName}
      setEditingProjectName={privateAdminActive?scopeNoop:setEditingProjectName}
      onRenameActiveProject={privateAdminActive?scopeNoop:renameActiveProject}
      onSwitchProject={id=>{if(id===SYSTEM_PROJECT_ID){setProjectsOpen(false);if(privateAdminActive)systemScope.navigate('preview');else if(verifiedPlatformAdmin)openPrivateAdmin();return}if(privateAdminActive){if(!authUser||auth.currentUser?.uid!==authUser.uid||!verifiedAccountReady||!cloudHydratedRef.current||!projects.some(p=>p.id===id))return;adminRouteAttempt.current++;setPrivateAdminOwner(null);switchProject(id,false);setMapInitialTodo(false);setIsolatedDepNodeId('site-root');setMapFocusKey(k=>k+1);setMobilePanel('preview');setDrawerOpen(false);setDrawerView('map');navigateWorkspace(id,true);setProjectsOpen(false);showRouteLoader({portal:false,waitForPreview:true});return}switchProject(id)}}
      onDeleteProject={privateAdminActive?scopeNoop:deleteProject}
      onCreateProject={privateAdminActive?scopeNoop:()=>finishHomePlanning(false)}
      onHome={privateAdminActive?()=>systemScope.navigate('preview'):()=>navigateWorkspace()}
      onOpenHistory={()=>setHistoryOpen(true)}
      onExportPrivateBackup={privateAdminActive?scopeNoop:downloadPrivateBackup}
      onImportPrivateBackup={!privateAdminActive&&authUser ? file=>void importPrivateBackup(file) : undefined}
      authUser={authUser}
      accountOpen={accountOpen}
      setAccountOpen={setAccountOpen}
      cloudStatus={privateAdminActive?'synced':cloudStatus}
      publishProgress={privateAdminActive?'idle':publishProgress}
      publishCompletion={privateAdminActive?0:publishCompletion}
      onOpenPublish={privateAdminActive?systemScope.openPublish:openCurrentReleaseReview}
      onOpenSiteConnections={privateAdminActive?undefined:()=>{if(OWNER_LOCAL_ONLY){setNotice('Cloud connections are disabled in this owner-local build.');return}setPublishProgress('idle');setPublishCompletion(0);setPublishTarget({site:siteRef.current,versionIndex:currentRef.current});setPublishConnectionsOpen(true);setPublishModalOpen(true)}}
      getAdminToken={authUser?privateAdminToken:undefined}
      onOpenPrivateAdmin={privateAdminActive?undefined:openPrivateAdmin}
      onOpenAdmin={privateAdminActive?()=>closePrivateAdmin():undefined}
      protectedProject={privateAdminActive}
      showAdminMode={verifiedPlatformAdmin}
      onOpenAccount={privateAdminActive?view=>{if(view==='my-sites')setProjectsOpen(true)}:view=>openAuthModal(view)}
      onOpenDepMapAccount={privateAdminActive?()=>systemScope.navigate('todo'):()=>openSiteTodo()}
      onReplayTour={privateAdminActive?undefined:()=>setTourOpen(true)}
      onSignIn={privateAdminActive?scopeNoop:()=>openAuthModal('signin')}
      onSignOut={() => {
        if(privateAdminActive)closePrivateAdmin(true);void signOutUser().then(() => setNotice('Signed out. Local drafts remain saved.'))
      }}
    />
}
