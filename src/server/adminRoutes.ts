import express from 'express'
import type {OwnerCiPort} from './githubOwnerCi.ts'
import {validOwnerCiDispatchRequest} from '../ownerSourceCi.ts'
import {validOwnerSourcePublishRequest} from '../ownerSourcePublish.ts'
import {randomUUID} from 'node:crypto'
import type {createNativeNeoLeaf,NativeNeoReceipt} from './nativeNeoLeaf.ts'
import {adminQuestion,makeAdminManifest} from '../adminHealthContract.ts'
import type {AdminWorkQueue,QueueView} from './adminWorkQueue.ts'
import type {EngineeringReader} from './engineeringInventory.ts'
import type {SourceDeviceAuthority} from './nativeSourceDevice.ts'
import type {SourcePromotionPort} from './sourcePromotion.ts'
import type {AnyProtectedSourcePort} from './protectedGitSource.ts'
import {planDojoSourceLeaf} from './dojoSourceRunner.ts'
import {planUnresolvedImport} from './dojoImportRepair.ts'
import {validImportRepairRequest,validImportRepairJobRequest} from '../dojoImportRepairContract.ts'
import {runImportRepairJob} from './dojoImportRepairJob.ts'
import {allowedSystemSource,gitHash,validSourceChange,readSystemProject} from '../protectedSystemProject.ts'
/** Installed only by a separately qualified identity verifier. Never infer super-admin from email or browser state. */
export type AdminAuthority={
 mode:'fixture'|'runtime'
 dedicatedAdminUid:string
 authenticate(token:string):Promise<{uid:string;verified:boolean;platformAdmin:boolean}|null>
 readPlatformEvidence():Promise<unknown>
 engineeringSnapshot?:EngineeringReader
 ownerCi?:OwnerCiPort
 /** Explicit operator-installed local native leaf; never configured in hosted authority. */
 nativeNeo?:{leaf:ReturnType<typeof createNativeNeoLeaf>;revision:string}
 /** A real provider validates an enrolled, unexpired device session bound to this exact user.
  * Never infer this from a browser flag, email, Firebase sign-in alone, or claimed device ID. */
 protectedSource?:{port:AnyProtectedSourcePort;device?:SourceDeviceAuthority;promotion?:SourcePromotionPort;automaticImportRepair?:true;verifyDeviceSession(token:string,uid:string):Promise<{uid:string;verified:true;enrolled:true;expiresAt:number}|null>}
 workQueue?:AdminWorkQueue|{read():Promise<QueueView>;add(task:string):Promise<QueueView>}
}
export function createAdminRouter(authority?:AdminAuthority){
 const router=express.Router()
 router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next()})
 // The production default mounts this deny-only boundary. No privileged runtime or UID is configured.
 router.use(async(req,res,next)=>{
  const auth=req.get('authorization')??''
  if(!auth.startsWith('Bearer ')||auth.length>8192)return res.status(401).json({error:'Authentication required.'})
  if(!authority||!authority.dedicatedAdminUid)return res.status(503).json({error:'Private administration unavailable.'})
  try{
   const identity=await authority.authenticate(auth.slice(7))
   if(!identity?.verified)return res.status(401).json({error:'Authentication required.'})
   if(identity.uid!==authority.dedicatedAdminUid||identity.platformAdmin!==true)return res.status(403).json({error:'Access denied.'})
   res.locals.adminUid=identity.uid
   next()
  }catch{return res.status(503).json({error:'Private administration unavailable.'})}
 })
 router.get('/session',(_req,res)=>res.json({authorized:true}))
 // Already authenticated dedicated owner; no native device branch or user-selected GitHub target.
 router.get('/source-ci',async(_req,res)=>{try{const base=await authority?.ownerCi?.base();return base?res.json({enabled:true,base}):res.status(503).json({enabled:false})}catch{return res.status(503).json({enabled:false})}})
 router.post('/source-ci',express.json({limit:'1kb'}),async(req,res)=>{if(!validOwnerCiDispatchRequest(req.body))return res.status(400).json({error:'Exact supported source recipe and base required.'});if(!authority?.ownerCi)return res.status(503).json({error:'Automatic source verification is not connected.'});const uid=res.locals.adminUid as string,token=req.get('authorization')!.slice(7),recheck=async()=>{const i=await authority.authenticate(token);return Boolean(i?.verified&&i.platformAdmin&&i.uid===uid)};try{const result=await authority.ownerCi.dispatch(req.body,recheck);return result?res.status(202).json(result):res.status(409).json({error:'Source base changed or authority unavailable.'})}catch{return res.status(503).json({error:'Dispatch could not be confirmed. Check the existing request; do not retry automatically.'})}})
 router.get('/source-ci/run',async(req,res)=>{const {base,requestId}=req.query;if(!gitHash(base)||typeof requestId!=='string'||!/^[a-f0-9]{64}$/.test(requestId))return res.status(400).json({error:'Exact source request required.'});try{const result=await authority?.ownerCi?.status(base,requestId);return result?res.json(result):res.status(404).json({error:'Source request unavailable.'})}catch{return res.status(503).json({error:'Source run unavailable.'})}})
 router.post('/source-ci/publish',express.json({limit:'1kb',strict:true}),async(req,res)=>{
  if(!validOwnerSourcePublishRequest(req.body))return res.status(400).json({error:'Explicit exact source candidate publication required.'})
  if(!authority?.ownerCi?.publish)return res.status(503).json({error:'Source publication not connected.'})
  const uid=res.locals.adminUid as string,token=req.get('authorization')!.slice(7),recheck=async()=>{const i=await authority.authenticate(token);return Boolean(i?.verified&&i.platformAdmin&&i.uid===uid)}
  try{const result=await authority.ownerCi.publish(req.body,recheck);return result?res.status(202).json(result):res.status(409).json({error:'Candidate, current main, or owner authority changed.'})}catch{return res.status(503).json({error:'Source publish dispatch not confirmed. Check existing request; do not retry automatically.'})}
 })
 router.get('/source-ci/publish',async(req,res)=>{const pid=req.query.publishId;if(typeof pid!=='string'||!/^[a-f0-9]{64}$/.test(pid))return res.status(400).json({error:'Exact source publication receipt required.'});try{const result=await authority?.ownerCi?.publishStatus?.(pid);return result?res.json(result):res.status(404).json({error:'Source publication unavailable.'})}catch{return res.status(503).json({error:'Source publication readback unavailable.'})}})
 // Native compute is separately registered and requires an owner-authenticated, exact
 // foreground local request. No source path, credentials or source write is exposed.
 router.get('/native-neo/teacher/status',(req,res)=>{
  const native=authority?.nativeNeo,host=req.get('host'),local=req.socket.remoteAddress==='127.0.0.1'&&(host==='127.0.0.1:'+req.socket.localPort||host==='localhost:'+req.socket.localPort)
  return native&&authority?.mode==='runtime'&&local?res.json({available:true,revision:native.revision}):res.status(404).json({error:'Native Neo unavailable.'})
 })
 router.post('/native-neo/teacher',express.json({limit:'1kb',strict:true}),async(req,res)=>{
  const native=authority?.nativeNeo,b=req.body,uid=res.locals.adminUid as string,token=req.get('authorization')!.slice(7)
  const host=req.get('host'),local=req.socket.remoteAddress==='127.0.0.1'&&(host==='127.0.0.1:'+req.socket.localPort||host==='localhost:'+req.socket.localPort)
  if(!native||authority?.mode!=='runtime'||!local)return res.status(404).json({error:'Native Neo unavailable.'})
  if(!b||Object.keys(b).sort().join(',')!=='explicit,revision,state'||b.explicit!==true||b.revision!==native.revision||!Array.isArray(b.state)||b.state.length!==6||b.state.some((n:unknown)=>typeof n!=='number'||!Number.isFinite(n)||n<0||n>1))return res.status(400).json({error:'Exact local measured-state proposal required.'})
  const controller=new AbortController();const close=()=>controller.abort();res.once('close',close)
  try{const check=async()=>{const i=await authority.authenticate(token);return Boolean(i?.verified&&i.uid===uid&&i.platformAdmin&&!controller.signal.aborted)}
   if(!await check())return res.status(403).json({error:'Access denied.'})
   const receipt=await native.leaf.run({taskId:'training:axiom:teacher-plan',leafId:'neo:canonical-teacher-plan',attemptId:randomUUID(),sourceRevision:native.revision},{kind:'canonical-teacher-plan',state:b.state},{signal:controller.signal,isCurrent:()=>!controller.signal.aborted})
   if(!await check())return res.status(403).json({error:'Access denied.'})
   return res.json(receipt)
  }catch{return res.status(409).json({error:'Native Neo proposal unavailable; nothing applied.'})}
  finally{res.off('close',close)}
 })

 router.get('/device/status',async(req,res)=>{const device=authority?.protectedSource?.device;if(!device)return res.status(503).json({error:'Native device session unavailable.'});try{const uid=res.locals.adminUid as string,session=await device.verifyDeviceSession(req.get('authorization')!.slice(7),uid);return res.json({enrolled:true,authorized:Boolean(session),...(session?{expiresAt:session.expiresAt}:{})})}catch{return res.status(503).json({error:'Native device session unavailable.'})}})
 router.post('/device/authorize',async(req,res)=>{const device=authority?.protectedSource?.device;if(!device)return res.status(503).json({error:'Native device session unavailable.'});try{const uid=res.locals.adminUid as string,token=req.get('authorization')!.slice(7),session=await device.authorize(token,uid),identity=await authority!.authenticate(token);if(!session||!identity?.verified||identity.uid!==uid||!identity.platformAdmin){device.revoke();return res.status(403).json({error:'Native device authorization denied.'})}return res.json({enrolled:true,authorized:true,expiresAt:session.expiresAt})}catch{device.revoke();return res.status(503).json({error:'Native device session unavailable.'})}})
 router.post('/device/revoke',(_req,res)=>{const device=authority?.protectedSource?.device;if(!device)return res.status(503).json({error:'Native device session unavailable.'});device.revoke();return res.json({authorized:false})})
 function deviceAllowed(d:Awaited<ReturnType<NonNullable<AdminAuthority['protectedSource']>['verifyDeviceSession']>>,uid:string){return Boolean(d&&d.uid===uid&&d.verified===true&&d.enrolled===true&&Number.isFinite(d.expiresAt)&&d.expiresAt>Date.now())}
 // System project is not an ordinary draft. There is no deletion route, no client-created record,
 // no arbitrary Git operation and no promotion capability. Fail closed when provisioning is absent.
 router.use('/system-project',async(req,res,next)=>{
  const source=authority?.protectedSource;if(!source)return res.status(404).json({error:'Not available.'})
  try{const uid=res.locals.adminUid as string;if(!deviceAllowed(await source.verifyDeviceSession(req.get('authorization')!.slice(7),uid),uid))return res.status(403).json({error:'Access denied.'});next()}catch{return res.status(503).json({error:'Protected source unavailable.'})}
 })
 router.get('/system-project',async(_req,res)=>{try{const project=readSystemProject(await authority!.protectedSource!.port.project());if(!project||project.mode!==authority!.mode)throw Error('Invalid source project.');res.json(project)}catch{res.status(503).json({error:'Protected source unavailable.'})}})
 router.get('/system-project/file',async(req,res)=>{
  const revision=req.query.revision,path=req.query.path;if(!gitHash(revision)||!allowedSystemSource(path))return res.status(400).json({error:'Invalid source reference.'})
  try{const f=await authority!.protectedSource!.port.file(revision,path);return f?res.json(f):res.status(409).json({error:'Source revision or file unavailable.'})}catch{return res.status(503).json({error:'Protected source unavailable.'})}
 })
 // Explicit one-request orchestration remains off unless the operator installs
 // this capability with the existing exact repo-write and device authority.
 router.get('/system-project/repair-job',async(req,res)=>{try{const source=authority!.protectedSource!,uid=res.locals.adminUid as string;if(source.automaticImportRepair!==true||!source.promotion||!('readStaged' in source.port)||typeof source.port.readStaged!=='function')return res.json({enabled:false});return res.json({enabled:await source.promotion.canPush(uid,(await source.port.project()).revision)})}catch{return res.json({enabled:false})}})
 router.post('/system-project/repair-job',express.json({limit:'2kb'}),async(req,res)=>{const body=req.body;if(!validImportRepairJobRequest(body))return res.status(400).json({error:'Explicit approval for one scoped compiler repair and verified candidate branch is required.'})
  const source=authority!.protectedSource!,uid=res.locals.adminUid as string,token=req.get('authorization')!.slice(7);if(source.automaticImportRepair!==true||!source.promotion||!('readStaged' in source.port)||typeof source.port.readStaged!=='function')return res.status(503).json({error:'Automatic scoped source promotion is not provisioned.'})
  const current=async()=>{const identity=await authority!.authenticate(token);return Boolean(identity?.verified&&identity.uid===uid&&identity.platformAdmin&&deviceAllowed(await source.verifyDeviceSession(token,uid),uid))}
  try{if(!await current())return res.status(403).json({error:'Access denied.'});const queue=authority?.workQueue;const begin=queue&&'beginSourceRepair' in queue?(binding:{dojoId:string;neoId:string})=>queue.beginSourceRepair(body,binding):undefined;const outcome=await runImportRepairJob(source.port,source.promotion,uid,body,current,begin);if(!await current())return res.status(403).json({error:'Access denied.'});return outcome.ok?res.json(outcome.result):res.status(409).json({error:outcome.reason})}catch{return res.status(503).json({error:'Scoped repair job unavailable. Do not automatically retry; source branch write may require readback.'})}
 })
 // Exact authenticated protected Dojo source chat. Never routes a normal site or guest into source execution.
 router.post('/system-project/dojo',express.json({limit:'32kb'}),async(req,res)=>{
  const body=req.body;if(body?.action==='repair-import'){
   if(!validImportRepairRequest(body))return res.status(400).json({error:'Select one tracked TypeScript file and ask Dojo to fix its unresolved import. Other repair types are not qualified.'})
   try{const source=authority!.protectedSource!,uid=res.locals.adminUid as string,token=req.get('authorization')!.slice(7);const current=async()=>{const identity=await authority!.authenticate(token);return Boolean(identity?.verified&&identity.uid===uid&&identity.platformAdmin&&deviceAllowed(await source.verifyDeviceSession(token,uid),uid))};if(!await current())return res.status(403).json({error:'Access denied.'});const planned=await planUnresolvedImport(source.port,uid,body);if(!await current())return res.status(403).json({error:'Access denied.'});return planned.ok?res.json(planned.result):res.status(409).json({error:planned.reason})}catch{return res.status(503).json({error:'Protected compiler diagnostic unavailable.'})}
  }
  if(!body||!validSourceChange(body.change)||!['prepare','stage'].includes(body.action)||Object.keys(body).sort().join(',')!==(body.action==='prepare'?'action,change':'action,change,receiptId')||(body.action==='stage'&&!/^[0-9a-f]{64}$/.test(body.receiptId)))return res.status(400).json({error:'Supply one exact source leaf for Dojo.'})
  try{const source=authority!.protectedSource!,uid=res.locals.adminUid as string,token=req.get('authorization')!.slice(7)
   const current=async()=>{const identity=await authority!.authenticate(token);return Boolean(identity?.verified&&identity.uid===uid&&identity.platformAdmin&&deviceAllowed(await source.verifyDeviceSession(token,uid),uid))}
   if(!await current())return res.status(403).json({error:'Access denied.'})
   let nativeVerification:NativeNeoReceipt|undefined
   const native=authority?.mode==='runtime'&&authority.nativeNeo?.revision===body.change.revision?authority.nativeNeo:undefined
   const controller=new AbortController(),close=()=>controller.abort();res.once('close',close)
   let result:Awaited<ReturnType<typeof planDojoSourceLeaf>>
   try{result=await planDojoSourceLeaf(source.port,uid,body.change,undefined,native?async input=>{
    nativeVerification=await native.leaf.run({taskId:input.jobId,leafId:'verify:native-exact-source-replacement',attemptId:randomUUID(),sourceRevision:body.change.revision},{kind:'exact-source-replacement',base:input.base,candidate:input.candidate,before:body.change.before,after:body.change.after,baseSha256:input.baseSha256,candidateSha256:input.candidateSha256},{signal:controller.signal,isCurrent:()=>!controller.signal.aborted})
    if(controller.signal.aborted)throw Error('Cancelled native verification')
   }:undefined)}finally{res.off('close',close)}
   if(!result)return res.status(409).json({error:'Exact Neo source or module compile leaf unavailable. Source unchanged.'})
   if(!await current())return res.status(403).json({error:'Access denied.'})
   if(body.action==='prepare')return res.json(nativeVerification?{...result,nativeVerification}:result)
   if(result.id!==body.receiptId)return res.status(409).json({error:'Source receipt changed; review again.'})
   const proposal=await source.port.stage(uid,body.change,result);return proposal&&proposal.candidateSha256===result.afterSha256?res.json({result,proposal,...(nativeVerification?{nativeVerification}:{})}):res.status(409).json({error:'Source proposal readback unavailable.'})
  }catch{return res.status(503).json({error:'Protected Neo source execution unavailable.'})}
 })
 // Owner-only whole-project source qualification and explicitly approved branch promotion.
 router.post('/system-project/qualify',express.json({limit:'2kb'}),async(req,res)=>{
  const source=authority!.protectedSource!,uid=res.locals.adminUid as string,token=req.get('authorization')!.slice(7)
  if(!req.body||Object.keys(req.body).join(',')!=='proposalId'||typeof req.body.proposalId!=='string'||!/^[a-f0-9]{64}$/.test(req.body.proposalId))return res.status(400).json({error:'Exact staged proposal required.'})
  if(!source.promotion)return res.status(503).json({error:'Whole-project isolated compiler unavailable.'})
  try{const identity=await authority!.authenticate(token);if(!identity?.verified||identity.uid!==uid||!identity.platformAdmin||!deviceAllowed(await source.verifyDeviceSession(token,uid),uid))return res.status(403).json({error:'Access denied.'})
   const result=await source.promotion.qualify(uid,req.body.proposalId);if(!result)return res.status(409).json({error:'Exact isolated whole-project typecheck, tests or build did not qualify. Source and release unchanged.'})
   const current=await authority!.authenticate(token);if(!current?.verified||current.uid!==uid||!current.platformAdmin||!deviceAllowed(await source.verifyDeviceSession(token,uid),uid))return res.status(403).json({error:'Access denied.'})
   return res.json(result)
  }catch{return res.status(503).json({error:'Whole-project isolated compiler unavailable.'})}
 })
 router.post('/system-project/push',express.json({limit:'2kb'}),async(req,res)=>{
  const source=authority!.protectedSource!,uid=res.locals.adminUid as string,token=req.get('authorization')!.slice(7)
  if(!req.body||Object.keys(req.body).sort().join(',')!=='explicit,qualificationId'||req.body.explicit!==true||typeof req.body.qualificationId!=='string'||!/^[a-f0-9]{64}$/.test(req.body.qualificationId))return res.status(400).json({error:'Explicit approval of exact checked branch required.'})
  if(!source.promotion)return res.status(503).json({error:'Scoped GitHub source write authority unavailable.'})
  try{const recheck=async()=>{const identity=await authority!.authenticate(token);return Boolean(identity?.verified&&identity.uid===uid&&identity.platformAdmin&&deviceAllowed(await source.verifyDeviceSession(token,uid),uid))};if(!await recheck())return res.status(403).json({error:'Access denied.'})
   const result=await source.promotion.push(uid,req.body.qualificationId,true,recheck);if(!result)return res.status(409).json({error:'Exact checked candidate or active scoped GitHub write grant unavailable. Main unchanged.'})
   return res.json(result)
  }catch{return res.status(503).json({error:'Scoped GitHub source write authority unavailable.'})}
 })
 router.post('/system-project/proposals',express.json({limit:'32kb'}),async(req,res)=>{
  if(!validSourceChange(req.body))return res.status(400).json({error:'Supply one nonempty, exact literal source change.'})
  try{const source=authority!.protectedSource!,uid=res.locals.adminUid as string;
   // Recheck immediately before the durable write, not merely before parsing.
   const identity=await authority!.authenticate(req.get('authorization')!.slice(7));if(!identity?.verified||identity.uid!==uid||!identity.platformAdmin||!deviceAllowed(await source.verifyDeviceSession(req.get('authorization')!.slice(7),uid),uid))return res.status(403).json({error:'Access denied.'})
   const receipt=await source.port.stage(uid,req.body);return receipt?res.json(receipt):res.status(409).json({error:'Source changed or literal was not unique. Refresh and review.'})
  }catch{return res.status(503).json({error:'Protected source unavailable.'})}
 })
 router.get('/work-queue/status',(_req,res)=>authority?.workQueue?res.json({available:true}):res.status(503).json({error:'Private work queue unavailable.'}))
 router.get('/work-queue',async(_req,res)=>{if(!authority?.workQueue)return res.status(503).json({error:'Private work queue unavailable.'});try{return res.json(await authority.workQueue.read())}catch{return res.status(503).json({error:'Private work queue unavailable.'})}})
 router.post('/work-queue/tasks',express.json({limit:'3kb'}),async(req,res)=>{if(!authority?.workQueue)return res.status(503).json({error:'Private work queue unavailable.'});const b=req.body;if(!b||Object.keys(b).length!==1||typeof b.task!=='string'||!b.task.trim()||b.task.length>500||/[\x00-\x1f]/.test(b.task))return res.status(400).json({error:'Enter a task of 1–500 characters.'});try{return res.json(await authority.workQueue.add(b.task))}catch{return res.status(409).json({error:'Task could not be saved or verified.'})}})
 const getManifest=async()=>makeAdminManifest(await authority!.readPlatformEvidence(),authority!.mode)
 router.get('/graph',async(_req,res)=>{try{res.json(await getManifest())}catch{res.status(503).json({error:'Platform evidence unavailable.'})}})
 // Optional owner-provisioned snapshot. No default data, no file path from requests.
 router.get('/engineering',(_req,res)=>{if(!authority?.engineeringSnapshot)return res.status(503).json({error:'Private engineering evidence unavailable.'});try{return res.json(authority.engineeringSnapshot.overview())}catch{return res.status(503).json({error:'Private engineering evidence unavailable.'})}})
 router.get('/engineering/module/:index',(req,res)=>{if(!authority?.engineeringSnapshot)return res.status(503).json({error:'Private engineering evidence unavailable.'});if(!/^(?:0|[1-9][0-9]{0,3})$/.test(req.params.index))return res.status(404).json({error:'Not available.'});try{const m=authority.engineeringSnapshot.module(Number(req.params.index));return m?res.json(m):res.status(404).json({error:'Not available.'})}catch{return res.status(503).json({error:'Private engineering evidence unavailable.'})}})
 router.post('/chat',express.json({limit:'2kb'}),async(req,res)=>{
  const body=req.body
  if(!body||Object.keys(body).length!==1||typeof body.question!=='string'||body.question.trim().length===0||body.question.length>256)return res.status(400).json({error:'Enter a short platform status question.'})
  try{const text=body.question.trim().replace(/^\s*dojo[, :]+/i,'').replace(/^(?:please\s+|can you\s+|could you\s+|i want you to\s+|i need you to\s+)/i,'');const task=/^(?:add (?:an? )?(?:improvement|task)(?: to (?:ourstudio )?(?:improvements|graph))?[: ]+)(.+)$/i.exec(text)?.[1]??(/^(?:fix|repair|audit|improve|build|add|update|check|make|create|change|wire|connect|implement|test|teach|inspect|remove)\b/i.test(text)&&!/^(?:check|audit)\s+(?:platform|compiler|release|hosting)\s+status/i.test(text)?text:null);if(task&&/^fix\s+(?:(?:the\s+|this\s+)?unresolved\s+import)[.!?]?$/i.test(task.trim()))return res.json({reply:'Select the affected tracked TypeScript file in Protected source, then ask Dojo to fix the unresolved import. Use Repair, compile and open candidate PR only if your device and repository-write authorization are ready. Its verified job receipt will appear in the private Improvements queue when the local queue is installed.',nodes:[]});if(task){if(!authority?.workQueue)return res.status(503).json({error:'Private improvement queue unavailable.'});const result=await authority.workQueue.add(task);const added=result.nodes.filter(n=>n.label===task.trim()).at(-1);if(!added)return res.status(409).json({error:'Private improvement task was not retained.'});const checked=result.nodes.some(n=>n.id===added.id+'.1'&&n.status==='verified'&&n.receipt);return res.json({reply:checked?'Added to OurStudio Improvements. Neo checked the task dependency structure; source execution and outcome checks remain pending.':'Added to OurStudio Improvements. Dependency execution is still pending.',nodes:[],queueChanged:true})}res.json(adminQuestion(await getManifest(),body.question))}catch{res.status(503).json({error:'Platform evidence unavailable.'})}
 })
 router.use((_req,res)=>res.status(404).json({error:'Not available.'}))
 return router
}
