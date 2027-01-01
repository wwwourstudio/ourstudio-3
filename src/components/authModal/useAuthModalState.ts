import {useEffect,useLayoutEffect,useMemo,useRef,useState,useSyncExternalStore,type KeyboardEvent as ReactKeyboardEvent} from 'react'
import type {AccountViewId} from '../../dependencyMap'
import type {WaveMode} from '../../WaveguideBackground'
import type {RouteEntrance} from '../PortalTransition'
import {readVerificationRequest,subscribeVerificationRequest} from '../../emailVerificationFlow'
import {createDialogSession} from '../dialogSession'
import {computePasswordStrength,dialogTabStops,focusDialog} from './authPresentation'
import type {ResolvedAuthModalProps} from './types'

/** The owner-keyed dialog lifecycle and session invalidation remain together. */
export function useAuthModalState({open,initialView,authUser,onClose,onAuthenticated,onProfileUpdated,onVerificationConfirmed}:ResolvedAuthModalProps){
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

  const isManagedView = view === 'profile' || view === 'security' || view === 'verify' || view === 'my-sites'
  const showManagedTabs = Boolean(authUser) && isManagedView

  return {view,setView,accountVerified,verificationRequest,accountPageSequence,accountPageTarget,pageEntrance,setPageEntrance,pageReveal,setPageReveal,accountScene,pageLoading,managedPage,name,setName,email,setEmail,password,setPassword,showPassword,setShowPassword,newPassword,setNewPassword,confirmDelete,setConfirmDelete,resetSent,setResetSent,busyAction,setBusyAction,error,setError,info,setInfo,wavePulse,setWavePulse,successLabel,setSuccessLabel,exiting,setExiting,dialogRef,dialogSession,latestCallbacks,isPasswordUser,passwordStrength,handleDialogKeyDown,isBusy,waveMode,switchView,triggerSuccess,isManagedView,showManagedTabs}
}

export type AuthFlowContext=ResolvedAuthModalProps & ReturnType<typeof useAuthModalState>
