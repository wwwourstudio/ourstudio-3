import type {RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {GuestHandoff} from '../guestDraftRecovery'
import type {Set} from '../workspaceComparisonTypes'
import type {AccountViewId} from '../dependencyMap'
import {signOutUser} from '../firebase'
import {StudioLoader,LocalInventoryUnavailable} from './StudioLoader'
import {AuthModal} from './AuthModal'

type GateProps={guestInventoryUnavailable:boolean;authUser:User|null;verifiedAccountReady:boolean;authModalOpen:boolean;openAuthModal:(view:AccountViewId)=>void;setAuthModalOpen:Set<boolean>;setVerifiedAccountReady:Set<boolean>;setAuthTick:Set<number>;cloudHydratedRef:RefObject<boolean>;privateAdminOwner:string|null;cloudStatus:'idle'|'syncing'|'synced'|'error'}
export function renderWorkspaceEntryGate({guestInventoryUnavailable,authUser,verifiedAccountReady,authModalOpen,openAuthModal,setAuthModalOpen,setVerifiedAccountReady,setAuthTick,cloudHydratedRef,privateAdminOwner,cloudStatus}:GateProps){
  if(guestInventoryUnavailable)return <LocalInventoryUnavailable/>
  if(authUser&&!verifiedAccountReady)return <main className="grid min-h-dvh place-items-center bg-shell px-4 text-sm text-ink"><div className="max-w-sm space-y-3 text-center"><h1 className="text-xl font-semibold">Verify your email</h1><p className="text-muted">Your account is signed in. Verify your email before using your private cloud workspace. Guest drafts remain on this device.</p><button type="button" onClick={()=>openAuthModal('verify')} className="rounded-lg bg-white px-4 py-2 font-medium text-black">Verify email</button><button type="button" onClick={()=>void signOutUser()} className="block w-full rounded-lg px-3 py-2 text-muted hover:text-white">Sign out to use local drafts</button></div><AuthModal open={authModalOpen} initialView="verify" authUser={authUser} cloudStatus="idle" onClose={()=>setAuthModalOpen(false)} onVerificationConfirmed={()=>{setVerifiedAccountReady(true);setAuthModalOpen(false);setAuthTick(t=>t+1)}} onProfileUpdated={()=>setAuthTick(t=>t+1)}/></main>
  if (authUser && !cloudHydratedRef.current && privateAdminOwner!==authUser.uid) {
    if (cloudStatus !== 'error') return <StudioLoader />
    return <main className="grid min-h-dvh place-items-center bg-shell text-sm text-ink">
      <div role="alert" className="space-y-3 text-center">
        <p>Your private cloud workspace could not be loaded.</p>
        <button type="button" onClick={()=>void signOutUser()} className="rounded-lg border px-3 py-2">Sign out to use local drafts</button>
      </div>
    </main>
  }
  return null
}

type GuestStatusProps={authUser:User|null;guestHandoffError:string|null;guestHandoff:GuestHandoff|null;recoveryMessage:string;recoveryBusy:boolean;recoverDeviceDraft:()=>Promise<void>}
export function renderGuestHandoffStatus({authUser,guestHandoffError,guestHandoff,recoveryMessage,recoveryBusy,recoverDeviceDraft}:GuestStatusProps){
  return authUser&&(guestHandoffError||guestHandoff&&recoveryMessage)?<div role="status" className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-muted"><span className="flex-1">{guestHandoffError||recoveryMessage}</span>{guestHandoff&&!guestHandoffError&&<button type="button" disabled={recoveryBusy} onClick={()=>void recoverDeviceDraft()} className="rounded-md bg-white/10 px-3 py-2">Retry save</button>}</div>:null
}
