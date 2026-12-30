import {createHash} from 'node:crypto'
import {readFileSync,lstatSync,openSync,closeSync} from 'node:fs'
import {dirname,isAbsolute} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {verifyWebsiteAction} from '../../website-verifier.mjs'
import {runAdvisoryPlan} from './advisoryPlanner.ts'
import {createLocalBuildPlan,compileApprovedGraph} from '../graphSiteCompiler.ts'
import type {LocalBuildPlan,LocalBuildReceipt,GraphCompileResult} from '../graphSiteCompiler.ts'
import type {Site} from '../builderData.ts'
import express from 'express'
const PIN='6d0d91a65a46d683e92a42c25fee9ea9098364a9',AXIOM='c2cbb6109e4cbb66a634839ea9ac7df28638344c'
const WORKER_SHA='78f818ff2207980df6042dedba33d86fe7bd5bc2e1b266a1c42a586ccd7004de',VERIFIER_SHA='281f35767386bca7cd9b9d1eb6476d9bccf875247671e98aa5927e0b20b7284f'
const PINS={'../plannerContract.ts':'d939d90f31ef831d6a27a1f102b8ffee22c5f58c','./advisoryPlanner.ts':'2cae05e91608684f0216a4e1c4b1c4f674182a97','./axiom/plan.mjs':'8a8cc594812141a3898c90b6dbae5e2450cc3cf5','./axiom/saved-templates.json':'6940db66473403293446258354f2ae509c8acb8b','../graphSiteCompiler.ts':'4e00bf944de9683c1daef0db2262b6c15cabed81'}
const eq=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
const sha=(x:unknown)=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
function need(value:unknown,msg='invalid scope or evidence'):asserts value{if(!value)throw Error(msg)}
const exact=(v:unknown,k:string[]):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(n=>Object.hasOwn(v,n))
const hash=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
type Op='build'|'repair'
export type StagingIdentity={uid:string,verified:true,audience:string}
export type StagingSnapshot={projectId:string,ownerId:string,revision:string,index:number,site:Site,plan:LocalBuildPlan,receipt?:LocalBuildReceipt}
export type ApprovedTarget={purpose:'bounded-private-website-local-qualification',audience:string,ownerId:string,projectId:string,siteId:string,dojoId:string,neoId:string}
export interface TrustedWebsiteStagingTransport{
 // Injected only by an explicitly approved local fixture host. Future real Admin SDK adapter must verify revoked ID tokens,
 // issuer/audience and current private Firestore manifest/snapshot readback; no client-supplied identity/graph accepted.
 verifyIdentity(token:string):Promise<StagingIdentity|null>
 readCurrent(ownerId:string,projectId:string):Promise<StagingSnapshot|null>
 // Existing pinned SitePairRegistry session scope, supplied by trusted local host.
 verifyPair(ownerId:string,siteId:string,dojoId:string,neoId:string):boolean
}
export type StagingRequest={projectId:string,revision:string,index:number,planSeal:string,requestId:string,operation:Op,leaf:'about-body'|'footer-tagline'|null,explicit:true}
const valid=(v:unknown):v is StagingRequest=>exact(v,['projectId','revision','index','planSeal','requestId','operation','leaf','explicit'])&&typeof v.projectId==='string'&&/^proj-[a-z0-9-]{4,80}$/.test(v.projectId)&&hash(v.revision)&&Number.isSafeInteger(v.index)&&Number(v.index)>=0&&hash(v.planSeal)&&typeof v.requestId==='string'&&/^[a-f0-9]{64}$/.test(v.requestId)&&v.explicit===true&&(v.operation==='build'&&v.leaf===null||v.operation==='repair'&&['about-body','footer-tagline'].includes(String(v.leaf)))
function pins(){
 for(const [p,h] of Object.entries(PINS)){const b=readFileSync(new URL(p,import.meta.url));need(createHash('sha1').update('blob '+b.length).update(Buffer.from([0])).update(b).digest('hex')===h,'source pin changed')}
 for(const [p,h] of [['../../website-worker.mjs',WORKER_SHA],['../../website-verifier.mjs',VERIFIER_SHA]])need(createHash('sha256').update(readFileSync(new URL(p,import.meta.url))).digest('hex')===h,'worker pin changed')
}
function runPinned(snapshot:StagingSnapshot,request:StagingRequest):GraphCompileResult{
 pins()
 const {plan,site,receipt}=snapshot
 const q={op:request.operation,plan,approval:{projectId:plan.projectId,baseVersion:plan.baseVersion,planSeal:plan.seal,explicit:true},site:request.operation==='build'?null:site,leaf:request.leaf,previous:request.operation==='build'?null:receipt}
 const body=JSON.stringify(q);need(Buffer.byteLength(body)<=131072,'bounded worker input exceeded')
 const child=spawnSync(process.execPath,['--experimental-strip-types',fileURLToPath(new URL('../../website-worker.mjs',import.meta.url))],{input:body,encoding:'utf8',timeout:15000,maxBuffer:262144,env:{PATH:'/usr/bin:/bin',LANG:'C.UTF-8'}})
 need(!child.error&&child.status===0,'bounded Neo worker failed')
 const out=JSON.parse(child.stdout)
 need(out.version==='axiom.neo.website-action.v1'&&out.op===q.op&&out.inputHash===sha(q)&&out.outputHash===sha(out.result)&&verifyWebsiteAction(q,out.result),'independent check failed');pins()
 return out.result
}
const unavailable={state:'unavailable',productionAuthorized:false,reason:'canonical_private_staging_approval_and_verified_authority_required'}
const blocked={state:'blocked',productionAuthorized:false}
export type LocalStagingConfiguration={explicitLocalQualification:true,target:ApprovedTarget,transport:TrustedWebsiteStagingTransport,statePath:string}
/** Production has no activation path: fixture config cannot be used by the production server even if passed deliberately.
 * New canonical staging approval and separately verified Firebase Admin transport are required before any real enablement. */
