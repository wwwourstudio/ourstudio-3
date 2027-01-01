import type {Request,Response} from 'express'
import type {AdminAuthority} from './adminRoutes.ts'
import {validSourceStyleQuery,validSourceStyleReceipt,type SourceStyleQuery,type SourceStyleReceipt} from '../sourceStyleSynthesis.ts'
import {createHash} from 'node:crypto'
export type SourceStylePort=(q:SourceStyleQuery,signal:AbortSignal)=>Promise<SourceStyleReceipt|null>
export function sourceStyleRoute(authority:AdminAuthority,port:SourceStylePort){
 let busy=false,last=0
 return async(req:Request,res:Response)=>{
 const header=req.get('authorization')??'',uid=authority.dedicatedAdminUid
 if(!header.startsWith('Bearer ')||header.length>8192||Object.keys(req.query).length||!uid)return res.status(401).json({error:'Exact owner authorization required.'})
 if(!validSourceStyleQuery(req.body))return res.status(400).json({error:'Exact bounded single-property style request required.'})
 const c=new AbortController(),close=()=>c.abort();res.once('close',close)
 const owner=async()=>{const i=await authority.authenticate(header.slice(7));return Boolean(i?.verified&&i.platformAdmin&&i.uid===uid&&!c.signal.aborted)}
 let held=false
 try{if(!await owner())return res.status(403).json({error:'Access denied.'})
 if(busy||Date.now()-last<5000)return res.status(429).json({error:'Source synthesis busy.'})
 busy=true;held=true;last=Date.now();const result=await port(req.body,c.signal)
 if(!await owner())return res.status(403).json({error:'Access denied.'})
 if(!validSourceStyleReceipt(result,req.body)||result.ownerScope!==createHash('sha256').update(uid).digest('hex'))return res.status(409).json({error:'Exact static source single-property style synthesis unavailable. No source changed.'})
 return res.json(result)
 }catch{return res.status(503).json({error:'Source synthesis unavailable.'})}finally{if(held)busy=false;res.off('close',close)}
 }
}
