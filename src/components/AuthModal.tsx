import {AccountRecoveryPanel} from './AccountRecoveryPanel'
import {DojoCapabilityDisclosure} from './DojoCapabilityDisclosure'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import type { User } from 'firebase/auth'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  LogOut,
  MailCheck,
  RefreshCw,
  Shield,
  Trash2,
  UserRound,
} from 'lucide-react'
import type { AccountViewId } from '../dependencyMap'
import {
  auth,
  firebaseTarget,
  changeUserPassword,
  deleteCurrentAccount,
  formatAuthError,
  reloadCurrentUser,
  resetPassword,
  sendVerificationEmail,
  signInWithEmail,
  signInWithGithub,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
  updateUserDisplayName,
} from '../firebase'
import { WaveguideBackground, type WaveMode } from '../WaveguideBackground'
import { BrandLogo } from './BrandLogo'
import { AccountGlyph,accountActionClass } from './AccountGlyph'
import { PortalTransition,type RouteEntrance } from './PortalTransition'
import { readVerificationRequest,subscribeVerificationRequest } from '../emailVerificationFlow'
import { MySitesPage } from './MySitesPage'
import { isEmptyPlanningProject, type ProjectRecord } from '../projectStorage'
import { createDialogSession } from './dialogSession'

type AuthModalProps = {
  open: boolean
  homeAlignedClose?:boolean
  initialView?: AccountViewId
  authUser: User | null
  cloudStatus: 'idle' | 'syncing' | 'synced' | 'error'
  onClose: () => void
  onAuthenticated?: (providerLabel: string) => void
  onGuestSignIn?:()=>((user:User)=>void)|undefined
  guestHandoffStatus?:React.ReactNode
  onProfileUpdated?: (message: string) => void
  onVerificationConfirmed?:()=>void
  onOpenDepMapAccount?: () => void
  projects?: ProjectRecord[]
  onOpenProject?: (id:string)=>void
  onCreateNew?:()=>void
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#FBBC05"
        d="M3.5 7.4l3.2 2.4C7.6 7.5 9.6 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 8.3 2.4 5.1 4.4 3.5 7.4z"
      />
      <path
        fill="#34A853"
        d="M12 21.6c2.5 0 4.6-.8 6.2-2.3l-2.9-2.4c-.8.6-1.9 1-3.3 1-2.5 0-4.6-1.7-5.4-4l-3.2 2.5C5 19.6 8.2 21.6 12 21.6z"
      />
      <path
        fill="#4285F4"
        d="M21.2 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.4-1.2 2.5-2.1 3.1l2.9 2.4c1.7-1.6 3-4 3-7.8z"
      />
    </svg>
  )
}

function GithubIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2C6.48 2 2 6.58 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.38-3.37-1.38-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.36-2.22-.26-4.55-1.14-4.55-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0 1 12 6.84c.85 0 1.7.12 2.5.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.59.69.49A10.27 10.27 0 0 0 22 12.25C22 6.58 17.52 2 12 2z" />
    </svg>
  )
}

function getProviderName(user: User | null): string {
  const providerId = user?.providerData[0]?.providerId
  if (providerId === 'github.com') return 'GitHub'
  if (providerId === 'password') return 'Email'
  if (providerId === 'google.com') return 'Google'
  return 'Account'
}

function dialogTabStops(dialog: HTMLElement): HTMLElement[] {
  return Array.from(dialog.querySelectorAll<HTMLElement>(
    'button, input, textarea, select, a[href], [tabindex], [contenteditable="true"]',
  )).filter(el =>
    el.tabIndex >= 0 && !el.matches(':disabled') &&
    !el.closest('[hidden], [inert], [aria-hidden="true"]') &&
    el.getClientRects().length > 0 && window.getComputedStyle(el).visibility === 'visible',
  )
}

function focusDialog(dialog: HTMLElement) {
  const focusable = dialogTabStops(dialog)
  const preferred = focusable.find(el => el.id === 'auth-email' || el.id === 'acct-display-name')
  const target = preferred ?? focusable[0] ?? dialog
  target.focus()
}

function computePasswordStrength(password: string): { score: number; label: string } {
  if (!password) return { score: 0, label: '' }
  let score = 0
  if (password.length >= 6) score += 1
  if (password.length >= 10) score += 1
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1
  const label = score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong'
  return { score, label }
}

