import express,{type Router} from 'express'
import {randomUUID} from 'node:crypto'
import type {NativeNeoReceipt} from '../nativeNeoLeaf.ts'
import {planDojoSourceLeaf} from '../dojoSourceRunner.ts'
import {planUnresolvedImport} from '../dojoImportRepair.ts'
import {validImportRepairRequest} from '../../dojoImportRepairContract.ts'
import {validSourceChange} from '../../protectedSystemProject.ts'
import {deviceAllowed} from './deviceRoutes.ts'
import type {AdminAuthority} from './adminAuthority.ts'
export function registerSourceLeafRoutes(router:Router,authority?:AdminAuthority){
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
}

export function registerSourceProposalRoute(router:Router,authority?:AdminAuthority){
 router.post('/system-project/proposals',express.json({limit:'32kb'}),async(req,res)=>{
  if(!validSourceChange(req.body))return res.status(400).json({error:'Supply one nonempty, exact literal source change.'})
  try{const source=authority!.protectedSource!,uid=res.locals.adminUid as string;
   // Recheck immediately before the durable write, not merely before parsing.
   const identity=await authority!.authenticate(req.get('authorization')!.slice(7));if(!identity?.verified||identity.uid!==uid||!identity.platformAdmin||!deviceAllowed(await source.verifyDeviceSession(req.get('authorization')!.slice(7),uid),uid))return res.status(403).json({error:'Access denied.'})
   const receipt=await source.port.stage(uid,req.body);return receipt?res.json(receipt):res.status(409).json({error:'Source changed or literal was not unique. Refresh and review.'})
  }catch{return res.status(503).json({error:'Protected source unavailable.'})}
 })
}
