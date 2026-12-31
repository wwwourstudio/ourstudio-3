import {createHash,createPublicKey,verify} from 'node:crypto'
import type {Auth} from 'firebase-admin/auth'
import type {Firestore} from 'firebase-admin/firestore'
import type {AdminAuthority} from './adminRoutes.ts'
import {createAdminWorkQueue,type QueueView} from './adminWorkQueue.ts'
import {applyScopedSourceChange,allowedSystemSource,readSystemProject,MAX_SYSTEM_SOURCE_BYTES,type SourceProposal,type SourceChange} from '../protectedSystemProject.ts'
import type {AsyncProtectedSourcePort} from './protectedGitSource.ts'
const PROJECT='ourstudio-dojo-staging'
const sha=(x:string|Uint8Array)=>createHash('sha256').update(x).digest('hex')
const hash=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const uidOk=(x:unknown):x is string=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(x)
const maxSeed=2_000_000,chunkSize=128_000
export type PrivateDocument=Record<string,unknown>
export type PrivateTransaction={get(path:string):Promise<PrivateDocument|null>;set(path:string,value:PrivateDocument):void;create(path:string,value:PrivateDocument):void}
export type PrivateAdminStore={get(path:string):Promise<PrivateDocument|null>;transaction<T>(fn:(t:PrivateTransaction)=>Promise<T>):Promise<T>}
export type PrivateAdminTarget={projectId:typeof PROJECT;uid:string;seedSha?:string;sourceSha?:string;devicePublicKey?:string}
export function adminTarget(env:NodeJS.ProcessEnv):PrivateAdminTarget|null{
 if(!env.OURSTUDIO_PRIVATE_ADMIN)return null
 const project=env.GCLOUD_PROJECT??env.GOOGLE_CLOUD_PROJECT,uid=env.OURSTUDIO_PRIVATE_ADMIN_UID,seedSha=env.OURSTUDIO_PRIVATE_ADMIN_SEED_SHA256,sourceSha=env.OURSTUDIO_PRIVATE_SOURCE_SHA256,devicePublicKey=env.OURSTUDIO_DEVICE_SIGNER_PUBLIC_KEY_BASE64
 if(env.OURSTUDIO_PRIVATE_ADMIN!=='managed-keyless-adc'||project!==PROJECT||(env.GCLOUD_PROJECT&&env.GCLOUD_PROJECT!==PROJECT)||(env.GOOGLE_CLOUD_PROJECT&&env.GOOGLE_CLOUD_PROJECT!==PROJECT)||!uidOk(uid)||env.GOOGLE_APPLICATION_CREDENTIALS||env.FIREBASE_AUTH_EMULATOR_HOST||env.FIRESTORE_EMULATOR_HOST||env.FIREBASE_EMULATOR_HUB||seedSha&&!hash(seedSha)||sourceSha&&!hash(sourceSha)||(sourceSha&&!devicePublicKey))throw Error('Private admin configuration is incomplete or not managed-keyless.')
 return {projectId:PROJECT,uid,...(seedSha?{seedSha}:{}),...(sourceSha?{sourceSha}:{}),...(devicePublicKey?{devicePublicKey}:{})}
}
export function privateAdminRoot(uid:string){if(!uidOk(uid))throw Error('Invalid admin UID.');return 'serverAdminPrivate/'+sha(uid)}
/** Lock the SDK port to one owner namespace; no request-selected paths or collection queries. */
export function privateAdminFirestore(db:Firestore,uid:string):PrivateAdminStore{
 const root=privateAdminRoot(uid),checked=(p:string)=>{if(!p.startsWith(root+'/')||!/^serverAdminPrivate\/[a-f0-9]{64}\/(?:seed|queueState|source|sourceProposals|sourceCiJobs|deviceSessions|devices)\/[a-zA-Z0-9_-]{1,128}(?:\/(?:chunks|blobs)\/[a-zA-Z0-9_-]{1,128})?$/.test(p))throw Error('Private path denied.');return db.doc(p)}
 return {get:async path=>{const s=await checked(path).get();return s.exists?s.data() as PrivateDocument:null},transaction:fn=>db.runTransaction(tx=>fn({get:async p=>{const s=await tx.get(checked(p));return s.exists?s.data() as PrivateDocument:null},set:(p,v)=>{tx.set(checked(p),v)},create:(p,v)=>{tx.create(checked(p),v)}}),{maxAttempts:3})}
}
/** Offline provisioning helper. Produces exact private documents but sends nothing. */
export function seedDocuments(uid:string,bytes:Uint8Array,expected:string):Array<{path:string;data:PrivateDocument}>{
 if(!hash(expected)||sha(bytes)!==expected||bytes.byteLength===0||bytes.byteLength>maxSeed)throw Error('Invalid seed digest or size.')
 const root=privateAdminRoot(uid)+'/seed/'+expected,ownerKey=sha(uid),chunks=Math.ceil(bytes.byteLength/chunkSize)
 return [{path:root,data:{ownerKey,sha256:expected,length:bytes.byteLength,chunks}},...Array.from({length:chunks},(_,i)=>({path:root+'/chunks/'+i,data:{ownerKey,index:i,base64:Buffer.from(bytes.subarray(i*chunkSize,(i+1)*chunkSize)).toString('base64')}}))]
}
async function loadSeed(target:PrivateAdminTarget,store:PrivateAdminStore){
 const expected=target.seedSha;if(!expected)throw Error('Owner seed not configured.');const root=privateAdminRoot(target.uid)+'/seed/'+expected,key=sha(target.uid),m=await store.get(root)
 if(!m||m.ownerKey!==key||m.sha256!==expected||!Number.isSafeInteger(m.length)||Number(m.length)<1||Number(m.length)>maxSeed||m.chunks!==Math.ceil(Number(m.length)/chunkSize))throw Error('Private seed manifest unavailable.')
 const pieces=await Promise.all(Array.from({length:Number(m.chunks)},(_,i)=>store.get(root+'/chunks/'+i)))
 const bytes=Buffer.concat(pieces.map((c,i)=>{if(!c||c.ownerKey!==key||c.index!==i||typeof c.base64!=='string'||c.base64.length>Math.ceil(chunkSize/3)*4)throw Error('Private seed chunk unavailable.');const b=Buffer.from(c.base64,'base64');if(b.toString('base64')!==c.base64||b.length!==Math.min(chunkSize,Number(m.length)-i*chunkSize))throw Error('Private seed chunk invalid.');return b}))
 if(bytes.length!==m.length||sha(bytes)!==expected)throw Error('Private seed digest mismatch.');return bytes
}
export function firebaseAdminQueue(target:PrivateAdminTarget,store:PrivateAdminStore):{read():Promise<QueueView>;add(task:string):Promise<QueueView>}{
 if(!target.seedSha)throw Error('No private seed configured.');const statePath=privateAdminRoot(target.uid)+'/queueState/'+target.seedSha,key=sha(target.uid)
 const state=(raw:PrivateDocument|null)=>{if(raw===null)return null;if(raw.ownerKey!==key||raw.seedSha!==target.seedSha||typeof raw.body!=='string'||raw.body.length>500_000)throw Error('Private queue state mismatched.');return raw.body}
 return {async read(){const bytes=await loadSeed(target,store),body=state(await store.get(statePath));return createAdminWorkQueue(bytes,target.seedSha!,{load:()=>body,save:()=>{throw Error('Read only.')}}).read()},async add(task){const bytes=await loadSeed(target,store);return store.transaction(async tx=>{let body=state(await tx.get(statePath)),saved:string|null=null;const q=createAdminWorkQueue(bytes,target.seedSha!,{load:()=>body,save:s=>saved=s});const result=await q.add(task);if(saved===null||Buffer.byteLength(saved)>500_000)throw Error('Private queue write failed.');tx.set(statePath,{ownerKey:key,seedSha:target.seedSha,body:saved});return result})}}
}
export type DeviceSession={schema:'ourstudio.device-session.v1';audience:string;uid:string;tokenSha256:string;deviceId:string;nonce:string;issuedAt:number;expiresAt:number}
export const deviceSessionBytes=(s:DeviceSession)=>Buffer.from(JSON.stringify([s.schema,s.audience,s.uid,s.tokenSha256,s.deviceId,s.nonce,s.issuedAt,s.expiresAt]))
/** Signed device sessions must be issued by a separately approved enrolled-device verifier.
 * This runtime verifies the signature, exact current Firebase token digest, owner, expiry and server-only enrollment. It does not issue or enroll. */
