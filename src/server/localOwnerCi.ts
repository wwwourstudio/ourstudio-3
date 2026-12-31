import express from 'express'
import {join} from 'node:path'
import {closeSync,existsSync,fsyncSync,lstatSync,openSync,readFileSync,realpathSync,renameSync,unlinkSync,writeFileSync,constants} from 'node:fs'
import {randomBytes} from 'node:crypto'
import type {PrivateAdminStore,PrivateDocument,PrivateTransaction} from './firebasePrivateAdmin.ts'
import {createAdminRouter,type AdminAuthority} from './adminRoutes.ts'
const origin='https://ourstudio.world'
export const OWNER_CI_LOCAL_PORT=8796
/** Owner-only loopback route. Not the old native-device/source-pairing router. No code, file, command, arbitrary Git or device endpoint. */
export function localOwnerCiApp(authority:AdminAuthority,port=OWNER_CI_LOCAL_PORT){
 if(!authority.ownerCi||!authority.dedicatedAdminUid||!Number.isSafeInteger(port)||port<1024||port>65535)throw Error('Exact local owner CI authority required.')
 const app=express();app.disable('x-powered-by');app.set('trust proxy',false)
 app.use((req,res,next)=>{res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');if(req.socket.remoteAddress!=='127.0.0.1'||req.get('host')!=='127.0.0.1:'+port||req.get('origin')!==origin||!['/api/admin/source-ci','/api/admin/source-ci/run','/api/admin/source-ci/publish'].includes(req.path)||!['GET','POST','OPTIONS'].includes(req.method)||req.path.endsWith('/run')&&req.method==='POST')return res.status(403).json({error:'Local owner CI route denied.'})
  res.set('Access-Control-Allow-Origin',origin);res.set('Vary','Origin');res.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.set('Access-Control-Allow-Headers','Authorization, Content-Type');res.set('Access-Control-Allow-Private-Network','true');if(req.method==='OPTIONS'){const method=req.get('access-control-request-method'),headers=(req.get('access-control-request-headers')??'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);return ['GET','POST'].includes(method??'')&&headers.every(h=>['authorization','content-type'].includes(h))?res.status(204).end():res.status(403).end()}next()})
 app.use('/api/admin',createAdminRouter({mode:authority.mode,dedicatedAdminUid:authority.dedicatedAdminUid,authenticate:authority.authenticate,readPlatformEvidence:async()=>[],ownerCi:authority.ownerCi}));app.use((_req,res)=>res.status(404).end());return app
}
/** Private local file reservation only. Single process lock; uncertain crash is fail-closed, never auto-retry. */
export function createLocalCiReservationStore(directory:string):{store:PrivateAdminStore;close:()=>void}{
 const root=realpathSync(directory),stat=lstatSync(directory);if(!stat.isDirectory()||stat.isSymbolicLink()||(stat.mode&0o077)!==0||stat.uid!==process.getuid?.()||realpathSync(root)!==root)throw Error('Private local CI state directory required.')
 const path=join(root,'source-ci-jobs.json'),lock=join(root,'source-ci-runner.lock'),fd=openSync(lock,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);closeSync(fd)
 const valid=(p:string)=>/^local-owner-ci\/sourceCiJobs\/[a-f0-9]{64}$/.test(p)
 let closed=false,chain=Promise.resolve();const read=()=>{if(!existsSync(path))return {} as Record<string,PrivateDocument>;const s=lstatSync(path);if(!s.isFile()||s.isSymbolicLink()||(s.mode&0o077)!==0||s.uid!==process.getuid?.()||s.size>1_000_000)throw Error('Private local CI reservation invalid.');const value=JSON.parse(readFileSync(path,'utf8'));if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!valid(k)))throw Error('Private local CI reservation invalid.');return value as Record<string,PrivateDocument>}
 const save=(value:Record<string,PrivateDocument>)=>{const serialized=JSON.stringify(value);if(Buffer.byteLength(serialized)>1_000_000)throw Error('Local CI reservation capacity reached.');const tmp=join(root,'source-ci-'+randomBytes(16).toString('hex')+'.tmp'),f=openSync(tmp,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);try{writeFileSync(f,serialized);fsyncSync(f)}finally{closeSync(f)}renameSync(tmp,path);const dir=openSync(root,constants.O_RDONLY);try{fsyncSync(dir)}finally{closeSync(dir)}}
 const scope=(p:string)=>{if(closed||!valid(p))throw Error('Local CI reservation scope denied.')}
 return {store:{async get(p){scope(p);await chain;return read()[p]??null},transaction<T>(fn:(tx:PrivateTransaction)=>Promise<T>){const job=chain.then(async()=>{if(closed)throw Error('Local CI reservation closed.');const value=read();let changed=false;const result=await fn({async get(p){scope(p);return value[p]??null},set(p,v){scope(p);value[p]=v;changed=true},create(p,v){scope(p);if(value[p])throw Error('Local CI reservation already exists.');value[p]=v;changed=true}});if(changed)save(value);return result});chain=job.then(()=>undefined,()=>undefined);return job}},close(){closed=true;unlinkSync(lock)}}
}
