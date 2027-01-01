import {createHash} from 'node:crypto'
import type {Request,Response} from 'express'
import type {AdminAuthority} from './adminRoutes.ts'
import {validMixedSourceCompileReceipt,type MixedSourceAssembly,type MixedSourceCompileReceipt} from '../mixedSourceAssembly.ts'
export type MixedSourcePort=(owner:string,assembly:MixedSourceAssembly,signal:AbortSignal,current:()=>boolean)=>Promise<MixedSourceCompileReceipt|null>
/** Current Matrix draft and original full site remain in the authorized browser.
 * Native receives only the selected candidate receipts and reviewed digest. */
export async function handleMixedSourceCompile(req:Request,res:Response,authority:AdminAuthority,compile:MixedSourcePort,admit:()=>boolean,release:()=>void){
 const header=req.get('authorization')??'',uid=authority.dedicatedAdminUid
 if(!uid||!header.startsWith('Bearer ')||header.length>8192||Object.keys(req.query).length)return res.status(401).json({error:'Exact owner authorization required.'})
 const body=req.body,a=body?.assembly
 if(!body||Object.keys(body).sort().join(',')!=='assembly,explicit,reviewDigest'||body.explicit!==true||!a||a.schema!=='ourstudio.mixed-source-assembly.v1'||body.reviewDigest!==a.digest||!/^[a-f0-9]{64}$/.test(a.digest)||a.ownerScope!==createHash('sha256').update(uid).digest('hex'))return res.status(400).json({error:'Exact reviewed mixed source candidate required.'})
 const c=new AbortController(),closed=()=>c.abort();res.once('close',closed);let held=false
 const owner=async()=>{const i=await authority.authenticate(header.slice(7));return Boolean(i?.verified&&i.platformAdmin&&i.uid===uid&&!c.signal.aborted)}
 try{if(!await owner())return res.status(403).json({error:'Access denied.'});if(!admit())return res.status(429).json({error:'Compiler busy.'});held=true
 const r=await compile(uid,structuredClone(a),c.signal,()=>!c.signal.aborted)
 if(!await owner())return res.status(403).json({error:'Access denied.'})
 return validMixedSourceCompileReceipt(r,a)?res.json(r):res.status(409).json({error:'Exact mixed candidate could not qualify. No source changed.'})
 }catch{return res.status(503).json({error:'Mixed candidate compiler unavailable.'})}finally{if(held)release();res.off('close',closed)}
}
