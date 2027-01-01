import {createHash} from 'node:crypto'
import type {Request,Response} from 'express'
import {newModuleIdentity,validNewModuleCandidate,validNewModuleReceipt,type NewModuleCandidate,type NewModuleReview,type NewModuleCompileReceipt} from '../sourceModuleCreation.ts'
import type {AdminAuthority} from './adminRoutes.ts'
const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
export type ModuleCreationPort=(candidate:NewModuleCandidate,review:NewModuleReview,signal:AbortSignal)=>Promise<NewModuleCompileReceipt|null>
/** Requires an explicitly configured authority and shared compiler lane. Startup remains default-off. */
export async function handleModuleCreation(req:Request,res:Response,authority:AdminAuthority,qualify:ModuleCreationPort,admit:()=>boolean,release:()=>void){
 const header=req.get('authorization')??''
 if(!header.startsWith('Bearer ')||header.length>8192||Object.keys(req.query).length)return res.status(401).json({error:'Exact owner authorization required.'})
 const body=req.body
 if(!body||Object.keys(body).sort().join(',')!=='candidate,explicit,reviewDigest'||body.explicit!==true||!validNewModuleCandidate(body.candidate)||body.reviewDigest!==sha(newModuleIdentity(body.candidate)))return res.status(400).json({error:'Exact explicitly reviewed module candidate required.'})
 const candidate:NewModuleCandidate=structuredClone(body.candidate),digest=body.reviewDigest
 const c=new AbortController(),closed=()=>c.abort();res.once('close',closed)
 const owner=async()=>{const i=await authority.authenticate(header.slice(7));return Boolean(i?.verified&&i.platformAdmin&&i.uid===authority.dedicatedAdminUid&&!c.signal.aborted)}
 let held=false
 try{
 if(!await owner()||candidate.ownerScope!==sha(authority.dedicatedAdminUid!))return res.status(403).json({error:'Access denied.'})
 if(!admit())return res.status(429).json({error:'Compiler busy.'});held=true
 const review:NewModuleReview={ownerScope:candidate.ownerScope,revision:candidate.revision,tree:candidate.tree,path:candidate.creation.path,importerId:candidate.importer.id,candidateDigest:digest}
 const receipt=await qualify(candidate,review,c.signal)
 if(!await owner())return res.status(403).json({error:'Access denied.'})
 if(!validNewModuleReceipt(receipt,candidate,digest))return res.status(409).json({error:'Exact module candidate could not be qualified. No source changed.'})
 return res.json(receipt)
 }catch{return res.status(503).json({error:'Module compiler unavailable. No source changed.'})}
 finally{if(held)release();res.off('close',closed)}
}
