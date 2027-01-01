import type {ReactNode} from 'react'
import type {User} from 'firebase/auth'
import type {ProjectRecord} from '../projectStorage'
import type {Set} from '../workspaceComparisonTypes'
import {AuthModal} from './AuthModal'
import type {AuthModalProps} from './authModal/types'
import type {AccountViewId} from '../dependencyMap'

type Props={beginGuestSignIn:NonNullable<AuthModalProps['onGuestSignIn']>;guestHandoffStatus:ReactNode;authModalOpen:boolean;authModalView:AccountViewId;authUser:User|null;cloudStatus:AuthModalProps['cloudStatus'];projects:ProjectRecord[];switchProject:(id:string)=>unknown;finishHomePlanning:(openEditor:boolean)=>void;setAuthModalOpen:Set<boolean>;setAuthTick:Set<number>;setNotice:Set<string>;setMapInitialTodo:Set<boolean>;setIsolatedDepNodeId:Set<string|null>;setMapFocusKey:Set<number>;setDrawerView:Set<'logs'|'map'>;setMobilePanel:Set<'chat'|'preview'>}
export function WorkspaceSiteAccountDialog({beginGuestSignIn,guestHandoffStatus,authModalOpen,authModalView,authUser,cloudStatus,projects,switchProject,finishHomePlanning,setAuthModalOpen,setAuthTick,setNotice,setMapInitialTodo,setIsolatedDepNodeId,setMapFocusKey,setDrawerView,setMobilePanel}:Props){
  return <AuthModal
      onGuestSignIn={beginGuestSignIn} guestHandoffStatus={guestHandoffStatus}
      open={authModalOpen}
      initialView={authModalView}
      authUser={authUser}
      cloudStatus={cloudStatus}
      projects={projects}
      onOpenProject={switchProject}
      onCreateNew={()=>finishHomePlanning(false)}
      onClose={() => setAuthModalOpen(false)}
      onAuthenticated={provider => {
        setAuthTick(t => t + 1)
        setNotice(`Signed in with ${provider}. Syncing projects…`)
      }}
      onProfileUpdated={message => {
        setAuthTick(t => t + 1)
        setNotice(message)
      }}
      onOpenDepMapAccount={() => {
        setMapInitialTodo(false)
        setIsolatedDepNodeId('group-account')
        setMapFocusKey(k => k + 1)
        setDrawerView('map')
        setMobilePanel('preview')
      }}
    />
}
