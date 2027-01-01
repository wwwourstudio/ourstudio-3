import type {User} from 'firebase/auth'
import type {ReactNode} from 'react'
import type {AccountViewId} from '../../dependencyMap'
import type {ProjectRecord} from '../../projectStorage'
export type AuthModalProps = {
  open: boolean
  homeAlignedClose?:boolean
  initialView?: AccountViewId
  authUser: User | null
  cloudStatus: 'idle' | 'syncing' | 'synced' | 'error'
  onClose: () => void
  onAuthenticated?: (providerLabel: string) => void
  onGuestSignIn?:()=>((user:User)=>void)|undefined
  guestHandoffStatus?:ReactNode
  onProfileUpdated?: (message: string) => void
  onVerificationConfirmed?:()=>void
  onOpenDepMapAccount?: () => void
  projects?: ProjectRecord[]
  onOpenProject?: (id:string)=>void
  onCreateNew?:()=>void
}


export type ResolvedAuthModalProps=AuthModalProps & {homeAlignedClose:boolean;initialView:AccountViewId;projects:ProjectRecord[]}

/** A view receives only its declared data and actions. Sensitive form state is not passed to unrelated account panels. */
export function pickAuthProps<T,K extends keyof T>(context:T,...keys:K[]):Pick<T,K>{
  return Object.fromEntries(keys.map(key=>[key,context[key]])) as Pick<T,K>
}
