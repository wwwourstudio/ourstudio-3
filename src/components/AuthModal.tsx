import {createPortal} from 'react-dom'
import {firebaseTarget} from '../firebase'
import {WaveguideBackground} from '../WaveguideBackground'
import {AccountGlyph,accountActionClass} from './AccountGlyph'
import {PortalTransition} from './PortalTransition'
import {pickAuthProps,type AuthModalProps,type ResolvedAuthModalProps} from './authModal/types'
import {useAuthModalState} from './authModal/useAuthModalState'
import {createGuestAuthActions} from './authModal/createGuestAuthActions'
import {createManagedAccountActions} from './authModal/createManagedAccountActions'
import type {AuthViewContext} from './authModal/viewContext'
import {AuthSuccessView} from './authModal/AuthSuccessView'
import {ManagedAccountView} from './authModal/ManagedAccountView'
import {StagingSignInView} from './authModal/StagingSignInView'
import {GuestAuthView} from './authModal/GuestAuthView'

/** Canonical account portal. Provider calls, owner checks and UI panels remain separate typed workflows. */
export function AuthModal(props:AuthModalProps){
  const {homeAlignedClose=false,initialView='signin',projects=[]}=props
  const resolved:ResolvedAuthModalProps={...props,homeAlignedClose,initialView,projects}
  const state=useAuthModalState(resolved)
  if(!props.open)return null
  const flow={...resolved,...state}
  const guestActions=createGuestAuthActions(pickAuthProps(flow,'dialogSession','email','isBusy','name','onAuthenticated','onGuestSignIn','password','setBusyAction','setError','setInfo','setResetSent','setWavePulse','successLabel','triggerSuccess','view'))
  const managedActions=createManagedAccountActions(pickAuthProps(flow,'authUser','dialogSession','isBusy','name','newPassword','onClose','onProfileUpdated','onVerificationConfirmed','setBusyAction','setConfirmDelete','setError','setInfo','setName','setNewPassword','setWavePulse','triggerSuccess'))
  const context:AuthViewContext={...flow,...guestActions,...managedActions}
  const {accountPageSequence,accountPageTarget,accountScene,dialogRef,exiting,handleDialogKeyDown,isBusy,onClose,pageEntrance,pageLoading,setPageEntrance,setPageReveal,showManagedTabs,successLabel,waveMode,wavePulse,authUser}=context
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
        {successLabel ? <AuthSuccessView {...pickAuthProps(context,'successLabel')}/> : showManagedTabs && authUser ? <ManagedAccountView {...pickAuthProps(context,'accountVerified','busyAction','cloudStatus','confirmDelete','error','guestHandoffStatus','handleChangePassword','handleCheckVerification','handleDeleteAccount','handleResendVerification','handleSaveProfile','handleSignOut','homeAlignedClose','info','isBusy','isPasswordUser','name','newPassword','onClose','onCreateNew','onOpenDepMapAccount','onOpenProject','onVerificationConfirmed','pageLoading','passwordStrength','projects','setConfirmDelete','setName','setNewPassword','setShowPassword','showPassword','switchView','verificationRequest','view')} authUser={authUser}/> : firebaseTarget.mode==='staging' ? <StagingSignInView {...pickAuthProps(context,'error','handleGoogle','info','isBusy','projects')}/> : <GuestAuthView {...pickAuthProps(context,'authUser','busyAction','email','error','handleAuthSubmit','handleGithub','handleGoogle','info','isBusy','name','onClose','onOpenDepMapAccount','password','passwordStrength','projects','resetSent','setEmail','setName','setPassword','setShowPassword','showPassword','switchView','view')}/>}
      </div>
      {pageEntrance&&<PortalTransition key={pageEntrance.id} entrance={pageEntrance} target={accountPageTarget} ready={true} onDone={()=>{if(accountPageSequence.current===pageEntrance.id){setPageReveal(pageEntrance.id);setPageEntrance(null)}}}/>}
    </div>,
    document.body,
  )
}