export function signedDeviceVerifier(target:PrivateAdminTarget,store:PrivateAdminStore){
 if(!target.devicePublicKey)throw Error('No independently approved signer configured.')
 const der=Buffer.from(target.devicePublicKey,'base64');if(der.toString('base64')!==target.devicePublicKey||der.length>256)throw Error('Invalid device signer key.')
 const key=createPublicKey({key:der,format:'der',type:'spki'});if(key.asymmetricKeyType!=='ed25519')throw Error('An Ed25519 device-session signer is required.')
 const root=privateAdminRoot(target.uid),ownerKey=sha(target.uid),keyId=sha(der)
 return async(token:string,uid:string)=>{try{if(uid!==target.uid||!token)return null;const tokenSha256=sha(token),doc=await store.get(root+'/deviceSessions/'+tokenSha256),s=doc?.session as DeviceSession|undefined,now=Date.now();if(!doc||doc.ownerKey!==ownerKey||!s||s.schema!=='ourstudio.device-session.v1'||s.audience!==target.projectId||s.uid!==uid||s.tokenSha256!==tokenSha256||!uidOk(s.deviceId)||!hash(s.nonce)||!Number.isSafeInteger(s.issuedAt)||!Number.isSafeInteger(s.expiresAt)||s.issuedAt>now||s.expiresAt<=now||s.expiresAt-s.issuedAt>300_000||typeof doc.signature!=='string'||doc.signature.length!==88)return null;const signature=Buffer.from(doc.signature,'base64');if(signature.length!==64||!verify(null,deviceSessionBytes(s),key,signature))return null;const enrollment=await store.get(root+'/devices/'+s.deviceId);if(!enrollment||enrollment.ownerKey!==ownerKey||enrollment.uid!==uid||enrollment.signerKeySha256!==keyId||enrollment.enrolled!==true||enrollment.revoked!==false)return null;return {uid,verified:true as const,enrolled:true as const,expiresAt:s.expiresAt}}catch{return null}}
}
/** Read immutable private Git snapshot, pinned by operator-supplied manifest hash;
 * recompute actual Git blob hash for every file. No clone, arbitrary Git, or promotion. */
