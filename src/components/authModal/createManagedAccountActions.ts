import type {FormEvent} from 'react'
import {auth,sendVerificationEmail,reloadCurrentUser,updateUserDisplayName,changeUserPassword,signOutUser,deleteCurrentAccount,formatAuthError} from '../../firebase'
import type {AuthFlowContext} from './useAuthModalState'

type Props=Pick<AuthFlowContext,'authUser'|'dialogSession'|'isBusy'|'name'|'newPassword'|'onClose'|'onProfileUpdated'|'onVerificationConfirmed'|'setBusyAction'|'setConfirmDelete'|'setError'|'setInfo'|'setName'|'setNewPassword'|'setWavePulse'|'triggerSuccess'>

/** Existing exact SDK calls; dialog-session and owner checks are preserved. */
export function createManagedAccountActions({authUser,dialogSession,isBusy,name,newPassword,onClose,onProfileUpdated,onVerificationConfirmed,setBusyAction,setConfirmDelete,setError,setInfo,setName,setNewPassword,setWavePulse,triggerSuccess}:Props){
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

  return {handleResendVerification,handleCheckVerification,handleSaveProfile,handleChangePassword,handleSignOut,handleDeleteAccount}
}
