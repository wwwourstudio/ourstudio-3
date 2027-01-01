import {handleModuleCreation,type ModuleCreationPort} from './localModuleCreationRoute.ts'
import {validLeafCandidate,validLeafCompileReceipt,leafCandidateIdentity,type LeafCandidate,type LeafCompileReceipt} from '../dojoSourceLeafPlan.ts'
import {validUnscopedSourceLabelRequest,validSourceLocatorResult,type UnscopedSourceLabelRequest,type SourceLocatorResult} from '../dojoSourceLabelRequest.ts'
import express from 'express'
import {join} from 'node:path'
import {closeSync,existsSync,fsyncSync,lstatSync,openSync,readFileSync,realpathSync,renameSync,unlinkSync,writeFileSync,constants} from 'node:fs'
import {randomBytes,createHash} from 'node:crypto'
import {validSourceDiagnostics,type OwnerSourceDiagnostics} from '../ownerSourceDiagnostics.ts'
import type {OwnerCiRun} from './githubOwnerCi.ts'
import type {PrivateAdminStore,PrivateDocument,PrivateTransaction} from './firebasePrivateAdmin.ts'
import {createAdminRouter,type AdminAuthority} from './adminRoutes.ts'
const origin='https://ourstudio.world'
export const OWNER_CI_LOCAL_PORT=8796
/** Owner-only loopback route. Not the old native-device/source-pairing router. No code, file, command, arbitrary Git or device endpoint. */
export function localOwnerCiApp(authority:AdminAuthority,port=OWNER_CI_LOCAL_PORT,recent?: (current:()=>boolean)=>Promise<OwnerCiRun[]>,diagnostics?:(signal:AbortSignal)=>Promise<OwnerSourceDiagnostics|null>,locate?:(request:UnscopedSourceLabelRequest,signal:AbortSignal)=>Promise<SourceLocatorResult|null>,qualifyLeaves?:(candidate:LeafCandidate,signal:AbortSignal)=>Promise<LeafCompileReceipt|null>,qualifyModule?:ModuleCreationPort){
 if(!authority.ownerCi||!authority.dedicatedAdminUid||!Number.isSafeInteger(port)||port<1024||port>65535)throw Error('Exact local owner CI authority required.')
 const app=express();app.disable('x-powered-by');app.set('trust proxy',false)
 app.use((req,res,next)=>{res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');if(req.socket.remoteAddress!=='127.0.0.1'||req.get('host')!=='127.0.0.1:'+port||req.get('origin')!==origin||!['/api/admin/source-ci','/api/admin/source-ci/run','/api/admin/source-ci/publish',...(recent?['/api/admin/source-ci/recent']:[]),...(diagnostics?['/api/admin/source-ci/diagnostics']:[]),...(locate?['/api/admin/source-ci/locate']:[]),...(qualifyLeaves?['/api/admin/source-ci/qualify-leaves']:[]),...(qualifyModule?['/api/admin/source-ci/qualify-module']:[])].includes(req.path)||!['GET','POST','OPTIONS'].includes(req.method)||(req.path.endsWith('/run')||req.path.endsWith('/recent')||req.path.endsWith('/diagnostics'))&&req.method==='POST'||(req.path.endsWith('/locate')||req.path.endsWith('/qualify-leaves')||req.path.endsWith('/qualify-module'))&&req.method==='GET')return res.status(403).json({error:'Local owner CI route denied.'})
  res.set('Access-Control-Allow-Origin',origin);res.set('Vary','Origin');res.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.set('Access-Control-Allow-Headers','Authorization, Content-Type');res.set('Access-Control-Allow-Private-Network','true');if(req.method==='OPTIONS'){const method=req.get('access-control-request-method'),headers=(req.get('access-control-request-headers')??'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);return ((req.path.endsWith('/recent')||req.path.endsWith('/diagnostics'))?method==='GET':(req.path.endsWith('/locate')||req.path.endsWith('/qualify-leaves')||req.path.endsWith('/qualify-module'))?method==='POST':['GET','POST'].includes(method??''))&&headers.every(h=>['authorization','content-type'].includes(h))?res.status(204).end():res.status(403).end()}next()})
 // Read-only recovery of earlier candidate receipts. Existing dedicated owner role is
 // independently verified before and after each bounded request; no source dispatch.
 let recentBusy=false,lastRecent=0
 if(recent)app.get('/api/admin/source-ci/recent',async(req,res)=>{
  const header=req.get('authorization')??'';if(!header.startsWith('Bearer ')||header.length>8192||Object.keys(req.query).length)return res.status(401).json({error:'Exact owner history authorization required.'})
  const token=header.slice(7),controller=new AbortController(),closed=()=>controller.abort();res.once('close',closed)
  const current=()=>!controller.signal.aborted
  const owner=async()=>{const i=await authority.authenticate(token);return Boolean(i?.verified&&i.platformAdmin&&i.uid===authority.dedicatedAdminUid&&current())}
  let held=false
  try{if(!await owner())return res.status(403).json({error:'Access denied.'})
   if(recentBusy||Date.now()-lastRecent<15000)return res.status(429).json({error:'Recent candidate verification already requested.'})
   recentBusy=true;held=true;lastRecent=Date.now()
   const rows=await recent(current)
   if(!await owner())return res.status(403).json({error:'Access denied.'})
   if(!Array.isArray(rows)||rows.length>10||rows.some(r=>r.state!=='candidate-branch-verified'))throw Error('Invalid candidate history.')
   return res.json({schema:'ourstudio.owner-ci-recent.v1',runs:rows})
  }catch{return res.status(503).json({error:'Recent verified candidate history unavailable.'})}finally{if(held)recentBusy=false;res.off('close',closed)}
 })
 let diagnosticBusy=false,lastDiagnostic=0,leafBusy=false,lastLeaf=0
 if(diagnostics)app.get('/api/admin/source-ci/diagnostics',async(req,res)=>{const header=req.get('authorization')??'';if(!header.startsWith('Bearer ')||header.length>8192||Object.keys(req.query).length)return res.status(401).json({error:'Exact owner source diagnostic authorization required.'});const token=header.slice(7),c=new AbortController(),closed=()=>c.abort();res.once('close',closed);const owner=async()=>{const i=await authority.authenticate(token);return Boolean(i?.verified&&i.platformAdmin&&i.uid===authority.dedicatedAdminUid&&!c.signal.aborted)};let held=false;try{if(!await owner())return res.status(403).json({error:'Access denied.'});if(diagnosticBusy||leafBusy||Date.now()-lastDiagnostic<30000)return res.status(429).json({error:'Source audit already requested.'});diagnosticBusy=true;held=true;lastDiagnostic=Date.now();const result=await diagnostics(c.signal);if(!await owner())return res.status(403).json({error:'Access denied.'});if(!validSourceDiagnostics(result))return res.status(409).json({error:'Exact local source is stale or compilation evidence unavailable. No source changed.'});return res.json(result)}catch{return res.status(503).json({error:'Source diagnostic unavailable.'})}finally{if(held)diagnosticBusy=false;res.off('close',closed)}})
 let locateBusy=false,lastLocate=0
 if(locate)app.post('/api/admin/source-ci/locate',express.json({limit:'1kb',strict:true}),async(req,res)=>{const header=req.get('authorization')??'';if(!header.startsWith('Bearer ')||header.length>8192||Object.keys(req.query).length)return res.status(401).json({error:'Exact owner source lookup authorization required.'});if(!validUnscopedSourceLabelRequest(req.body))return res.status(400).json({error:'Exact quoted static label or class required.'});const token=header.slice(7),c=new AbortController(),closed=()=>c.abort();res.once('close',closed);const owner=async()=>{const i=await authority.authenticate(token);return Boolean(i?.verified&&i.platformAdmin&&i.uid===authority.dedicatedAdminUid&&!c.signal.aborted)};let held=false;try{if(!await owner())return res.status(403).json({error:'Access denied.'});if(locateBusy||Date.now()-lastLocate<5000)return res.status(429).json({error:'Source lookup already requested.'});locateBusy=true;held=true;lastLocate=Date.now();const result=await locate(req.body,c.signal);if(!await owner())return res.status(403).json({error:'Access denied.'});if(!validSourceLocatorResult(result))return res.status(409).json({error:'Exact current source lookup unavailable. No source changed.'});return res.json(result)}catch{return res.status(503).json({error:'Source lookup unavailable.'})}finally{if(held)locateBusy=false;res.off('close',closed)}})
 if(qualifyLeaves)app.post('/api/admin/source-ci/qualify-leaves',express.json({limit:'256kb',strict:true}),async(req,res)=>{const header=req.get('authorization')??'';if(!header.startsWith('Bearer ')||header.length>8192||Object.keys(req.query).length)return res.status(401).json({error:'Exact owner authorization required.'});if(!validLeafCandidate(req.body))return res.status(400).json({error:'Exact scoped leaf candidate required.'});const c=new AbortController(),closed=()=>c.abort();res.once('close',closed);const owner=async()=>{const i=await authority.authenticate(header.slice(7));return Boolean(i?.verified&&i.platformAdmin&&i.uid===authority.dedicatedAdminUid&&!c.signal.aborted)};let held=false;try{if(!await owner())return res.status(403).json({error:'Access denied.'});if(req.body.schema==='ourstudio.source-leaf-candidate.v2'&&req.body.ownerScope!==createHash('sha256').update(authority.dedicatedAdminUid!).digest('hex'))return res.status(403).json({error:'Candidate owner scope denied.'});if(leafBusy||diagnosticBusy||Date.now()-lastLeaf<10000)return res.status(429).json({error:'Compiler busy.'});leafBusy=true;held=true;lastLeaf=Date.now();const receipt=await qualifyLeaves(req.body,c.signal);if(!await owner())return res.status(403).json({error:'Access denied.'});if(!validLeafCompileReceipt(receipt)||receipt.revision!==req.body.revision||receipt.tree!==req.body.tree||receipt.candidateDigest!==createHash('sha256').update(leafCandidateIdentity(req.body)).digest('hex'))return res.status(409).json({error:'Exact candidate could not be qualified. No source changed.'});return res.json(receipt)}catch{return res.status(503).json({error:'Leaf compiler unavailable.'})}finally{if(held)leafBusy=false;res.off('close',closed)}})
 if(qualifyModule)app.post('/api/admin/source-ci/qualify-module',express.json({limit:'64kb',strict:true}),async(req,res)=>{await handleModuleCreation(req,res,authority,qualifyModule,()=>{if(leafBusy||diagnosticBusy||Date.now()-lastLeaf<10000)return false;leafBusy=true;lastLeaf=Date.now();return true},()=>{leafBusy=false})})
 app.use('/api/admin',createAdminRouter({mode:authority.mode,dedicatedAdminUid:authority.dedicatedAdminUid,authenticate:authority.authenticate,readPlatformEvidence:async()=>[],ownerCi:authority.ownerCi}));app.use((_req,res)=>res.status(404).end());return app
}
/** Private local file reservation only. Single process lock; uncertain crash is fail-closed, never auto-retry. */
export function createLocalCiReservationStore(directory:string):{store:PrivateAdminStore;recentCandidatePointers:(uid:string)=>Promise<RecentCandidatePointer[]>;close:()=>void}{
 const root=realpathSync(directory),stat=lstatSync(directory);if(!stat.isDirectory()||stat.isSymbolicLink()||(stat.mode&0o077)!==0||stat.uid!==process.getuid?.()||realpathSync(root)!==root)throw Error('Private local CI state directory required.')
 const path=join(root,'source-ci-jobs.json'),lock=join(root,'source-ci-runner.lock'),fd=openSync(lock,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);closeSync(fd)
 const valid=(p:string)=>/^local-owner-ci\/sourceCiJobs\/[a-f0-9]{64}$/.test(p)
 let closed=false,chain=Promise.resolve();const read=()=>{if(!existsSync(path))return {} as Record<string,PrivateDocument>;const s=lstatSync(path);if(!s.isFile()||s.isSymbolicLink()||(s.mode&0o077)!==0||s.uid!==process.getuid?.()||s.size>1_000_000)throw Error('Private local CI reservation invalid.');const value=JSON.parse(readFileSync(path,'utf8'));if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!valid(k)))throw Error('Private local CI reservation invalid.');return value as Record<string,PrivateDocument>}
 const save=(value:Record<string,PrivateDocument>)=>{const serialized=JSON.stringify(value);if(Buffer.byteLength(serialized)>1_000_000)throw Error('Local CI reservation capacity reached.');const tmp=join(root,'source-ci-'+randomBytes(16).toString('hex')+'.tmp'),f=openSync(tmp,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);try{writeFileSync(f,serialized);fsyncSync(f)}finally{closeSync(f)}renameSync(tmp,path);const dir=openSync(root,constants.O_RDONLY);try{fsyncSync(dir)}finally{closeSync(dir)}}
 const scope=(p:string)=>{if(closed||!valid(p))throw Error('Local CI reservation scope denied.')}
 return {async recentCandidatePointers(uid){if(closed||!uid||uid.length>128)throw Error('Local CI owner scope denied.');await chain;return recentOwnerCandidatePointers(read(),uid)},store:{async get(p){scope(p);await chain;return read()[p]??null},transaction<T>(fn:(tx:PrivateTransaction)=>Promise<T>){const job=chain.then(async()=>{if(closed)throw Error('Local CI reservation closed.');const value=read();let changed=false;const result=await fn({async get(p){scope(p);return value[p]??null},set(p,v){scope(p);value[p]=v;changed=true},create(p,v){scope(p);if(value[p])throw Error('Local CI reservation already exists.');value[p]=v;changed=true}});if(changed)save(value);return result});chain=job.then(()=>undefined,()=>undefined);return job}},close(){closed=true;unlinkSync(lock)}}
}

export type RecentCandidatePointer={base:string;requestId:string}
export function recentOwnerCandidatePointers(value:Record<string,PrivateDocument>,uid:string):RecentCandidatePointer[]{
 const ownerKey=createHash('sha256').update(uid).digest('hex'),out:RecentCandidatePointer[]=[]
 // JSON reservation keys are created once, so reverse insertion order is newest first.
 for(const [path,r] of Object.entries(value).reverse()){
  if(out.length===10)break
  if(!r||r.ownerKey!==ownerKey||r.candidateBranch!==true||typeof r.base!=='string'||!/^[a-f0-9]{40}$/.test(r.base)||typeof r.requestId!=='string'||!/^[a-f0-9]{64}$/.test(r.requestId)||path!=='local-owner-ci/sourceCiJobs/'+r.requestId||!['reserved','accepted-not-confirmed','unknown'].includes(String(r.state)))continue
  out.push({base:r.base,requestId:r.requestId})
 }
 return out
}
export async function independentlyReadRecentCandidates(pointers:RecentCandidatePointer[],status:(base:string,requestId:string)=>Promise<OwnerCiRun|null>,current:()=>boolean){
 const out:OwnerCiRun[]=[]
 for(const p of pointers.slice(0,10)){if(!current())break
  try{const r=await status(p.base,p.requestId);if(current()&&r?.state==='candidate-branch-verified'&&r.base===p.base&&r.requestId===p.requestId&&r.candidateBranch===true)out.push(r)}catch{/* No verified receipt when provider evidence fails. */}
 }
 return out
}