export function AuthModal({
  open,
  homeAlignedClose=false,
  initialView = 'signin',
  authUser,
  cloudStatus,
  onClose,
  onAuthenticated,
  onGuestSignIn,guestHandoffStatus,
  onProfileUpdated,
  onVerificationConfirmed,
  onOpenDepMapAccount,
  projects = [], onOpenProject, onCreateNew,
}: AuthModalProps) {
  const [view, setView] = useState<AccountViewId>(initialView)
  const accountVerified=Boolean(authUser?.emailVerified)&&!onVerificationConfirmed
  const verificationRequest=useSyncExternalStore(subscribeVerificationRequest,()=>readVerificationRequest(authUser?.uid),()=> 'idle' as const)
  const accountPageSequence=useRef(0)
  const accountPageTarget=useRef<HTMLDivElement>(null)
  const [pageEntrance,setPageEntrance]=useState<RouteEntrance|null>(null)
  const [pageReveal,setPageReveal]=useState<number|null>(null)
  const accountScene=pageEntrance?'loading':pageReveal!==null?'entering':'settled'
  const pageLoading=accountScene!=='settled'
  // Only full managed account views use the page scene. Ordinary login,
  // reset and verification controls / account tabs retain their own flow.
  const managedPage = initialView==='profile'||initialView==='my-sites'
  useLayoutEffect(()=>{
    setPageReveal(null)
    if(!open||!authUser||!managedPage){++accountPageSequence.current;setPageEntrance(null);return}
    setPageEntrance({id:++accountPageSequence.current,portal:false})
  },[open,initialView,authUser?.uid])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [resetSent, setResetSent] = useState(false)
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [wavePulse, setWavePulse] = useState(0)
  const [successLabel, setSuccessLabel] = useState<string | null>(null)
  const [exiting, setExiting] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  // Managed page controls follow the same committed entrance as the studio.
  // Keep the panel and close control inert/disabled until its group motion ends.
  useLayoutEffect(()=>{
    const dialog=dialogRef.current,id=pageReveal
    if(accountScene!=='entering'||id===null||!dialog)return
    let stopped=false,frame=0,frame2=0
    const finish=()=>{if(!stopped&&accountPageSequence.current===id)setPageReveal(null)}
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}
    const inspect=()=>{
      const moving=dialog.getAnimations?.({subtree:true}).filter(animation=>{
        if(typeof CSSTransition==='undefined'||!(animation instanceof CSSTransition))return false
        const element=(animation.effect as KeyframeEffect|null)?.target
        return element instanceof Element&&element.matches('[data-studio-route-group]')&&['opacity','translate'].includes(animation.transitionProperty)
      })??[]
      if(moving.length)void Promise.allSettled(moving.map(a=>a.finished)).then(finish)
      else finish()
    }
    frame=requestAnimationFrame(()=>{frame2=requestAnimationFrame(inspect)})
    const deadline=window.setTimeout(finish,1200)
    return()=>{stopped=true;cancelAnimationFrame(frame);cancelAnimationFrame(frame2);window.clearTimeout(deadline)}
  },[accountScene,pageReveal])
  const [dialogSession] = useState(() =>
    createDialogSession(window.setTimeout.bind(window), window.clearTimeout.bind(window)),
  )
  const lastManagedOwner=useRef<string|null>(authUser?.uid??null)
  useLayoutEffect(()=>{
    const prior=lastManagedOwner.current,next=authUser?.uid??null
    lastManagedOwner.current=next
    if(!open||!prior||prior===next)return
    // Invalidate only a previously authenticated owner's callbacks; guest sign-in keeps its existing success flow.
    dialogSession.begin();setBusyAction(null);setSuccessLabel(null);setExiting(false);setConfirmDelete(false);setNewPassword('');setShowPassword(false)
  },[open,authUser?.uid,dialogSession])
  const latestCallbacks = useRef({ onClose, onAuthenticated, onProfileUpdated })
  latestCallbacks.current = { onClose, onAuthenticated, onProfileUpdated }

  const isPasswordUser = useMemo(
    () => Boolean(authUser?.providerData.some(p => p.providerId === 'password')),
    [authUser],
  )
  const passwordStrength = useMemo(
    () => computePasswordStrength(view === 'security' ? newPassword : password),
    [view, newPassword, password],
  )

  useEffect(() => {
    if (!open) {
      setError('')
      setInfo('')
      setBusyAction(null)
      setSuccessLabel(null)
      setExiting(false)
      setConfirmDelete(false)
      setShowPassword(false)
      setNewPassword('')
      setPassword('')
      setResetSent(false)
      return
    }
    const resolvedView: AccountViewId =
      initialView === 'profile' || initialView === 'security' || initialView === 'verify' || initialView === 'my-sites'
        ? authUser
          ? initialView
          : 'signin'
        : initialView
    setView(resolvedView)
    setName(authUser?.displayName || '')
    setEmail(authUser?.email || '')
    setError('')
    setInfo('')
    setConfirmDelete(false)
    setNewPassword('')
    setShowPassword(false)
    setResetSent(false)
    setWavePulse(p => p + 1)
  }, [open, initialView, authUser])

  useLayoutEffect(() => {
    if (!open || !dialogRef.current) return
    const dialog = dialogRef.current
    const underlay = document.getElementById('root')
    const wasInert = underlay?.inert ?? false
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialogSession.begin()

    // The dialog is portaled outside the app, so the entire editor can be inert.
    if (underlay) underlay.inert = true
    const onFocusIn = (event: FocusEvent) => {
      if (event.target instanceof Node && !dialog.contains(event.target)) focusDialog(dialog)
    }
    document.addEventListener('focusin', onFocusIn, true)
    focusDialog(dialog)

    return () => {
      dialogSession.end()
      document.removeEventListener('focusin', onFocusIn, true)
      if (underlay) underlay.inert = wasInert
      const fallback = document.querySelector<HTMLElement>('button[aria-label="Account menu"], button[aria-label="Sign in"]')
      const target = opener?.isConnected && !opener.closest('[inert], [hidden]') && opener.getClientRects().length > 0
        ? opener : fallback
      if (target?.isConnected && !target.closest('[inert]')) target.focus({ preventScroll: true })
    }
  }, [open, dialogSession])

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!open || !dialog) return
    const active = document.activeElement
    if (!active || !dialog.contains(active) || (active !== dialog && !dialogTabStops(dialog).includes(active as HTMLElement))) {
      focusDialog(dialog)
    }
  }, [open, view, busyAction, successLabel, confirmDelete, pageLoading])

  function handleDialogKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    // Portal events normally bubble through React's parent tree; don't let editor shortcuts fire.
    event.stopPropagation()
    if (event.key === 'Escape') {
      event.preventDefault()
      if (!busyAction && !successLabel) latestCallbacks.current.onClose()
      return
    }
    if (event.key !== 'Tab') return
    const dialog = dialogRef.current
    if (!dialog) return
    event.preventDefault()
    const stops = dialogTabStops(dialog)
    if (stops.length === 0) {
      dialog.focus({ preventScroll: true })
      return
    }
    const index = stops.indexOf(document.activeElement as HTMLElement)
    const next = index < 0 ? (event.shiftKey ? stops.length - 1 : 0)
      : (index + (event.shiftKey ? -1 : 1) + stops.length) % stops.length
    stops[next].focus()
  }

  if (!open) return null

  const isBusy = Boolean(busyAction)
  const waveMode: WaveMode = successLabel ? 'success' : isBusy ? 'active' : 'ambient'

  const switchView = (next: AccountViewId) => {
    if(isBusy)return
    if(!authUser||!['profile','my-sites','verify','security'].includes(next))setError('')
    setInfo('')
    setConfirmDelete(false)
    setShowPassword(false)
    setNewPassword('')
    setName(authUser?.displayName||'')
    setResetSent(false)
    setView(next)
    setWavePulse(p => p + 1)
  }

  const triggerSuccess = (providerLabel: string, greeting: string, nextView?: AccountViewId) => {
    setError('')
    setInfo('')
    setBusyAction(null)
    setWavePulse(p => p + 1)
    if (nextView === 'verify') {
      setView('verify')
      // A separate owner-scoped SDK receipt drives the actual send status.
      return
    }
    setSuccessLabel(greeting)
    const token = dialogSession.token()
    dialogSession.later(token, () => setExiting(true), 900)
    dialogSession.later(token, () => {
      latestCallbacks.current.onAuthenticated?.(providerLabel)
      latestCallbacks.current.onClose()
    }, 1260)
  }

  const handleGoogle = async () => {
    if (isBusy || successLabel) return
    const sessionToken = dialogSession.token()
    setError('')
    setInfo('')
    setWavePulse(p => p + 1)
    setBusyAction('google')
    try {
      const handoff=onGuestSignIn?.()
      const cred = await signInWithGoogle()
      handoff?.(cred.user)
      if (!dialogSession.isCurrent(sessionToken)) return
      const who = cred.user.displayName?.split(' ')[0] || cred.user.email || 'back'
      triggerSuccess('Google', `Welcome, ${who}`)
    } catch (err) {
      if (!dialogSession.isCurrent(sessionToken)) return
      setBusyAction(null)
      setError(formatAuthError(err))
    }
  }

  const handleGithub = async () => {
    if (isBusy || successLabel) return
    const sessionToken = dialogSession.token()
    setError('')
    setInfo('')
    setWavePulse(p => p + 1)
    setBusyAction('github')
    try {
      const cred = await signInWithGithub()
      if (!dialogSession.isCurrent(sessionToken)) return
      const who = cred.user.displayName?.split(' ')[0] || cred.user.email || 'back'
      triggerSuccess('GitHub', `Welcome, ${who}`)
    } catch (err) {
      if (!dialogSession.isCurrent(sessionToken)) return
      setBusyAction(null)
      setError(formatAuthError(err))
    }
  }

  const handleAuthSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isBusy || successLabel) return
    const sessionToken = dialogSession.token()
    setError('')
    setInfo('')
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Enter your email address.')
      return
    }

    if (view === 'reset') {
      setWavePulse(p => p + 1)
      setBusyAction('reset')
      try {
        await resetPassword(trimmedEmail)
        if (!dialogSession.isCurrent(sessionToken)) return
        setResetSent(true)
        setInfo('Password reset link sent. Check your inbox (and spam folder).')
      } catch (err) {
        if (!dialogSession.isCurrent(sessionToken)) return
        setError(formatAuthError(err))
      } finally {
        if (dialogSession.isCurrent(sessionToken)) setBusyAction(null)
      }
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setWavePulse(p => p + 1)
    setBusyAction('email')
    try {
      if (view === 'signup') {
        const cred = await signUpWithEmail(trimmedEmail, password, name)
        if (!dialogSession.isCurrent(sessionToken)) return
        const who = name.trim().split(' ')[0] || cred.user.email || 'builder'
        if (!cred.user.emailVerified) {
          onAuthenticated?.('Email')
          triggerSuccess('Email', `Welcome, ${who}`, 'verify')
        } else {
          triggerSuccess('Email', `Welcome, ${who}`)
        }
      } else {
        const cred = await signInWithEmail(trimmedEmail, password)
        if (!dialogSession.isCurrent(sessionToken)) return
        const who = cred.user.displayName?.split(' ')[0] || cred.user.email || 'back'
        triggerSuccess('Email', `Welcome, ${who}`)
      }
    } catch (err) {
      if (!dialogSession.isCurrent(sessionToken)) return
      setBusyAction(null)
      setError(formatAuthError(err))
    }
  }

  const ensureManagedOwner=()=>{
    if(!authUser||auth.currentUser?.uid!==authUser.uid){setError('Your account changed. Reopen the account before continuing.');return false}
    return true
  }

  const handleResendVerification = async () => {
    if (isBusy||!ensureManagedOwner()) return
    const sessionToken = dialogSession.token()
    setError('')
    setInfo('')
    setWavePulse(p => p + 1)
    setBusyAction('verify-send')
    try {
      const result=await sendVerificationEmail()
      if (!dialogSession.isCurrent(sessionToken)) return
      if(result==='idle')setInfo('No verification request was sent. Confirm your account and try again.')
    } catch (err) {
      if (!dialogSession.isCurrent(sessionToken)) return
      setError(formatAuthError(err))
    } finally {
      if (dialogSession.isCurrent(sessionToken)) setBusyAction(null)
    }
  }

  const handleCheckVerification = async () => {
    if (isBusy||!ensureManagedOwner()) return
    const sessionToken = dialogSession.token()
    setError('')
    setInfo('')
    setWavePulse(p => p + 1)
    setBusyAction('verify-check')
    try {
      const verified = await reloadCurrentUser()
      if (!dialogSession.isCurrent(sessionToken)) return
      if (verified) {
        if(onVerificationConfirmed){onVerificationConfirmed();return}
        triggerSuccess('Email', 'Email verified')
        onProfileUpdated?.('Email verified. Checking your private cloud workspace…')
      } else {
        setInfo('Not verified yet. Click the link in your email and try checking again.')
      }
    } catch (err) {
      if (!dialogSession.isCurrent(sessionToken)) return
      setError(formatAuthError(err))
    } finally {
      if (dialogSession.isCurrent(sessionToken)) setBusyAction(null)
    }
  }

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault()
    if (isBusy || !ensureManagedOwner()) return
    const sessionToken = dialogSession.token()
    setError('')
    setInfo('')
    setWavePulse(p => p + 1)
    setBusyAction('save-profile')
    try {
      const saved = await updateUserDisplayName(name)
      if (!dialogSession.isCurrent(sessionToken)) return
      setName(saved)
      setInfo('Profile updated.')
      onProfileUpdated?.('Account display name updated.')
    } catch (err) {
      if (!dialogSession.isCurrent(sessionToken)) return
      setError(formatAuthError(err))
    } finally {
      if (dialogSession.isCurrent(sessionToken)) setBusyAction(null)
    }
  }

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault()
    if (isBusy || !ensureManagedOwner()) return
    const sessionToken = dialogSession.token()
    setError('')
    setInfo('')
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.')
      return
    }
    setWavePulse(p => p + 1)
    setBusyAction('change-password')
    try {
      await changeUserPassword(newPassword)
      if (!dialogSession.isCurrent(sessionToken)) return
      setNewPassword('')
      setInfo('Password updated successfully.')
      onProfileUpdated?.('Account password updated.')
    } catch (err) {
      if (!dialogSession.isCurrent(sessionToken)) return
      setError(formatAuthError(err))
    } finally {
      if (dialogSession.isCurrent(sessionToken)) setBusyAction(null)
    }
  }

  const handleSignOut = async () => {
    if (isBusy||!ensureManagedOwner()) return
    const sessionToken = dialogSession.token()
    setBusyAction('signout')
    setWavePulse(p => p + 1)
    try {
      await signOutUser()
      if (!dialogSession.isCurrent(sessionToken)) return
      onProfileUpdated?.('Signed out. Local drafts remain saved.')
      onClose()
    } catch (err) {
      if (!dialogSession.isCurrent(sessionToken)) return
      setError(formatAuthError(err))
    } finally {
      if (dialogSession.isCurrent(sessionToken)) setBusyAction(null)
    }
  }

  const handleDeleteAccount = async () => {
    if (isBusy || !ensureManagedOwner()) return
    const sessionToken = dialogSession.token()
    setError('')
    setInfo('')
    setWavePulse(p => p + 1)
    setBusyAction('delete')
    try {
      await deleteCurrentAccount()
      if (!dialogSession.isCurrent(sessionToken)) return
      onProfileUpdated?.('Sign-in credential deleted. Cloud projects and published releases were not deleted.')
      onClose()
    } catch (err) {
      if (!dialogSession.isCurrent(sessionToken)) return
      setConfirmDelete(false)
      setError(formatAuthError(err))
    } finally {
      if (dialogSession.isCurrent(sessionToken)) setBusyAction(null)
    }
  }

  const isManagedView = view === 'profile' || view === 'security' || view === 'verify' || view === 'my-sites'
  const showManagedTabs = Boolean(authUser) && isManagedView

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="OurStudio account"
      aria-busy={isBusy||pageLoading}
      data-studio-route-scene={accountScene}
      tabIndex={-1}
      onKeyDown={handleDialogKeyDown}
      style={{ alignItems: 'safe center' }}
      className={`fixed inset-0 z-[100] flex items-center justify-center ${showManagedTabs?'overflow-hidden p-2 sm:p-4':'overflow-y-auto p-4'} bg-[#101012] transition-opacity duration-350 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Full-viewport dark grey waving particle canvas */}
      <WaveguideBackground pulseKey={wavePulse} mode={waveMode} active={!showManagedTabs&&accountScene!=='loading'} interactive={!showManagedTabs&&accountScene==='settled'} background="#101012" />

      {/* Subtle radial vignette keeping the center card crisp */}
      <div
        aria-hidden="true"
        data-studio-route-group="account-vignette" className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_center,rgba(20,20,20,0.18)_0%,rgba(10,10,12,0.74)_100%)]"
      />

      {!successLabel && !showManagedTabs && (
        <button
          type="button"
          onClick={onClose}
          disabled={isBusy||pageLoading}
          aria-label="Close account dialog"
          data-studio-route-group="account-close"
          className={`${accountActionClass} fixed top-4 right-4 z-20 ${homeAlignedClose?'sm:top-6 sm:right-6':''}`}
        >
          <AccountGlyph close enter={homeAlignedClose}/>
        </button>
      )}

      <div ref={accountPageTarget} inert={pageLoading} data-studio-route-group="account-panel" data-managed-account-shell={showManagedTabs?'true':undefined}
        className={`relative z-10 w-full ${showManagedTabs?'flex h-[min(720px,calc(100dvh-1rem))] max-w-[760px] min-h-0 flex-col p-3 sm:h-[min(720px,calc(100dvh-2rem))] sm:p-5 lg:p-7':'max-w-[420px] p-6 sm:p-7'} overflow-hidden rounded-2xl border border-white/[0.1] ${firebaseTarget.mode==='staging'?'bg-[#101012]':'bg-[#1a1a1c]/88'} shadow-[0_32px_90px_rgba(0,0,0,0.78)] backdrop-blur-2xl transition-all duration-350 ${
          exiting ? 'scale-105 opacity-0' : successLabel ? 'scale-[1.02]' : showManagedTabs ? '' : 'os-fade-up'
        }`}
      >
        {successLabel ? (
          <div role="status" className="flex flex-col items-center py-9 text-center">
            <BrandLogo size="lg" showWordmark={false} className="mb-5 opacity-95" />
            <div className="relative mb-5 grid size-16 place-items-center">
              <svg aria-hidden="true" viewBox="0 0 64 64" className="size-16">
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="rgba(255,255,255,0.06)"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="1.5"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeDasharray="112 64"
                  className="os-stop-arc-spin"
                  style={{ animationDuration: '1.1s' }}
                />
                <path
                  d="M21.5 32.5 28.5 39.5 43 25"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="os-auth-check-path"
                />
              </svg>
            </div>
            <h2 className="text-[20px] font-semibold tracking-tight text-white">{successLabel}</h2>
            <p className="mt-1.5 text-[12px] text-muted">Entering your studio workspace…</p>
          </div>
        ) : showManagedTabs && authUser ? (
          <div className="os-fade-in flex min-h-0 flex-1 flex-col">
            <div className="shrink-0" data-account-header>
            {/* Signed-in account header — strictly account icon, zero photo */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-white">
                  <AccountGlyph size={20}/>
                </span>
                <div className="min-w-0">
                  <div className="[overflow-wrap:anywhere] text-[15px] font-semibold leading-snug text-white sm:text-lg">
                    {authUser.displayName || 'Account'}
                  </div>
                  <div className="[overflow-wrap:anywhere] text-xs leading-snug text-muted sm:text-sm">
                    {authUser.email || getProviderName(authUser)}
                  </div>
                </div>
              </div>
              <button type="button" onClick={onClose} disabled={isBusy||pageLoading} aria-label="Close account dialog" className={`${accountActionClass} shrink-0`}><AccountGlyph close enter={homeAlignedClose}/></button>
            </div>

            {/* Clean status row */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] sm:mt-3">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.05] px-2 py-1 text-muted">
                <span
                  className={`size-1.5 rounded-full ${
                    accountVerified ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {accountVerified ? 'Email verified' : 'Verification pending'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.05] px-2 py-1 text-muted">
                <span
                  className={`size-1.5 rounded-full ${
                    cloudStatus === 'synced'
                      ? 'bg-emerald-400'
                      : cloudStatus === 'syncing'
                        ? 'bg-white'
                        : cloudStatus === 'error'
                          ? 'bg-red-400'
                          : 'bg-white/40'
                  }`}
                />
                {cloudStatus === 'synced'
                  ? 'Cloud synced'
                  : cloudStatus === 'syncing'
                    ? 'Syncing…'
                    : cloudStatus === 'error'
                      ? 'Sync error'
                      : 'Signed in'}
              </span>
            </div>

            {/* Account sub-page tabs */}
            {!onVerificationConfirmed&&<div role="tablist" aria-label="Account pages" className="mt-3 grid grid-cols-4 rounded-xl bg-black/35 p-1 text-xs sm:text-sm"
              onKeyDown={event=>{
                if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return
                event.preventDefault();event.stopPropagation()
                const tabs=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
                const at=tabs.indexOf(document.activeElement as HTMLButtonElement)
                if(at<0||!tabs.length)return
                const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(at+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length
                tabs[next]?.focus();tabs[next]?.click()
              }}>
              {(
                [
                  { id: 'profile', label: 'Profile', icon: UserRound },
                  { id: 'my-sites', label: 'My sites', icon: UserRound },
                  { id: 'verify', label: 'Verify', icon: MailCheck },
                  { id: 'security', label: 'Security', icon: Shield },
                ] as const
              ).map(tab => {
                const TabIcon = tab.icon
                const active = view === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`account-tab-${tab.id}`}
                    aria-controls="account-tab-panel"
                    tabIndex={active?0:-1}
                    aria-selected={active}
                    onClick={() => switchView(tab.id)}
                    className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg font-medium transition-colors ${
                      active ? 'bg-white text-black' : 'text-muted hover:text-white'
                    }`}
                  >
                    <TabIcon className="hidden size-3.5 sm:block" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>}
            </div>

            <div key={view} id="account-tab-panel" role={!onVerificationConfirmed?'tabpanel':undefined}
              aria-labelledby={!onVerificationConfirmed?`account-tab-${view}`:undefined} aria-busy={pageLoading} className="os-fade-in mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin]" data-account-scroll-panel>
              {view==='my-sites'&&<>{guestHandoffStatus}<MySitesPage user={authUser} projects={projects} onOpenProject={id=>{onClose();onOpenProject?.(id)}} onCreateNew={()=>{onClose();onCreateNew?.()}}/></>}
              {view === 'profile' && (
                <section className="space-y-4">
                  <h2 className="text-xl font-semibold tracking-tight text-white">Profile</h2>
                  <dl className="divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] px-4">
                    <div className="py-3"><dt className="text-xs text-muted">Display name</dt><dd className="mt-1 [overflow-wrap:anywhere] text-sm text-white">{authUser.displayName||'No display name'}</dd></div>
                    <div className="py-3"><dt className="text-xs text-muted">Email address</dt><dd className="mt-1 [overflow-wrap:anywhere] text-sm text-white">{authUser.email||'No email linked'}</dd></div>
                  </dl>
                  <details className="group rounded-xl border border-white/[0.08] px-4" onToggle={e=>{if(!e.currentTarget.open&&!isBusy)setName(authUser.displayName||'')}}>
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-white [&::-webkit-details-marker]:hidden">Edit display name <ChevronDown className="size-4 shrink-0 text-muted group-open:rotate-180"/></summary>
                    <form onSubmit={e=>void handleSaveProfile(e)} className="space-y-3 border-t border-white/[0.08] pb-4 pt-3">
                      <label htmlFor="acct-display-name" className="block text-xs text-muted">Display name</label>
                      <input id="acct-display-name" name="display-name" autoComplete="name" type="text" disabled={isBusy} value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" className="h-11 w-full rounded-lg border border-white/[0.12] bg-black/30 px-3 text-sm text-white disabled:opacity-50"/>
                      <button type="submit" disabled={isBusy} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-black disabled:opacity-50 sm:w-auto">{busyAction==='save-profile'&&<span className="size-4 animate-spin rounded-full border-2 border-black/25 border-t-black"/>}Save profile</button>
                    </form>
                  </details>
                  <AccountRecoveryPanel key={authUser.uid} user={authUser}/>
                </section>
              )}

              {view === 'verify' && (
                <div className="space-y-4"><h2 className="text-xl font-semibold tracking-tight text-white">Email verification</h2>
                  <div className="rounded-xl border border-white/[0.08] p-4 text-sm leading-relaxed text-muted [overflow-wrap:anywhere]">
                    {accountVerified ? (
                      <div className="flex items-start gap-2.5 text-emerald-200">
                        <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                        <span>
                          Your email <strong className="text-white">{authUser.email}</strong> is verified. Cloud save and publishing require their own connection checks.
                        </span>
                      </div>
                    ) : (
                      <span>
                        {authUser.emailVerified?'Your email is verified, but the refreshed session is not yet confirmed. Refresh status to continue.':<>Verify <strong className="text-white">{authUser.email}</strong> to use eligible account features. Connection checks still apply.</>}
                      </span>
                    )}
                  </div>
                  {!accountVerified&&verificationRequest!=='idle'&&<p role={verificationRequest==='failed'?'alert':'status'} className="rounded-lg bg-white/[0.04] p-3 text-xs text-muted">{verificationRequest==='pending'?'Requesting a verification email…':verificationRequest==='sent'?'Verification email requested successfully. Check your inbox, then refresh status.':'Verification email could not be requested. Try resending.'}</p>}
                  {!accountVerified && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        disabled={isBusy||verificationRequest==='pending'||Boolean(authUser.emailVerified)}
                        onClick={() => void handleResendVerification()}
                        className="flex h-10 items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.06] px-3 text-[12.5px] font-semibold text-white transition-colors hover:bg-white/[0.12] disabled:opacity-50"
                      >
                        {busyAction === 'verify-send' && (
                          <span className="size-3.5 animate-spin rounded-full border-2 border-white/25 border-t-white" />
                        )}
                        <span>{verificationRequest==='idle'?'Send verification email':'Resend email'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleCheckVerification()}
                        className="flex h-10 items-center justify-center gap-2 rounded-xl bg-white px-3 text-[12.5px] font-semibold text-black transition-colors hover:bg-white/90 disabled:opacity-50"
                      >
                        {busyAction === 'verify-check' ? (
                          <span className="size-3.5 animate-spin rounded-full border-2 border-black/25 border-t-black" />
                        ) : (
                          <RefreshCw className="size-3.5" />
                        )}
                        <span>Refresh status</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {view === 'security' && (
                <div className="space-y-4"><h2 className="text-xl font-semibold tracking-tight text-white">Security</h2>
                  <div className="rounded-xl bg-white/[0.04] p-3.5">
                    <div className="text-[11px] font-semibold tracking-wider text-muted/75 uppercase">
                      Linked sign-in methods
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {authUser.providerData.map(p => (
                        <span
                          key={p.providerId}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-white"
                        >
                          {p.providerId === 'github.com'
                            ? 'GitHub'
                            : p.providerId === 'password'
                              ? 'Email & Password'
                              : 'Google'}
                        </span>
                      ))}
                    </div>
                  </div>

                  {isPasswordUser && (
                    <details className="group rounded-xl border border-white/[0.08] px-4" onToggle={e=>{if(!e.currentTarget.open&&!isBusy){setNewPassword('');setShowPassword(false)}}}>
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-white [&::-webkit-details-marker]:hidden">Change password <ChevronDown className="size-4 shrink-0 text-muted group-open:rotate-180"/></summary>
                    <form onSubmit={e => void handleChangePassword(e)} className="space-y-3 border-t border-white/[0.08] pb-4 pt-3">
                      <label htmlFor="acct-new-password" className="block text-[11px] font-medium text-muted">
                        Change password
                      </label>
                      <div className="relative">
                        <input
                          id="acct-new-password" name="new-password" autoComplete="new-password"
                          type={showPassword ? 'text' : 'password'}
                          minLength={6}
                          disabled={isBusy}
                          value={newPassword}
                          onChange={e => setNewPassword(e.target.value)}
                          placeholder="New password (6+ chars)"
                          className="h-10 w-full rounded-xl border border-white/[0.1] bg-black/35 pr-10 pl-3 text-[13px] text-white placeholder:text-muted/45 disabled:opacity-50"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(s => !s)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted hover:text-white"
                        >
                          {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                      </div>
                      {newPassword && (
                        <div className="flex items-center gap-2">
                          <div className="grid flex-1 grid-cols-4 gap-1">
                            {[1, 2, 3, 4].map(level => (
                              <span
                                key={level}
                                className={`h-1 rounded-full transition-colors ${
                                  level <= passwordStrength.score ? 'bg-white' : 'bg-white/12'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-[10px] text-muted">{passwordStrength.label}</span>
                        </div>
                      )}
                      <button
                        type="submit"
                        disabled={isBusy || newPassword.length < 6}
                        className="flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-white/[0.12] text-[12px] font-semibold text-white transition-colors hover:bg-white/[0.2] disabled:opacity-45"
                      >
                        {busyAction === 'change-password' && (
                          <span className="size-3.5 animate-spin rounded-full border-2 border-white/25 border-t-white" />
                        )}
                        <span>Update password</span>
                      </button>
                    </form></details>
                  )}

                  <div className="rounded-xl border border-red-200/15 p-4"><h3 className="mb-1 text-sm font-medium text-white">Account access</h3><p className="mb-3 text-xs leading-relaxed text-muted">Deleting your sign-in credential does not delete cloud projects, private history, or published releases. You may lose access to them. Export your work first. No project or release is automatically deleted.</p><div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleSignOut()}
                      className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] text-[12px] font-medium text-white transition-colors hover:bg-white/[0.1] disabled:opacity-50"
                    >
                      <LogOut className="size-3.5" />
                      <span>Sign out</span>
                    </button>
                    {!confirmDelete ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDelete(true)}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-red-500/[0.08] px-3 text-[12px] font-medium text-red-200 transition-colors hover:bg-red-500/20 disabled:opacity-50"
                      >
                        <Trash2 className="size-3.5" />
                        <span>Delete sign-in</span>
                      </button>
                    ) : (<>
                      <button type="button" disabled={isBusy} onClick={()=>setConfirmDelete(false)} className="min-h-10 rounded-lg border border-white/10 px-3 text-sm">Cancel</button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDeleteAccount()}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-red-500 px-3 text-[12px] font-semibold text-white transition-colors hover:bg-red-400 disabled:opacity-50"
                      >
                        <span>Confirm sign-in deletion</span>
                      </button></>
                    )}
                  </div></div>
                </div>
              )}
            {onOpenDepMapAccount&&<details className="mt-4 rounded-xl border border-white/[0.08] px-4 py-2"><summary className="cursor-pointer text-sm text-muted ">Account diagnostics</summary><button type="button" onClick={()=>{onClose();onOpenDepMapAccount()}} className="mt-2 min-h-10 text-xs text-white">View Account &amp; Auth in Dependency Map →</button></details>}
            </div>

            {error && (
              <div role="alert" className="mt-3 shrink-0 max-h-[min(100px,25dvh)] overflow-y-auto rounded-xl border border-red-400/25 bg-red-500/[0.08] px-3 py-2 text-[11.5px] leading-relaxed text-red-200">
                {error}
              </div>
            )}
            {info && (
              <div role="status" className="mt-3 shrink-0 max-h-[min(100px,25dvh)] overflow-y-auto rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-[11.5px] leading-relaxed text-white/90">
                {info}
              </div>
            )}

          </div>
        ) : firebaseTarget.mode === 'staging' ? (
          <div className="flex flex-col items-center text-center">
            <BrandLogo size="lg" />
            <h2 className="mt-5 text-lg font-semibold text-white">Sign in to OurStudio</h2>
            {projects.some(project => !isEmptyPlanningProject(project)) && (
              <p className="mt-2 text-xs text-muted">Your drafts stay on this device. You can copy a draft to your account after sign-in.</p>
            )}
            <button type="button" onClick={() => void handleGoogle()} disabled={isBusy}
              className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm font-medium text-white hover:bg-white/10 disabled:opacity-60">
              <GoogleIcon />{isBusy ? 'Signing in…' : 'Continue with Google'}
            </button>
            {error && <p role="alert" className="mt-3 text-xs text-red-200">{error}</p>}
            {info && <p role="status" className="mt-3 text-xs text-muted">{info}</p>}
          </div>
        ) : (
          <div key={view} className="os-fade-in">
            {/* Shared BrandLogo matching the header */}
            <div className="flex flex-col items-center text-center">
              <BrandLogo size="lg" />
              <h2 className="mt-5 text-[19px] font-semibold tracking-tight text-white">
                {view === 'signup'
                  ? 'Create your studio account'
                  : view === 'reset'
                    ? 'Reset your password'
                    : 'Sign in to your workspace'}
              </h2>
              {!authUser&&projects.some(project=>!isEmptyPlanningProject(project))&&<p className="mt-2 text-[11px] leading-relaxed text-muted">Your current guest editor draft is saved to your verified account when you sign in with Google. The original stays on this device. Other drafts stay on this device.</p>}
              <p className="mt-1 text-[12px] leading-relaxed text-muted">
                {view === 'reset'
                  ? 'We will email you a link to reset your password.'
                  : 'Back up your sites, versions, and published links.'}
              </p>
            </div>

            {view !== 'reset' && (
              <>
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleGoogle()}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.06] px-3 text-[12.5px] font-semibold text-white transition-all hover:border-white/25 hover:bg-white/[0.12] active:scale-[0.985] disabled:opacity-50"
                  >
                    {busyAction === 'google' ? (
                      <span className="size-4 animate-spin rounded-full border-2 border-white/25 border-t-white" />
                    ) : (
                      <GoogleIcon />
                    )}
                    <span>Google</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleGithub()}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.06] px-3 text-[12.5px] font-semibold text-white transition-all hover:border-white/25 hover:bg-white/[0.12] active:scale-[0.985] disabled:opacity-50"
                  >
                    {busyAction === 'github' ? (
                      <span className="size-4 animate-spin rounded-full border-2 border-white/25 border-t-white" />
                    ) : (
                      <GithubIcon />
                    )}
                    <span>GitHub</span>
                  </button>
                </div>

                <div className="my-4 flex items-center gap-3">
                  <span className="h-px flex-1 bg-white/[0.08]" />
                  <span className="text-[10.5px] font-medium tracking-wider text-muted/65 uppercase">
                    or with email
                  </span>
                  <span className="h-px flex-1 bg-white/[0.08]" />
                </div>
              </>
            )}

            <form onSubmit={e => void handleAuthSubmit(e)} className={`${view === 'reset' ? 'mt-5' : ''} space-y-3`}>
              {view === 'signup' && (
                <div>
                  <label htmlFor="auth-name" className="mb-1 block text-[11px] font-medium text-muted">
                    Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    disabled={isBusy}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="h-10 w-full rounded-xl border border-white/[0.1] bg-black/35 px-3 text-[13px] text-white placeholder:text-muted/45 disabled:opacity-50"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1 block text-[11px] font-medium text-muted">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  name="email" autoComplete={view==='signin'?'username':'email'}
                  required
                  disabled={isBusy}
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@studio.com"
                  className="h-10 w-full rounded-xl border border-white/[0.1] bg-black/35 px-3 text-[13px] text-white placeholder:text-muted/45 disabled:opacity-50"
                />
              </div>

              {view !== 'reset' && (
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="auth-password" className="text-[11px] font-medium text-muted">
                      Password
                    </label>
                    {view === 'signin' && (
                      <button
                        type="button"
                        onClick={() => switchView('reset')}
                        className="text-[10.5px] font-medium text-muted/75 transition-colors hover:text-white"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={view === 'signup' ? 'new-password' : 'current-password'}
                      required
                      minLength={6}
                      disabled={isBusy}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-10 w-full rounded-xl border border-white/[0.1] bg-black/35 pr-10 pl-3 text-[13px] text-white placeholder:text-muted/45 disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(s => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted transition-colors hover:text-white"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>

                  {view === 'signup' && password && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="grid flex-1 grid-cols-4 gap-1">
                        {[1, 2, 3, 4].map(level => (
                          <span
                            key={level}
                            className={`h-1 rounded-full transition-colors ${
                              level <= passwordStrength.score ? 'bg-white' : 'bg-white/12'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] font-medium text-muted">{passwordStrength.label}</span>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-400/25 bg-red-500/[0.08] px-3 py-2 text-[11.5px] leading-relaxed text-red-200"
                >
                  {error}
                </div>
              )}

              {info && (
                <div
                  role="status"
                  className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-[11.5px] leading-relaxed text-white/90"
                >
                  {info}
                </div>
              )}

              <button
                type="submit"
                disabled={isBusy}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-[13px] font-semibold text-black transition-all hover:bg-white/90 active:scale-[0.985] disabled:opacity-50"
              >
                {(busyAction === 'email' || busyAction === 'reset') && (
                  <span className="size-4 animate-spin rounded-full border-2 border-black/25 border-t-black" />
                )}
                <span>
                  {view === 'signup'
                    ? 'Create account'
                    : view === 'reset'
                      ? resetSent
                        ? 'Resend reset link'
                        : 'Send reset link'
                      : 'Sign in'}
                </span>
              </button>
            </form>

            <div className="mt-4 flex flex-col items-center gap-2 text-center text-[11.5px] text-muted">
              {view === 'signin' ? (
                <span>
                  New to OurStudio?{' '}
                  <button
                    type="button"
                    onClick={() => switchView('signup')}
                    className="font-semibold text-white transition-opacity hover:opacity-85"
                  >
                    Create account
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => switchView('signin')}
                  className="inline-flex items-center gap-1 font-semibold text-white transition-opacity hover:opacity-85"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>Back to sign in</span>
                </button>
              )}

              {onOpenDepMapAccount && (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onOpenDepMapAccount()
                  }}
                  className="text-[10.5px] text-muted/65 transition-colors hover:text-white"
                >
                  Inspect auth leaves in Dependency Map
                </button>
              )}
            </div>
          </div>
        )}
        {showManagedTabs&&!successLabel&&<div className="shrink-0 mt-2"><DojoCapabilityDisclosure key={authUser?.uid+':'+view} allowSpecialist/></div>}
      </div>
      {pageEntrance&&<PortalTransition key={pageEntrance.id} entrance={pageEntrance} target={accountPageTarget} ready={true} onDone={()=>{if(accountPageSequence.current===pageEntrance.id){setPageReveal(pageEntrance.id);setPageEntrance(null)}}}/>}
    </div>,
    document.body,
  )
}
