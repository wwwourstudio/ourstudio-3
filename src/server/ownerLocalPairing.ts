import {createHash,randomBytes,timingSafeEqual} from 'node:crypto'
import type {RequestHandler,Request,Response} from 'express'
export type PairRevision={projectId:string;version:number;siteDigest:string}
const hash=(s:string)=>createHash('sha256').update(s).digest('hex')
const safe=(a:string,b:string)=>a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
const tokenOf=(req:Request)=>/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization??'')?.[1]??null
const requestJSON=(req:Request)=>/^application\/json(?:\s*;[^;]+)?$/i.test(req.headers['content-type']??'')
const tuple=(b:unknown):b is PairRevision=>{const x=b as Partial<PairRevision>;return !!x&&typeof x.projectId==='string'&&/^proj-[a-z0-9-]{4,80}$/.test(x.projectId)&&Number.isSafeInteger(x.version)&&Number(x.version)>=0&&typeof x.siteDigest==='string'&&/^[a-f0-9]{64}$/.test(x.siteDigest)}
export const exactPairRevision=(res:Response,b:unknown)=>{const s=res.locals.ownerLocalPair as PairRevision|undefined;return !!s&&tuple(b)&&s.projectId===b.projectId&&s.version===b.version&&s.siteDigest===b.siteDigest}
export const isLocalRequest=(req:Request)=>req.socket.remoteAddress==='127.0.0.1'&&req.headers.host==='127.0.0.1:'+req.socket.localPort
const sameOrigin=(req:Request)=>isLocalRequest(req)&&req.headers.origin==='http://'+req.headers.host&&req.headers['sec-fetch-site']==='same-origin'
export function createOwnerLocalPairing(){
 let code:string|null=randomBytes(32).toString('hex')
 const owner='local-'+hash(code).slice(0,32)
 const bootstrapExpires=Date.now()+5*60_000
 let attempts=0
 let pair:{scope:PairRevision;tokenHash:string;expiresAt:number}|null=null
 // Only the explicitly launched owner-local terminal sees this bootstrap secret.
 console.log('OurStudio owner-local companion pairing code (private terminal): '+code)
 const status=()=>({pairingAvailable:!!code&&Date.now()<bootstrapExpires&&attempts<5,sessionAvailable:!!pair&&Date.now()<pair.expiresAt})
 const prePair:RequestHandler=(req,res,next)=>{
  const presented=tokenOf(req)
  if(!sameOrigin(req)||!requestJSON(req)){res.status(403).json({error:'Local pairing required'});return}
  if(!code||Date.now()>=bootstrapExpires||attempts>=5||!presented||!safe(presented,code)){attempts++;res.status(403).json({error:'Local pairing required'});return}
  next()
 }
 const pairHandler:RequestHandler=(req,res)=>{
  if(!code||Date.now()>=bootstrapExpires||!tuple(req.body)||Object.keys(req.body).sort().join(',')!=='projectId,siteDigest,version'){res.status(403).json({error:'Exact draft pairing required'});return}
  const token=randomBytes(32).toString('hex'),expiresAt=Date.now()+15*60_000
  pair={scope:{projectId:req.body.projectId,version:req.body.version,siteDigest:req.body.siteDigest},tokenHash:hash(token),expiresAt}
  code=null
  res.json({ownerId:owner,token,expiresAt,scope:pair.scope,productionAuthorized:false})
 }
 const authorize:RequestHandler=(req,res,next)=>{
  const token=tokenOf(req)
  if(!sameOrigin(req)||!requestJSON(req)||!pair||Date.now()>=pair.expiresAt||!token||!safe(hash(token),pair.tokenHash)){res.status(403).json({error:'Exact local session required'});return}
  res.locals.ownerLocalPair=pair.scope
  next()
 }
 return {owner,status,prePair,pairHandler,authorize}
}
