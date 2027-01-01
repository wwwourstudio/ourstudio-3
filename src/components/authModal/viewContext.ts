import type {User} from 'firebase/auth'
import type {AuthFlowContext} from './useAuthModalState'
import type {createGuestAuthActions} from './createGuestAuthActions'
import type {createManagedAccountActions} from './createManagedAccountActions'
export type AuthViewContext=AuthFlowContext & ReturnType<typeof createGuestAuthActions> & ReturnType<typeof createManagedAccountActions>
export type ManagedAuthViewContext=AuthViewContext & {authUser:User}
