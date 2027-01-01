import {useEffect,useState,type ComponentType} from 'react'
import {onAuthStateChanged,type User} from 'firebase/auth'
import {auth} from './firebase'
import {OWNER_LOCAL_ONLY} from './localOnlyMode'
import {clearOtherVerificationRequest} from './emailVerificationFlow'
import {readGuestHandoff,type GuestHandoff} from './guestDraftRecovery'
import {StudioLoader} from './components/StudioLoader'

export type WorkspaceIdentityProps={authUser:User|null;guestHandoff:GuestHandoff|null;onGuestHandoff:(handoff:GuestHandoff|null)=>void;guestHandoffError:string|null;onGuestHandoffError:(error:{owner:string;message:string})=>void}
/** The exact authenticated UID is the lifetime boundary of the workspace. */
export function WorkspaceIdentityBoundary({Workspace}:{Workspace:ComponentType<WorkspaceIdentityProps>}){
  const [identity, setIdentity] = useState<User | null | undefined>(OWNER_LOCAL_ONLY?null:undefined)
  const [authError, setAuthError] = useState(false)
  const [guestHandoff,setGuestHandoff]=useState<GuestHandoff|null>(null)
  const [guestHandoffError,setGuestHandoffError]=useState<{owner:string;message:string}|null>(null)
  useEffect(() => OWNER_LOCAL_ONLY?undefined:onAuthStateChanged(auth, user => { clearOtherVerificationRequest(user?.uid); setAuthError(false); setIdentity(user) }, () => setAuthError(true)), [])
  if (authError) return <main className="grid min-h-dvh place-items-center bg-shell text-sm text-ink" role="alert">Account identity could not be confirmed. Reload to retry.</main>
  if (identity === undefined) return <StudioLoader />
  return <Workspace key={identity ? 'owner:'+identity.uid : 'guest'} authUser={identity} guestHandoff={identity?(guestHandoff?.owner===identity.uid?guestHandoff:readGuestHandoff(window.sessionStorage,identity.uid)):null} onGuestHandoff={h=>{setGuestHandoff(h);setGuestHandoffError(null)}} guestHandoffError={identity&&guestHandoffError?.owner===identity.uid?guestHandoffError.message:null} onGuestHandoffError={setGuestHandoffError} />
}
