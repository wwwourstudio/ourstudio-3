import type {AccountDepContext,DepNode,DepIssue} from './types'
import {finalizeNode} from './tree'

export function buildAccountNode(accountContext?:AccountDepContext):DepNode {
  // First-class Account & Auth branch directly inside the main dependency graph
  const acctSignedIn = Boolean(accountContext?.signedIn)
  const acctVerified = accountContext ? Boolean(accountContext.emailVerified) : true
  const acctProvider = accountContext?.providerLabel || 'Google · GitHub · Email'
  const acctCloudStatus = accountContext?.cloudStatus ?? 'idle'

  const verifyIssues: DepIssue[] =
    acctSignedIn && !acctVerified
      ? [
          {
            id: 'acct-verify-pending',
            severity: 'warning',
            code: 'EMAIL_UNVERIFIED',
            message: 'Email address is not verified yet — cloud sync is paused until verified.',
            fixLabel: 'Open Verify Email page',
          },
        ]
      : []

  const syncIssues: DepIssue[] =
    acctSignedIn && (acctCloudStatus === 'error' || Boolean(accountContext?.cloudFailureReason))
      ? [
          {
            id: 'acct-cloud-sync-err',
            severity: 'warning',
            code: 'CLOUD_SYNC_ERROR',
            message: accountContext?.cloudFailureReason || 'Cloud project sync could not be confirmed. Review your account connection.',
            fixLabel: accountContext?.cloudRetryable ? 'Retry cloud sync' : 'Open Account settings',
          },
        ]
      : []

  const accountNode: DepNode = {
    id: 'group-account',
    label: 'Account & Auth',
    sublabel: acctSignedIn
      ? `${accountContext?.displayName || accountContext?.email || 'Signed in'} · ${acctVerified ? 'Verified' : 'Unverified'}`
      : '8 pages · Sign in · Sign up · Security',
    kind: 'group',
    accountRoute: acctSignedIn ? 'profile' : 'signin',
    status: 'ok',
    ownStatus: 'ok',
    issues: [],
    issueCount: 0,
    errorCount: 0,
    warningCount: 0,
    children: [
      {
        id: 'leaf-account-signin',
        label: 'Sign In Page',
        sublabel: '/account/signin · Email · Google · GitHub',
        kind: 'leaf',
        accountRoute: 'signin',
        status: 'ok',
        ownStatus: 'ok',
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-account-signup',
        label: 'Sign Up Page',
        sublabel: '/account/signup · Account creation & password meter',
        kind: 'leaf',
        accountRoute: 'signup',
        status: 'ok',
        ownStatus: 'ok',
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-account-reset',
        label: 'Reset Password Page',
        sublabel: '/account/reset · Email recovery flow',
        kind: 'leaf',
        accountRoute: 'reset',
        status: 'ok',
        ownStatus: 'ok',
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-account-verify',
        label: 'Verify Email Page',
        sublabel: acctSignedIn
          ? acctVerified
            ? '/account/verify · Email verified'
            : '/account/verify · Verification pending'
          : '/account/verify · Verification & resend',
        kind: 'leaf',
        accountRoute: 'verify',
        status: 'ok',
        ownStatus: 'ok',
        issues: verifyIssues,
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-account-profile',
        label: 'Profile Settings Page',
        sublabel: acctSignedIn
          ? `/account/profile · ${accountContext?.displayName || 'No display name set'}`
          : '/account/profile · Display name & identity',
        kind: 'leaf',
        accountRoute: 'profile',
        status: 'ok',
        ownStatus: 'ok',
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-account-security',
        label: 'Security & Password Page',
        sublabel: '/account/security · Password, sign out & delete',
        kind: 'leaf',
        accountRoute: 'security',
        status: 'ok',
        ownStatus: 'ok',
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-account-providers',
        label: 'OAuth Providers',
        sublabel: acctSignedIn ? `Active: ${acctProvider}` : 'Google · GitHub · Email/Password',
        kind: 'leaf',
        accountRoute: acctSignedIn ? 'security' : 'signin',
        status: 'ok',
        ownStatus: 'ok',
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-account-session',
        label: 'Session & Cloud Sync',
        sublabel: !acctSignedIn
          ? 'Local draft mode · Sign in to sync'
          : acctCloudStatus === 'syncing'
            ? 'Syncing projects to Firestore…'
            : acctCloudStatus === 'synced'
              ? 'Firestore cloud sync active'
              : acctCloudStatus === 'error'
                ? 'Cloud sync error'
                : 'Authenticated session ready',
        kind: 'leaf',
        accountRoute: acctSignedIn ? 'profile' : 'signin',
        status: 'ok',
        ownStatus: 'ok',
        issues: syncIssues,
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
    ],
  }
  return accountNode
}
