import type {FormEvent} from 'react'
import {signInWithGoogle,signInWithGithub,signInWithEmail,signUpWithEmail,resetPassword,formatAuthError} from '../../firebase'
import type {AuthFlowContext} from './useAuthModalState'

type Props=Pick<AuthFlowContext,'dialogSession'|'email'|'isBusy'|'name'|'onAuthenticated'|'onGuestSignIn'|'password'|'setBusyAction'|'setError'|'setInfo'|'setResetSent'|'setWavePulse'|'successLabel'|'triggerSuccess'|'view'>

/** Existing exact SDK calls; dialog-session and owner checks are preserved. */
export function createGuestAuthActions({dialogSession,email,isBusy,name,onAuthenticated,onGuestSignIn,password,setBusyAction,setError,setInfo,setResetSent,setWavePulse,successLabel,triggerSuccess,view}:Props){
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

  return {handleGoogle,handleGithub,handleAuthSubmit}
}
