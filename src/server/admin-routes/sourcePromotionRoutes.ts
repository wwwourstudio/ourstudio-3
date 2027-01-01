import express,{type Router} from 'express'
import {deviceAllowed} from './deviceRoutes.ts'
import type {AdminAuthority} from './adminAuthority.ts'
export function registerSourcePromotionRoutes(router:Router,authority?:AdminAuthority){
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
}
