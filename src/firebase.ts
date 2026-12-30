import { initializeApp } from 'firebase/app'
import {
  GithubAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type UserCredential,
  type User,
  type Auth,
} from 'firebase/auth'
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore'
import {OWNER_LOCAL_ONLY} from './localOnlyMode'
import firebaseConfig from '../firebase-applet-config.json'
import { resolveFirebaseTarget } from './firebaseTarget'
import { completeEmailSignup, requestOwnerVerification } from './emailVerificationFlow'

export const firebaseTarget=resolveFirebaseTarget(import.meta.env,firebaseConfig,typeof window==='undefined'?undefined:window.location.origin)
// The owner-local bundle does not create any Firebase app/Auth/Firestore instance.
const app = OWNER_LOCAL_ONLY?null:initializeApp(firebaseTarget.config)
export const db = app?(firebaseTarget.mode==='staging'?getFirestore(app):getFirestore(app,firebaseTarget.config.firestoreDatabaseId)):null as unknown as Firestore
// Local-only inert currentUser sentinel; never passed to a Firebase SDK method.
export const auth = app?getAuth(app):Object.freeze({currentUser:null}) as unknown as Auth
export const googleProvider = app?new GoogleAuthProvider():null as unknown as GoogleAuthProvider
googleProvider?.setCustomParameters({ prompt: 'select_account' })
export const githubProvider = app?new GithubAuthProvider():null as unknown as GithubAuthProvider
githubProvider?.addScope('read:user')
githubProvider?.addScope('user:email')
const requireAccountMode=()=>{if(OWNER_LOCAL_ONLY)throw Error('Cloud accounts are unavailable in this owner-local build.')}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string
  operationType: OperationType
  path: string | null
  authInfo: {
    userId?: string | null
    email?: string | null
    emailVerified?: boolean | null
    isAnonymous?: boolean | null
    tenantId?: string | null
    providerInfo?: {
      providerId?: string | null
      email?: string | null
    }[]
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, _path: string | null): never {
  const code = (error as { code?: string } | null)?.code || 'unknown'
  // Avoid logging account IDs, emails, raw project contents or provider identity in diagnostics.
  console.error('Firestore operation failed:', operationType, code)
  throw new Error('Private cloud operation failed ('+code+').')
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'))
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.')
    }
  }
}
// Staging deliberately starts deny-all; do not probe arbitrary documents or imply connectivity.
if(!OWNER_LOCAL_ONLY&&firebaseTarget.mode==='legacy')void testConnection()

export function formatAuthError(error: unknown): string {
  const code = (error as { code?: string } | null)?.code || ''
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in window closed before completing.'
    case 'auth/popup-blocked':
      return 'Browser blocked the sign-in popup. Allow popups for this site and try again.'
    case 'auth/operation-not-allowed':
      return 'This sign-in provider is not enabled yet in Firebase Console (Authentication → Sign-in method).'
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in provider. Sign in with that provider instead.'
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.'
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.'
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.'
    case 'auth/invalid-email':
      return 'Please enter a valid email address.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a moment and try again.'
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.'
    case 'auth/requires-recent-login':
      return 'For your security, please sign out and sign back in before completing this action.'
    case 'auth/user-mismatch':
      return 'Those credentials do not match the currently signed-in account.'
    case 'auth/provider-already-linked':
      return 'This sign-in provider is already linked to your account.'
    default:
      return error instanceof Error ? error.message.replace(/^Firebase:\s*/i, '') : 'Sign-in failed. Please try again.'
  }
}

export async function signInWithGoogle(): Promise<UserCredential> {
  requireAccountMode()
  return signInWithPopup(auth, googleProvider)
}

export async function signInWithGithub(): Promise<UserCredential> {
  requireAccountMode()
  return signInWithPopup(auth, githubProvider)
}

export async function signInWithEmail(email: string, password: string): Promise<UserCredential> {
  requireAccountMode()
  return signInWithEmailAndPassword(auth, email.trim(), password)
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string,
): Promise<UserCredential> {
  requireAccountMode()
  const cleanName = displayName?.trim()
  return completeEmailSignup<User,UserCredential>(
    ()=>createUserWithEmailAndPassword(auth,email.trim(),password),
    ()=>auth.currentUser?.uid,
    async user=>{if(cleanName)await updateProfile(user,{displayName:cleanName.slice(0,80)})},
    user=>sendEmailVerification(user),
  )
}

export async function resetPassword(email: string): Promise<void> {
  requireAccountMode()
  await sendPasswordResetEmail(auth, email.trim())
}

export async function sendVerificationEmail() {
  const user=auth.currentUser
  if(!user)throw new Error('You must be signed in to verify your email.')
  return requestOwnerVerification(user,()=>auth.currentUser?.uid,sendEmailVerification)
}

export async function reloadCurrentUser(): Promise<boolean> {
  const user=auth.currentUser
  if(!user)return false
  await user.reload()
  if(auth.currentUser?.uid!==user.uid||!user.emailVerified)return false
  // Refresh claims before asking the verified-account workspace to use protected writes.
  await user.getIdToken(true)
  return auth.currentUser?.uid===user.uid
}

export async function updateUserDisplayName(displayName: string): Promise<string> {
  if (!auth.currentUser) throw new Error('You must be signed in to update your profile.')
  const cleanName = displayName.trim().slice(0, 80)
  await updateProfile(auth.currentUser, { displayName: cleanName })
  return cleanName
}

export async function changeUserPassword(newPassword: string): Promise<void> {
  if (!auth.currentUser) throw new Error('You must be signed in to change your password.')
  await updatePassword(auth.currentUser, newPassword)
}

export async function deleteCurrentAccount(): Promise<void> {
  if (!auth.currentUser) throw new Error('You must be signed in to delete your account.')
  await deleteUser(auth.currentUser)
}

export async function signOutUser() {
  requireAccountMode()
  return signOut(auth)
}

