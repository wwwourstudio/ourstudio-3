import type {ReactNode,RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Set} from '../workspaceComparisonTypes'
import type {AccountViewId} from '../dependencyMap'
import type {ProjectRecord} from '../projectStorage'
import {isEmptyPlanningProject} from '../projectStorage'
import {signOutUser} from '../firebase'
import {StudioHome} from './StudioHome'
import type {StudioHomeProps} from './StudioHomeProps'
import {AuthModal} from './AuthModal'
import type {AuthModalProps} from './authModal/types'

type PendingAttachment={name:string;kind:'image'|'video';file:File}
type Props={projects:ProjectRecord[];activeProjectId:string;routeTargetRef:RefObject<HTMLDivElement|null>;routeScene:NonNullable<StudioHomeProps['routeScene']>;startFromHome:StudioHomeProps['onStart'];sourceHomeHandoff:RefObject<{owner:string;text:string;attachment?:File}|null>;authUser:User|null;routeParticleKey:number;openHomeProject:StudioHomeProps['onOpenProject'];renameHomeProject:StudioHomeProps['onRenameProject'];setPendingAttachment:Set<PendingAttachment|null>;finishHomePlanning:(openEditor:boolean)=>void;authModalOpen:boolean;privateAdminToken:()=>Promise<string>;openPrivateAdmin:()=>void;verifiedPlatformAdmin:boolean;openSiteTodo:(projectId?:string)=>void;openAuthModal:(view:AccountViewId)=>void;cloudStatus:NonNullable<StudioHomeProps['cloudStatus']>;setNotice:Set<string>;activeRun:unknown;localBuildBusy:boolean;pendingAttachment:PendingAttachment|null;switchProject:(projectId:string)=>unknown;importPrivateBackup:(file:File)=>Promise<void>;backupError:string;beginGuestSignIn:NonNullable<AuthModalProps['onGuestSignIn']>;guestHandoffStatus:ReactNode;authModalView:AccountViewId;setAuthModalOpen:Set<boolean>;setAuthTick:Set<number>;routeOverlay:ReactNode}
export function WorkspaceHomeRoute({projects,activeProjectId,routeTargetRef,routeScene,startFromHome,sourceHomeHandoff,authUser,routeParticleKey,openHomeProject,renameHomeProject,setPendingAttachment,finishHomePlanning,authModalOpen,privateAdminToken,openPrivateAdmin,verifiedPlatformAdmin,openSiteTodo,openAuthModal,cloudStatus,setNotice,activeRun,localBuildBusy,pendingAttachment,switchProject,importPrivateBackup,backupError,beginGuestSignIn,guestHandoffStatus,authModalView,setAuthModalOpen,setAuthTick,routeOverlay}:Props){
    const resume = projects.find(p => p.id === activeProjectId && !isEmptyPlanningProject(p))
      ?? projects.find(p => !isEmptyPlanningProject(p))
    return <><div ref={routeTargetRef} tabIndex={-1} inert={routeScene!=='settled'} data-studio-route-scene={routeScene} data-studio-route-view="home" className="min-h-dvh os-route-target"><StudioHome
      onStart={startFromHome}
      initialDraft={sourceHomeHandoff.current?.owner===authUser?.uid?sourceHomeHandoff.current??undefined:undefined}
      onInitialDraftConsumed={()=>{sourceHomeHandoff.current=null}}
      routeScene={routeScene}
      routeParticlePulse={routeParticleKey}
      projects={projects.filter(p => !isEmptyPlanningProject(p))}
      onOpenProject={openHomeProject}
      onRenameProject={renameHomeProject}
      onCreateNew={() => { setPendingAttachment(null); finishHomePlanning(false) }}
      authUser={authUser}
      accountDialogOpen={authModalOpen}
      getAdminToken={authUser?privateAdminToken:undefined}
      onOpenPrivateAdmin={openPrivateAdmin}
      showAdminMode={verifiedPlatformAdmin}
      onOpenDepMapAccount={()=>resume?openSiteTodo(resume.id):openAuthModal('my-sites')}
      onOpenAccount={view=>openAuthModal(view??(authUser?'profile':'signin'))}
      cloudStatus={cloudStatus}
      onSignOut={()=>void signOutUser().then(()=>setNotice('Signed out. Local drafts remain saved.'))}
      busy={Boolean(activeRun || localBuildBusy)}
      planningAttachment={pendingAttachment?.name}
      onRemovePlanningAttachment={()=>setPendingAttachment(null)}
      onResume={resume ? () => switchProject(resume.id) : undefined}
      onImport={authUser ? file=>void importPrivateBackup(file) : undefined}
      importError={backupError}
    />
    <AuthModal onGuestSignIn={beginGuestSignIn} guestHandoffStatus={guestHandoffStatus} open={authModalOpen} homeAlignedClose initialView={authModalView} authUser={authUser} cloudStatus={cloudStatus} projects={projects}
      onOpenProject={switchProject} onCreateNew={()=>finishHomePlanning(false)}
      onClose={()=>setAuthModalOpen(false)} onAuthenticated={provider=>{setAuthTick(t=>t+1);setNotice(`Signed in with ${provider}. Syncing projects…`)}}
      onProfileUpdated={message=>{setAuthTick(t=>t+1);setNotice(message)}}/>
    </div>{routeOverlay}</>
}
