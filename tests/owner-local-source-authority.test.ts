import {test} from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPairSync,sign} from 'node:crypto'
import {createSourceDeviceSessions} from '../src/server/nativeSourceDevice.ts'
import {createOwnerLocalGithubWriter} from '../src/server/localGithubSourceWriter.ts'
function fixture(){const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),jwk=publicKey.export({format:'jwk'});return {privateKey,bytes:Buffer.concat([Buffer.from([4]),Buffer.from(jwk.x!,'base64url'),Buffer.from(jwk.y!,'base64url')])}}
test('device challenge verifies actual P-256 signature, exact owner/token, new nonce, and revoke without real biometric enrollment',async()=>{
 const {privateKey,bytes}=fixture();let prior:Buffer|null=null,challengeCount=0,useReplay=false
 const device=createSourceDeviceSessions({ownerUid:'synthetic-owner',publicKey:bytes,async signChallenge(challenge){challengeCount++;const sig=sign('sha256',challenge,privateKey);if(useReplay)return prior;prior=sig;return sig}})
 assert.equal(await device.authorize('token','other'),null);assert.equal(challengeCount,0);assert.equal(await device.verifyDeviceSession('token','synthetic-owner'),null)
 const active=await device.authorize('token','synthetic-owner');assert(active?.verified);assert.equal(challengeCount,1);assert.deepEqual(await device.verifyDeviceSession('token','synthetic-owner'),active);assert.equal(await device.verifyDeviceSession('other-token','synthetic-owner'),null);assert.equal(await device.verifyDeviceSession('token','other'),null)
 useReplay=true;assert.equal(await device.authorize('token','synthetic-owner'),null);assert.equal(await device.verifyDeviceSession('token','synthetic-owner'),null)
 useReplay=false;assert(await device.authorize('token','synthetic-owner'));device.revoke();assert.equal(await device.verifyDeviceSession('token','synthetic-owner'),null)
})
test('device revocation during signing invalidates the in-flight challenge',async()=>{const {privateKey,bytes}=fixture();let finish:(x:Buffer)=>void=()=>{};let signed:Buffer|undefined;const device=createSourceDeviceSessions({ownerUid:'owner',publicKey:bytes,signChallenge:async challenge=>new Promise(resolve=>{signed=sign('sha256',challenge,privateKey);finish=resolve})});const p=device.authorize('token','owner');device.revoke();finish(signed!);assert.equal(await p,null);assert.equal(await device.verifyDeviceSession('token','owner'),null)})
test('local CLI write adapter refuses missing explicit owner approval before reading or calling any CLI',()=>{assert.throws(()=>createOwnerLocalGithubWriter({ownerUid:'owner',ownerHome:'/not-read',githubExecutable:'/not-read',gitExecutable:'/not-read',privateDirectory:'/not-read',expectedGithubUserId:1,expectedRepositoryId:1,explicitOwnerApproval:false as true}),/approval required/)})