export function createPrivateDojoStagingRouter(config?:LocalStagingConfiguration){
 const router=express.Router();router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next()})
 if(!config||config.explicitLocalQualification!==true||config.target.purpose!=='bounded-private-website-local-qualification'||process.env.NODE_ENV==='production'){router.use((_req,res)=>res.status(503).json(unavailable));return {router,close:()=>{}}}
 const {target,transport,statePath}=config
 need(isAbsolute(statePath));const par=lstatSync(dirname(statePath));need(par.isDirectory()&&!par.isSymbolicLink()&&(par.mode&0o077)===0)
 try{const fd=openSync(statePath,'wx',0o600);closeSync(fd)}catch(e){if((e as NodeJS.ErrnoException).code!=='EEXIST')throw e}
 const st=lstatSync(statePath);need(st.isFile()&&!st.isSymbolicLink()&&(st.mode&0o077)===0)
 pins()
 const db=new DatabaseSync(statePath);db.exec('PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS jobs(owner TEXT NOT NULL,project TEXT NOT NULL,request TEXT NOT NULL,input TEXT NOT NULL,revision TEXT NOT NULL,state TEXT NOT NULL,output TEXT, PRIMARY KEY(owner,project,request)); CREATE UNIQUE INDEX IF NOT EXISTS one_active_revision ON jobs(owner,project,revision) WHERE state IN (\'running\',\'completed\');')
 router.use(async(req,res,next)=>{const a=req.get('authorization')??'';if(!a.startsWith('Bearer ')||a.length>8192||a.length<=7)return res.status(401).json(blocked)
  try{const identity=await transport.verifyIdentity(a.slice(7));if(!identity||identity.verified!==true||identity.uid!==target.ownerId||identity.audience!==target.audience)return res.status(403).json(blocked);need(transport.verifyPair(identity.uid,target.siteId,target.dojoId,target.neoId));res.locals.owner=identity.uid;next()}catch{return res.status(503).json(unavailable)}
 })
 router.get('/status',async(req,res)=>{if(req.query.projectId!==target.projectId)return res.status(403).json(blocked);try{const snapshot=await transport.readCurrent(res.locals.owner,target.projectId);need(snapshot&&snapshot.ownerId===res.locals.owner&&snapshot.projectId===target.projectId&&hash(snapshot.revision));return res.json({state:'available',scope:'local-qualification-fixture',projectId:target.projectId,revision:snapshot.revision,index:snapshot.index,planSeal:snapshot.plan.seal,productionAuthorized:false,operations:['build','repair']})}catch{return res.status(409).json(blocked)}})
 router.post('/execute',(req,res,next)=>{if(!req.is('application/json'))return res.status(415).json(blocked);express.json({limit:'4kb',strict:true})(req,res,err=>{if(err)return res.status(400).json(blocked);next()})},async(req,res)=>{
  const request:unknown=req.body;if(!valid(request)||request.projectId!==target.projectId)return res.status(400).json(blocked)
  const owner=res.locals.owner as string
  try{
   const snapshot=await transport.readCurrent(owner,request.projectId)
   need(snapshot&&snapshot.ownerId===owner&&snapshot.projectId===request.projectId&&snapshot.revision===request.revision&&snapshot.index===request.index&&snapshot.plan.seal===request.planSeal&&snapshot.plan.projectId===request.projectId&&['clinic','service','catalog'].includes(snapshot.plan.category),'stale or missing authoritative project')
   const advisory=runAdvisoryPlan(snapshot.plan.binding.input);need(advisory.stage==='planning-complete')
   const recomputed=await createLocalBuildPlan(snapshot.plan.projectId,snapshot.plan.baseVersion,advisory.evidence,snapshot.plan.binding);need(eq(recomputed,snapshot.plan),'authoritative plan changed')
   if(request.operation==='build')need(snapshot.index===snapshot.plan.baseVersion&&snapshot.site.buildPhase==='awaiting-clarification'&&!snapshot.receipt,'exact pending build required')
   else {
     need(snapshot.receipt?.planSeal===request.planSeal&&snapshot.site.sourceKind==='axiom.local-text-site.v1'&&snapshot.site.buildPhase==='compiled'&&typeof snapshot.site.textOverrides[request.leaf!]==='string'&&snapshot.site.textOverrides[request.leaf!].trim()==='','exact missing leaf required')
     const previous=await compileApprovedGraph(snapshot.plan,{projectId:snapshot.plan.projectId,baseVersion:snapshot.plan.baseVersion,planSeal:snapshot.plan.seal,explicit:true},snapshot.receipt)
     need(previous.metrics.reused===8&&eq(previous.receipt,snapshot.receipt),'saved verified receipt mismatch')
   }
   const input=sha([owner,target.siteId,target.dojoId,target.neoId,request,snapshot])
   const old=db.prepare('SELECT * FROM jobs WHERE owner=? AND project=? AND request=?').get(owner,target.projectId,request.requestId)
   if(old){need(old.input===input&&old.revision===request.revision,'request id collision');if(old.state!=='completed'||typeof old.output!=='string')return res.status(409).json(blocked);const saved=JSON.parse(old.output);const {receiptHash,...basis}=saved.receipt;need(receiptHash===sha(basis)&&basis.input===input&&basis.resultHash===sha(saved.result)&&basis.owner===owner&&basis.project===target.projectId&&basis.neoId===target.neoId&&basis.productionAuthorized===false,'stored result invalid');return res.json({...saved,replayed:true})}
   // Atomically reserve one exact revision. A crash leaves running and requires explicit operator review, never duplicate work.
   db.prepare('INSERT INTO jobs VALUES(?,?,?,?,?,?,NULL)').run(owner,target.projectId,request.requestId,input,request.revision,'running')
   try{
    const result=runPinned(snapshot,request)
    const again=await transport.readCurrent(owner,request.projectId);need(eq(again,snapshot),'revision changed during worker')
    need(transport.verifyPair(owner,target.siteId,target.dojoId,target.neoId),'pair changed')
    const basis={version:'ourstudio.private-dojo-staging.v1',owner,project:target.projectId,siteId:target.siteId,dojoId:target.dojoId,neoId:target.neoId,revision:request.revision,index:request.index,planSeal:request.planSeal,requestId:request.requestId,operation:request.operation,leaf:request.leaf,input,resultHash:sha(result),source:PIN,axiom:AXIOM,workerSha:WORKER_SHA,verifierSha:VERIFIER_SHA,productionAuthorized:false,independentlyVerified:true}
    const receipt={...basis,receiptHash:sha(basis)}
    const output={state:'completed',scope:'local-qualification-fixture',productionAuthorized:false,result,receipt,replayed:false}
    const update=db.prepare('UPDATE jobs SET state=?,output=? WHERE owner=? AND project=? AND request=? AND state=?').run('completed',JSON.stringify(output),owner,target.projectId,request.requestId,'running');need(update.changes===1)
    return res.json(output)
   }catch{db.prepare('UPDATE jobs SET state=? WHERE owner=? AND project=? AND request=? AND state=?').run('error',owner,target.projectId,request.requestId,'running');return res.status(422).json(blocked)}
  }catch{return res.status(409).json(blocked)}
 })
 router.use((_req,res)=>res.status(503).json(unavailable));return {router,close:()=>db.close()}
}
