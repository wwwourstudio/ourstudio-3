import express,{type Router} from 'express'
import {validImportRepairJobRequest} from '../../dojoImportRepairContract.ts'
import {runImportRepairJob} from '../dojoImportRepairJob.ts'
import {deviceAllowed} from './deviceRoutes.ts'
import type {AdminAuthority} from './adminAuthority.ts'
export function registerSourceRepairJobRoutes(router:Router,authority?:AdminAuthority){
 // Explicit one-request orchestration remains off unless the operator installs
 // this capability with the existing exact repo-write and device authority.
 router.get('/system-project/repair-job',async(req,res)=>{try{const source=authority!.protectedSource!,uid=res.locals.adminUid as string;if(source.automaticImportRepair!==true||!source.promotion||!('readStaged' in source.port)||typeof source.port.readStaged!=='function')return res.json({enabled:false});return res.json({enabled:await source.promotion.canPush(uid,(await source.port.project()).revision)})}catch{return res.json({enabled:false})}})
 router.post('/system-project/repair-job',express.json({limit:'2kb'}),async(req,res)=>{const body=req.body;if(!validImportRepairJobRequest(body))return res.status(400).json({error:'Explicit approval for one scoped compiler repair and verified candidate branch is required.'})
  const source=authority!.protectedSource!,uid=res.locals.adminUid as string,token=req.get('authorization')!.slice(7);if(source.automaticImportRepair!==true||!source.promotion||!('readStaged' in source.port)||typeof source.port.readStaged!=='function')return res.status(503).json({error:'Automatic scoped source promotion is not provisioned.'})
  const current=async()=>{const identity=await authority!.authenticate(token);return Boolean(identity?.verified&&identity.uid===uid&&identity.platformAdmin&&deviceAllowed(await source.verifyDeviceSession(token,uid),uid))}
  try{if(!await current())return res.status(403).json({error:'Access denied.'});const queue=authority?.workQueue;const begin=queue&&'beginSourceRepair' in queue?(binding:{dojoId:string;neoId:string})=>queue.beginSourceRepair(body,binding):undefined;const outcome=await runImportRepairJob(source.port,source.promotion,uid,body,current,begin);if(!await current())return res.status(403).json({error:'Access denied.'});return outcome.ok?res.json(outcome.result):res.status(409).json({error:outcome.reason})}catch{return res.status(503).json({error:'Scoped repair job unavailable. Do not automatically retry; source branch write may require readback.'})}
 })
}
