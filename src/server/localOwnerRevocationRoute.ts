import type {Request,Response} from 'express'
import type {OwnerRevocationPort,OwnerRevocationVerdict} from './ownerRevocationPort.ts'
import {validOwnerRevocationRequest,sealOwnerRevocationReceipt} from '../ownerRevocationContract.ts'
/** The same verified dedicated identity provider is read twice independently.
 * No storage/credential/provider writes, no worker or publication capability. */
export function localOwnerRevocationRoute(owner:string,check:OwnerRevocationPort){
 let busy=false,last=0
 return async(req:Request,res:Response)=>{
  const header=req.get('authorization')??''
  if(!header.startsWith('Bearer ')||header.length<=7||header.length>8192||Object.keys(req.query).length)return res.status(401).json({status:'denied'})
  if(!validOwnerRevocationRequest(req.body))return res.status(400).json({status:'invalid'})
  if(busy||Date.now()-last<2000)return res.status(429).json({status:'unavailable'})
  const abort=new AbortController(),closed=()=>abort.abort();res.once('close',closed);busy=true;last=Date.now()
  const refused=(state:OwnerRevocationVerdict)=>res.status(state==='revoked'||state==='denied'?403:503).json({status:state==='revoked'||state==='denied'?state:'unavailable'})
  try{
   const first=await check(header.slice(7));if(abort.signal.aborted)return;if(first!=='current')return refused(first)
   const second=await check(header.slice(7));if(abort.signal.aborted)return;if(second!=='current')return refused(second)
   const receipt=await sealOwnerRevocationReceipt(owner,req.body,Date.now());if(abort.signal.aborted)return
   return res.json(receipt)
  }catch{return abort.signal.aborted?undefined:refused('unavailable')}finally{busy=false;res.off('close',closed)}
 }
}
