import express,{type Router} from 'express'
import {randomUUID} from 'node:crypto'
import type {AdminAuthority} from './adminAuthority.ts'
export function registerNativeTeacherRoutes(router:Router,authority?:AdminAuthority){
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

}
