import {createHash} from 'node:crypto'
import {createNativeNeoLeaf} from '../src/server/nativeNeoLeaf.ts'
import type {AdminAuthority} from '../src/server/adminRoutes.ts'
import {createAdminWorkQueue,privateQueueFileStore} from '../src/server/adminWorkQueue.ts'
import {readFileSync,lstatSync,realpathSync,mkdirSync,existsSync} from 'node:fs'
import {join,sep} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createFirebaseLocalOwnerAuth} from '../src/server/firebaseLocalOwnerAuth.ts'
import {createNativeSourceDevice} from '../src/server/nativeSourceDevice.ts'
import {createOwnerLocalGithubWriter} from '../src/server/localGithubSourceWriter.ts'
import {createMacIsolatedSourceChecks} from '../src/server/isolatedSourceChecks.ts'
import {createSourcePromotion} from '../src/server/sourcePromotion.ts'
import {createRuntimeProtectedSourceAuthority} from '../src/server/runtimeProtectedSourceAuthority.ts'
import {startOwnerLocalProtectedSource} from '../src/server/ownerLocalProtectedSource.ts'
/** Operator-owned private configuration file. Never load user-supplied paths or credentials through HTTP. */
if(process.platform!=='darwin'||process.argv.length!==4||process.argv[2]!=='--config')throw Error('Use the Mac owner-local source startup with one private config file.')
const configPath=realpathSync(process.argv[3]);if(lstatSync(process.argv[3]).isSymbolicLink()||(lstatSync(configPath).mode&0o077)!==0)throw Error('Private owner config required.')
const c=JSON.parse(readFileSync(configPath,'utf8')),keys=['ownerUid','firebaseProjectId','firebaseAuthMode','firebaseApiKey','ownerHome','githubExecutable','gitExecutable','githubUserId','repositoryId','explicitOwnerApproval','automaticImportRepair','checkout','revision','privateDirectory','dependencies','nodeExecutable','helperPath','helperSha256','publicKeyFile','distDirectory','port','sourceEnabled','queueSeed','queueSeedSha256','bridgeEnabled','nativeNeoExecutable','nativeNeoSha256']
if(!c||Object.keys(c).some(k=>!keys.includes(k))||c.firebaseProjectId!=='ourstudio-dojo-staging'||(c.automaticImportRepair!==undefined&&typeof c.automaticImportRepair!=='boolean')||(c.sourceEnabled===false&&c.automaticImportRepair===true)||(c.sourceEnabled!==false&&(c.explicitOwnerApproval!==true||c.githubUserId!==82258008||c.repositoryId!==1514777180))||!c.ownerUid||!Number.isSafeInteger(c.port)||c.port<1024||c.port>65535)throw Error('Exact dedicated owner and existing repository approval required.')
const privateDirectory=realpathSync(c.privateDirectory),checkout=realpathSync(c.checkout),dist=realpathSync(c.distDirectory)
if((lstatSync(privateDirectory).mode&0o077)!==0||lstatSync(c.privateDirectory).isSymbolicLink()||privateDirectory===checkout||privateDirectory.startsWith(checkout+sep)||checkout.startsWith(privateDirectory+sep)||privateDirectory===dist||privateDirectory.startsWith(dist+sep)||dist.startsWith(privateDirectory+sep))throw Error('Separate private source authority directory required.')
const sub=(name:string)=>{const p=join(privateDirectory,name);if(!existsSync(p))mkdirSync(p,{mode:0o700});if(lstatSync(p).isSymbolicLink()||(lstatSync(p).mode&0o077)!==0)throw Error('Private subdirectory required.');return p}
const auth=createFirebaseLocalOwnerAuth({projectId:c.firebaseProjectId,ownerUid:c.ownerUid,mode:c.firebaseAuthMode,apiKey:c.firebaseApiKey})
let device:ReturnType<typeof createNativeSourceDevice>|undefined,authority:AdminAuthority
if(c.sourceEnabled===false){authority={mode:'runtime',dedicatedAdminUid:c.ownerUid,readPlatformEvidence:async()=>[],async authenticate(token){try{const i=await auth.verifyIdToken(token,true);return i.uid===c.ownerUid&&i.aud===c.firebaseProjectId&&i.iss==='https://securetoken.google.com/'+c.firebaseProjectId&&i.email_verified===true&&i.platformAdmin===true?{uid:i.uid,verified:true,platformAdmin:true}:null}catch{return null}}}}
else{
 const head=execFileSync(c.gitExecutable,['-C',checkout,'rev-parse','HEAD'],{stdio:['ignore','pipe','pipe'],timeout:5000}).toString().trim();if(head!==c.revision)throw Error('Pinned source revision changed.')
 device=createNativeSourceDevice({ownerUid:c.ownerUid,helperPath:c.helperPath,helperSha256:c.helperSha256,publicKeyFile:c.publicKeyFile});const writer=createOwnerLocalGithubWriter({ownerUid:c.ownerUid,ownerHome:c.ownerHome,githubExecutable:c.githubExecutable,gitExecutable:c.gitExecutable,privateDirectory:sub('writer'),expectedGithubUserId:c.githubUserId,expectedRepositoryId:c.repositoryId,explicitOwnerApproval:true}),checks=createMacIsolatedSourceChecks({nodeExecutable:c.nodeExecutable,dependencies:c.dependencies,gitExecutable:c.gitExecutable})
 const grant=await writer.current(c.ownerUid);if(!grant||grant.mainHead!==c.revision)throw Error('Existing GitHub CLI owner or pinned main could not be verified.')
 authority=createRuntimeProtectedSourceAuthority({firebaseProjectId:c.firebaseProjectId,dedicatedAdminUid:c.ownerUid,auth,device,...(c.automaticImportRepair===true?{automaticImportRepair:true as const}:{}),verifyDeviceSession:(token,uid)=>device!.verifyDeviceSession(token,uid),readPlatformEvidence:async()=>[],checkout,revision:c.revision,proposalDirectory:sub('proposals'),promotion:port=>createSourcePromotion({source:port,checkout,privateDirectory:sub('qualification'),dependencies:c.dependencies,checks,writer})})
}
if(c.queueSeed||c.queueSeedSha256){if(!c.queueSeed||!c.queueSeedSha256||!/^[a-f0-9]{64}$/.test(c.queueSeedSha256))throw Error('Explicit private queue seed required.');const bytes=readFileSync(c.queueSeed);if(createHash('sha256').update(bytes).digest('hex')!==c.queueSeedSha256)throw Error('Private queue seed digest mismatch.');authority.workQueue=createAdminWorkQueue(bytes,c.queueSeedSha256,privateQueueFileStore(join(sub('queue'),'state.json')))}
// Operator-supplied native executable and digest are separate from source/device grants.
if(c.nativeNeoExecutable!==undefined||c.nativeNeoSha256!==undefined){
 if(typeof c.nativeNeoExecutable!=='string'||typeof c.nativeNeoSha256!=='string'||!/^[a-f0-9]{64}$/.test(c.nativeNeoSha256)||typeof c.revision!=='string'||!/^[a-f0-9]{40}$/.test(c.revision))throw Error('Exact local native Neo executable and revision required.')
 authority.nativeNeo={leaf:createNativeNeoLeaf({executable:c.nativeNeoExecutable,sha256:c.nativeNeoSha256}),revision:c.revision}
}
const server=startOwnerLocalProtectedSource(authority,dist,c.port,{bridge:c.bridgeEnabled===true});server.once('listening',()=>console.log('OurStudio private owner workspace listening on http://127.0.0.1:'+c.port+' (loopback only; opt in from account menu).'))
for(const event of ['SIGINT','SIGTERM'] as const)process.once(event,()=>{device?.revoke();server.close(()=>process.exit(0))})
