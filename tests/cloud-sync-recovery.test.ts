import assert from 'node:assert/strict'
import {test} from 'node:test'
import {cloudFailureFor,currentCloudFailures,runCloudRetry,settleCloudFailure} from '../src/cloudSyncRecovery'
import {buildDependencyMap} from '../src/dependencyMap'
import {original} from '../src/builderData'
test('profile and save failures are independent; foreign project receipt cannot clear failure',()=>{
 const profile=cloudFailureFor('profile',Error('private provider details SECRET token'))
 const save=cloudFailureFor('save',{code:'unavailable'},'project-a')
 let failures=settleCloudFailure({},'profile',profile)
 failures=settleCloudFailure(failures,'save',save)
 assert(!profile.reason.includes('SECRET'))
 failures=settleCloudFailure(failures,'profile')
 assert.deepEqual(currentCloudFailures(failures),[save])
 assert.deepEqual(currentCloudFailures(settleCloudFailure(failures,'save',undefined,'project-b')),[save])
 const graph=buildDependencyMap(original,{signedIn:true,emailVerified:true,cloudStatus:'syncing',cloudFailureReason:save.reason,cloudRetryable:true})
 const node=graph.nodeMap['leaf-account-session']
 assert.equal(node.ownStatus,'warning');assert.equal(node.issues[0].code,'CLOUD_SYNC_ERROR');assert.equal(node.issues[0].fixLabel,'Retry cloud sync')
 assert.equal(buildDependencyMap(original,{signedIn:true,emailVerified:true,cloudStatus:'synced'}).nodeMap[node.id].ownStatus,'ok')
})
test('explicit scoped retries: failed provider, success, stale scope, blocked conflict',async()=>{
 const fail=cloudFailureFor('save',{code:'unavailable'},'project-a');let calls=0
 assert.equal((await runCloudRetry(fail,()=>true,async()=>{calls++;throw Error('network offline')})).kind,'failure')
 assert.equal((await runCloudRetry(fail,()=>true,async()=>{calls++})).kind,'success')
 assert.equal((await runCloudRetry(fail,()=>false,async()=>{calls++})).kind,'stale')
 const conflict=cloudFailureFor('save',Error('Private project changed on another session. Reload and review before saving; no history was overwritten.'),'project-a')
 assert(!conflict.retryable)
 assert.equal((await runCloudRetry(conflict,()=>true,async()=>{calls++})).kind,'blocked')
 assert.equal(calls,2)
})

test('capacity, offline checkpoint and local quota distinguish Firebase confirmation',()=>{
 const over=cloudFailureFor('save',Error('Firebase capacity exceeded; encrypted browser checkpoint confirmed'),'p')
 assert(!over.retryable);assert.match(over.reason,/checkpoint retained/);assert.match(over.reason,/not confirmed/)
 const missing=cloudFailureFor('save',Error('Firebase capacity exceeded; encrypted browser checkpoint not confirmed'),'p')
 assert.match(missing.reason,/Export your private draft/)
 const offline=cloudFailureFor('save',Error('offline; encrypted browser checkpoint confirmed'),'p')
 assert(offline.retryable);assert.match(offline.reason,/checkpoint retained/)
 const failed=cloudFailureFor('save',Error('offline; encrypted browser checkpoint not confirmed'),'p')
 assert.match(failed.reason,/backup not confirmed/)
})

test('legacy 50-history failure and provider authorization are diagnosed without implying backup confirmation',()=>{
 const limit=cloudFailureFor('save',Error('Private history exceeds supported storage limits; export a backup. No versions were discarded.'),'p')
 assert(!limit.retryable);assert.match(limit.reason,/history or storage limit reached/);assert.match(limit.reason,/checkpoint not confirmed/);assert.match(limit.reason,/Export your private draft/)
 const auth=cloudFailureFor('save',Error('authorization; encrypted browser checkpoint confirmed'),'p')
 assert.match(auth.reason,/cloud access was not confirmed/)
 const invalid=cloudFailureFor('save',Error('Invalid private project.'),'p')
 assert(!invalid.retryable);assert.match(invalid.reason,/could not be validated/)
})
