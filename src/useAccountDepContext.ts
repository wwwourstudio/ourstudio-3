import {useMemo} from 'react'
import type {User} from 'firebase/auth'
import type {AccountDepContext} from './dependencyMap'
import {currentCloudFailures,type CloudFailures} from './cloudSyncRecovery'
export function useAccountDepContext(authUser:User|null,authTick:number,cloudStatus:AccountDepContext['cloudStatus'],cloudFailures:CloudFailures,activeProjectId:string):AccountDepContext {
  return useMemo<AccountDepContext>(() => {
    void authTick
    const providerId = authUser?.providerData[0]?.providerId
    const providerLabel =
      providerId === 'github.com'
        ? 'GitHub'
        : providerId === 'password'
          ? 'Email & Password'
          : providerId === 'google.com'
            ? 'Google'
            : 'Google · GitHub · Email'
    return {
      signedIn: Boolean(authUser),
      email: authUser?.email,
      displayName: authUser?.displayName,
      emailVerified: authUser?.emailVerified,
      providerLabel,
      isPasswordUser: Boolean(authUser?.providerData.some(p => p.providerId === 'password')),
      cloudStatus,
      cloudFailureReason: currentCloudFailures(cloudFailures).map(f=>f.projectId&&f.projectId!==activeProjectId?'Another private project save was not confirmed. Open that project to retry.':f.reason).join(' '),
      cloudRetryable: currentCloudFailures(cloudFailures).some(f=>f.retryable&&f.phase!=='hydrate'&&(!f.projectId||f.projectId===activeProjectId)),
    }
  }, [authUser, authTick, cloudStatus,cloudFailures,activeProjectId])
}
