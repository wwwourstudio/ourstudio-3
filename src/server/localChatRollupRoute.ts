import express from 'express'
import type {AdminAuthority} from './adminRoutes.ts'
import type {NativeChatRollupPort} from './nativeChatRollup.ts'
import {ownerDigest} from '../nativeChatRollup/digests.ts'
import {validRequest} from '../nativeChatRollup/types.ts'
/** Mount only behind the existing owner-local source listener and optional pairing gate.
 * This route does not acquire/extend an owner device lease or authorize a new scope. */
export function localChatRollupRoute(authority:AdminAuthority,port:NativeChatRollupPort){
 if(authority.mode!=='runtime'||!authority.protectedSource||!authority.dedicatedAdminUid)throw Error('Qualified owner-local protected source authority required.')
 const router=express.Router(),source=authority.protectedSource
 router.use(async(req,res,next)=>{
  res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff')
  const local=req.socket.localPort,host=req.get('host'),origin=req.get('origin'),auth=req.get('authorization')??''
  const status=req.method==='GET'&&req.path==='/status',operation=req.method==='POST'&&req.path==='/'
  if(!status&&!operation||Object.keys(req.query).length||req.socket.remoteAddress!=='127.0.0.1'||(host!==`127.0.0.1:${local}`&&host!==`localhost:${local}`)||origin!==`http://${host}`&&origin!=='https://ourstudio.world'&&!(status&&origin===undefined&&req.get('sec-fetch-site')==='same-origin')||operation&&!/^application\/json(?:\s*;[^;]+)?$/i.test(req.get('content-type')??'')||!auth.startsWith('Bearer ')||auth.length>8192)return res.status(403).json({error:'Local chat rollup denied.'})
  const token=auth.slice(7),uid=authority.dedicatedAdminUid,check=async()=>{
   const i=await authority.authenticate(token),d=await source.verifyDeviceSession(token,uid)
   if(!i?.verified||i.uid!==uid||!i.platformAdmin||!d||d.uid!==uid||d.verified!==true||d.enrolled!==true||!Number.isFinite(d.expiresAt)||d.expiresAt<=Date.now())throw Error('Access denied.')
   return d.expiresAt
  }
  try{res.locals.expiry=await check();res.locals.checkOwner=check;res.locals.ownerDigest=await ownerDigest(uid);next()}catch{return res.status(403).json({error:'Local chat rollup denied.'})}
 })
 router.get('/status',async(_req,res)=>{try{const project=await source.port.project(),capability=await port.capability();const expiry=Math.min(res.locals.expiry,await res.locals.checkOwner());if(project.mode!=='runtime'||!(/^[a-f0-9]{40}$/).test(project.revision)||expiry<=Date.now())throw Error();return res.json({schema:'ourstudio.native-chat-rollup-capability.v1',available:true,ownerDigest:res.locals.ownerDigest,sourceRevision:project.revision,expiresAt:expiry,implementationSha256:capability.implementationSha256,productionAuthorized:false})}catch{return res.status(403).json({error:'Local chat rollup unavailable.'})}})
 router.post('/',express.json({limit:'9mb',strict:true}),(async(req,res)=>{
  const body=req.body;if(!validRequest(body)||body.ownerDigest!==res.locals.ownerDigest)return res.status(400).json({error:'Scoped chat rollup request refused.'})
  const controller=new AbortController(),abort=()=>controller.abort();res.once('close',abort)
  try{
   let expiry=Math.min(res.locals.expiry,await res.locals.checkOwner()),checkProject=async()=>{const project=await source.port.project();return project.mode==='runtime'&&project.revision===body.sourceRevision}
   if(!await checkProject()||controller.signal.aborted)return res.status(403).json({error:'Local chat rollup denied.'})
   const receipt=await port.run(body,{signal:controller.signal,isCurrent:()=>Date.now()<expiry&&!controller.signal.aborted})
   if(Date.now()>=expiry||controller.signal.aborted)return res.status(403).json({error:'Local chat rollup denied.'})
   expiry=Math.min(expiry,await res.locals.checkOwner());if(Date.now()>=expiry||!await checkProject()||controller.signal.aborted)return res.status(403).json({error:'Local chat rollup denied.'})
   return res.json(receipt)
  }catch{return res.status(409).json({error:'Native chat rollup unavailable; use browser history.'})}finally{res.off('close',abort)}
 }) as express.RequestHandler)
 router.use((error:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{void error;res.status(400).json({error:'Scoped chat rollup request refused.'})})
 return router
}
