import {lstatSync,readFileSync,realpathSync} from 'node:fs'
import {createFirebaseLocalOwnerAuth} from '../src/server/firebaseLocalOwnerAuth.ts'
import {createNativeNeoLeaf} from '../src/server/nativeNeoLeaf.ts'
import {localNativeNeoApp,NATIVE_NEO_LOCAL_PORT} from '../src/server/localNativeNeo.ts'
/** Deliberate owner process only. No device authority, GitHub access, private key or Firebase write. */
if(process.platform!=='darwin'||process.argv.length!==4||process.argv[2]!=='--config')throw Error('Use the Mac owner-local native Neo startup with one approved private config file.')
const config=process.argv[3],path=realpathSync(config),stat=lstatSync(config)
if(!stat.isFile()||stat.isSymbolicLink()||(stat.mode&0o077)!==0||stat.uid!==process.getuid?.()||stat.size>4096)throw Error('Private owner-native configuration required.')
const c=JSON.parse(readFileSync(path,'utf8'))
if(!c||Object.keys(c).sort().join(',')!=='explicitOwnerApproval,firebaseApiKey,firebaseProjectId,nativeNeoExecutable,nativeNeoSha256,ownerUid,revision'||c.explicitOwnerApproval!==true||c.firebaseProjectId!=='ourstudio-dojo-staging'||typeof c.ownerUid!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(c.ownerUid)||typeof c.nativeNeoExecutable!=='string'||typeof c.nativeNeoSha256!=='string'||!/^[a-f0-9]{64}$/.test(c.nativeNeoSha256)||typeof c.revision!=='string'||!/^[a-f0-9]{40}$/.test(c.revision))throw Error('Exact local owner and native executable pin required.')
const auth=createFirebaseLocalOwnerAuth({projectId:c.firebaseProjectId,ownerUid:c.ownerUid,mode:'self-lookup',apiKey:c.firebaseApiKey})
const authority={mode:'runtime' as const,dedicatedAdminUid:c.ownerUid,readPlatformEvidence:async()=>[],nativeNeo:{leaf:createNativeNeoLeaf({executable:c.nativeNeoExecutable,sha256:c.nativeNeoSha256}),revision:c.revision},async authenticate(token:string){
 try{const i=await auth.verifyIdToken(token,true);return i.uid===c.ownerUid&&i.aud===c.firebaseProjectId&&i.iss==='https://securetoken.google.com/'+c.firebaseProjectId&&i.email_verified===true&&i.platformAdmin===true?{uid:i.uid,verified:true,platformAdmin:true}:null}catch{return null}
}}
const app=localNativeNeoApp(authority),server=app.listen(NATIVE_NEO_LOCAL_PORT,'127.0.0.1',()=>console.log('OurStudio native Neo measured-state proposal on loopback only. No source, CI, device or background GPU authority.'))
server.headersTimeout=10000;server.requestTimeout=40000;server.keepAliveTimeout=4000;server.maxHeadersCount=32
server.on('error',()=>{process.exitCode=1})
for(const signal of ['SIGINT','SIGTERM'] as const)process.once(signal,()=>server.close(()=>process.exit(0)))
