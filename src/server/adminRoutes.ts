import express from 'express'
import {adminQuestion,makeAdminManifest} from '../adminHealthContract.ts'
import type {EngineeringReader} from './engineeringInventory.ts'
import type {SourceDeviceAuthority} from './nativeSourceDevice.ts'
import type {SourcePromotionPort} from './sourcePromotion.ts'
import type {ProtectedSourcePort} from './protectedGitSource.ts'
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
 /** A real provider validates an enrolled, unexpired device session bound to this exact user.
  * Never infer this from a browser flag, email, Firebase sign-in alone, or claimed device ID. */
 protectedSource?:{port:ProtectedSourcePort;device?:SourceDeviceAuthority;promotion?:SourcePromotionPort;automaticImportRepair?:true;verifyDeviceSession(token:string,uid:string):Promise<{uid:string;verified:true;enrolled:true;expiresAt:number}|null>}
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
 router.get('/system-project',(_req,res)=>{try{const project=readSystemProject(authority!.protectedSource!.port.project());if(!project||project.mode!==authority!.mode)throw Error('Invalid source project.');res.json(project)}catch{res.status(503).json({error:'Protected source unavailable.'})}})
 router.get('/system-project/file',(req,res)=>{
  const revision=req.query.revision,path=req.query.path;if(!gitHash(revision)||!allowedSystemSource(path))return res.status(400).json({error:'Invalid source reference.'})
  try{const f=authority!.protectedSource!.port.file(revision,path);return f?res.json(f):res.status(409).json({error:'Source revision or file unavailable.'})}catch{return res.status(503).json({error:'Protected source unavailable.'})}
 })
 // Explicit one-request orchestration remains off unless the operator installs
 // this capability with the existing exact repo-write and device authority.
 router.get('/system-project/repair-job',async(req,res)=>{try{const source=authority!.protectedSource!,uid=res.locals.adminUid as string;if(source.automaticImportRepair!==true||!source.promotion)return res.json({enabled:false});return res.json({enabled:await source.promotion.canPush(uid,source.port.project().revision)})}catch{return res.json({enabled:false})}})
 router.post('/system-project/repair-job',express.json({limit:'2kb'}),async(req,res)=>{const body=req.body;if(!validImportRepairJobRequest(body))return res.status(400).json({error:'Explicit approval for one scoped compiler repair and verified candidate branch is required.'})
  const source=authority!.protectedSource!,uid=res.locals.adminUid as string,token=req.get('authorization')!.slice(7);if(source.automaticImportRepair!==true||!source.promotion)return res.status(503).json({error:'Automatic scoped source promotion is not provisioned.'})
  const current=async()=>{const identity=await authority!.authenticate(token);return Boolean(identity?.verified&&identity.uid===uid&&identity.platformAdmin&&deviceAllowed(await source.verifyDeviceSession(token,uid),uid))}
  try{if(!await current())return res.status(403).json({error:'Access denied.'});const outcome=await runImportRepairJob(source.port,source.promotion,uid,body,current);if(!await current())return res.status(403).json({error:'Access denied.'});return outcome.ok?res.json(outcome.result):res.status(409).json({error:outcome.reason})}catch{return res.status(503).json({error:'Scoped repair job unavailable. Do not automatically retry; source branch write may require readback.'})}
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
   const result=await planDojoSourceLeaf(source.port,uid,body.change);if(!result)return res.status(409).json({error:'Exact Neo source or module compile leaf unavailable. Source unchanged.'})
   if(!await current())return res.status(403).json({error:'Access denied.'})
   if(body.action==='prepare')return res.json(result)
   if(result.id!==body.receiptId)return res.status(409).json({error:'Source receipt changed; review again.'})
   const proposal=source.port.stage(uid,body.change,result);return proposal&&proposal.candidateSha256===result.afterSha256?res.json({result,proposal}):res.status(409).json({error:'Source proposal readback unavailable.'})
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
   const receipt=source.port.stage(uid,req.body);return receipt?res.json(receipt):res.status(409).json({error:'Source changed or literal was not unique. Refresh and review.'})
  }catch{return res.status(503).json({error:'Protected source unavailable.'})}
 })
 const getManifest=async()=>makeAdminManifest(await authority!.readPlatformEvidence(),authority!.mode)
 router.get('/graph',async(_req,res)=>{try{res.json(await getManifest())}catch{res.status(503).json({error:'Platform evidence unavailable.'})}})
 // Optional owner-provisioned snapshot. No default data, no file path from requests.
 router.get('/engineering',(_req,res)=>{if(!authority?.engineeringSnapshot)return res.status(503).json({error:'Private engineering evidence unavailable.'});try{return res.json(authority.engineeringSnapshot.overview())}catch{return res.status(503).json({error:'Private engineering evidence unavailable.'})}})
 router.get('/engineering/module/:index',(req,res)=>{if(!authority?.engineeringSnapshot)return res.status(503).json({error:'Private engineering evidence unavailable.'});if(!/^(?:0|[1-9][0-9]{0,3})$/.test(req.params.index))return res.status(404).json({error:'Not available.'});try{const m=authority.engineeringSnapshot.module(Number(req.params.index));return m?res.json(m):res.status(404).json({error:'Not available.'})}catch{return res.status(503).json({error:'Private engineering evidence unavailable.'})}})
 router.post('/chat',express.json({limit:'2kb'}),async(req,res)=>{
  const body=req.body
  if(!body||Object.keys(body).length!==1||typeof body.question!=='string'||body.question.trim().length===0||body.question.length>256)return res.status(400).json({error:'Enter a short platform status question.'})
  try{res.json(adminQuestion(await getManifest(),body.question))}catch{res.status(503).json({error:'Platform evidence unavailable.'})}
 })
 router.use((_req,res)=>res.status(404).json({error:'Not available.'}))
 return router
}