export function firebaseProtectedSource(target:PrivateAdminTarget,store:PrivateAdminStore):AsyncProtectedSourcePort{
 if(!target.sourceSha)throw Error('No source manifest configured.');const root=privateAdminRoot(target.uid),path=root+'/source/'+target.sourceSha,key=sha(target.uid)
 const project=async()=>{const doc=await store.get(path);if(!doc||doc.ownerKey!==key||typeof doc.body!=='string'||doc.body.length>400_000||sha(doc.body)!==target.sourceSha)throw Error('Pinned source snapshot unavailable.');const p=readSystemProject(JSON.parse(doc.body));if(!p||p.mode!=='runtime'||!p.files.length)throw Error('Invalid canonical source manifest.');return p}
 const file=async(revision:string,pathName:string)=>{const p=await project();if(p.revision!==revision||!allowedSystemSource(pathName))return null;const ref=p.files.find(f=>f.path===pathName);if(!ref)return null;const data=await store.get(path+'/blobs/'+ref.blob);if(!data||data.ownerKey!==key||typeof data.text!=='string'||data.text.includes('\0'))return null;const bytes=Buffer.from(data.text,'utf8');if(bytes.length>MAX_SYSTEM_SOURCE_BYTES||createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')!==ref.blob)return null;return {schema:'ourstudio.protected-source-file.v1' as const,revision,tree:p.tree,path:pathName,blob:ref.blob,text:data.text}}
 return {project,file,async stage(uid:string,change:SourceChange){if(uid!==target.uid)return null;const base=await file(change.revision,change.path);if(!base||base.tree!==change.tree||base.blob!==change.blob)return null;const candidate=applyScopedSourceChange(base.text,change);if(candidate===null)return null;const candidateSha256=sha(candidate),id=sha(JSON.stringify({ownerKey:key,change,candidateSha256})),receipt:SourceProposal={schema:'ourstudio.protected-source-proposal.v1',id,revision:base.revision,tree:base.tree,path:base.path,blob:base.blob,candidateSha256,status:'staged-not-applied',next:'compile-and-review'};const proposal=root+'/sourceProposals/'+id,record={ownerKey:key,body:JSON.stringify({receipt,change,candidate})};if(Buffer.byteLength(record.body)>800_000)return null;await store.transaction(async tx=>{const prior=await tx.get(proposal);if(prior&&(prior.ownerKey!==key||prior.body!==record.body))throw Error('Proposal collision.');if(!prior)tx.create(proposal,record)});const actual=await store.get(proposal);if(actual?.ownerKey!==key||actual.body!==record.body||(await project()).tree!==base.tree)return null;return receipt}}
}
export function firebasePrivateAdminAuthority(target:PrivateAdminTarget,auth:Pick<Auth,'verifyIdToken'>,store:PrivateAdminStore):AdminAuthority{
 if(target.projectId!==PROJECT||!uidOk(target.uid))throw Error('Invalid dedicated admin target.')
 return {mode:'runtime',dedicatedAdminUid:target.uid,readPlatformEvidence:async()=>[],async authenticate(token){try{const i=await auth.verifyIdToken(token,true);if(i.aud!==target.projectId||i.iss!=='https://securetoken.google.com/'+target.projectId||i.email_verified!==true)return null;return {uid:i.uid,verified:true,platformAdmin:i.platformAdmin===true}}catch{return null}},...(target.seedSha?{workQueue:firebaseAdminQueue(target,store)}:{}),...(target.sourceSha&&target.devicePublicKey?{protectedSource:{port:firebaseProtectedSource(target,store),verifyDeviceSession:signedDeviceVerifier(target,store)}}:{})}
}
