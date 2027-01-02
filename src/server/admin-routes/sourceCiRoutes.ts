import express,{type Router} from 'express'
import {validOwnerCiDispatchRequest} from '../../ownerSourceCi.ts'
import {validOwnerSourcePublishRequest,parseOwnerSourcePublishReservationQuery,sourcePublishId} from '../../ownerSourcePublish.ts'
import {gitHash} from '../../protectedSystemProject.ts'
import type {AdminAuthority} from './adminAuthority.ts'
export function registerSourceCiRoutes(router:Router,authority?:AdminAuthority){
 // Already authenticated dedicated owner; no native device branch or user-selected GitHub target.
 router.get('/source-ci',async(_req,res)=>{try{const base=await authority?.ownerCi?.base();return base?res.json({enabled:true,base}):res.status(503).json({enabled:false})}catch{return res.status(503).json({enabled:false})}})
 router.post('/source-ci',express.json({limit:'1kb'}),async(req,res)=>{if(!validOwnerCiDispatchRequest(req.body))return res.status(400).json({error:'Exact supported source recipe and base required.'});if(!authority?.ownerCi)return res.status(503).json({error:'Automatic source verification is not connected.'});const uid=res.locals.adminUid as string,token=req.get('authorization')!.slice(7),recheck=async()=>{const i=await authority.authenticate(token);return Boolean(i?.verified&&i.platformAdmin&&i.uid===uid)};try{const result=await authority.ownerCi.dispatch(req.body,recheck);return result?res.status(202).json(result):res.status(409).json({error:'Source base changed or authority unavailable.'})}catch{return res.status(503).json({error:'Dispatch could not be confirmed. Check the existing request; do not retry automatically.'})}})
 router.get('/source-ci/run',async(req,res)=>{const {base,requestId}=req.query;if(!gitHash(base)||typeof requestId!=='string'||!/^[a-f0-9]{64}$/.test(requestId))return res.status(400).json({error:'Exact source request required.'});try{const port=authority?.ownerCi,result=await port?.status(base,requestId);if(result)return res.json(result);if(port?.reservationStatus){const reserved=await port.reservationStatus(base,requestId);if(reserved==='absent')return res.status(404).json({schema:'ourstudio.owner-ci-run-absence.v1',base,requestId,reservation:'absent'});return res.status(503).json({error:'Existing reservation; source run unavailable.'})}return res.status(404).json({error:'Source request unavailable.'})}catch{return res.status(503).json({error:'Source run unavailable.'})}})
 router.post('/source-ci/publish',express.json({limit:'1kb',strict:true}),async(req,res)=>{
  if(!validOwnerSourcePublishRequest(req.body))return res.status(400).json({error:'Explicit exact source candidate publication required.'})
  if(!authority?.ownerCi?.publish)return res.status(503).json({error:'Source publication not connected.'})
  const uid=res.locals.adminUid as string,token=req.get('authorization')!.slice(7),recheck=async()=>{const i=await authority.authenticate(token);return Boolean(i?.verified&&i.platformAdmin&&i.uid===uid)}
  try{const result=await authority.ownerCi.publish(req.body,recheck);return result?res.status(202).json(result):res.status(409).json({error:'Candidate, current main, or owner authority changed.'})}catch{return res.status(503).json({error:'Source publish dispatch not confirmed. Check existing request; do not retry automatically.'})}
 })
 router.get('/source-ci/publish',async(req,res)=>{
  const pid=req.query.publishId;if(typeof pid!=='string'||!/^[a-f0-9]{64}$/.test(pid))return res.status(400).json({error:'Exact source publication receipt required.'})
  try{
   const port=authority?.ownerCi
   if(req.query.reviewed!==undefined){
    const exact=parseOwnerSourcePublishReservationQuery(req.query),uid=res.locals.adminUid as string,token=req.get('authorization')?.slice(7)
    if(!exact||exact.publishId!==await sourcePublishId(exact.request))return res.status(400).json({error:'Exact source publication receipt required.'})
    const current=async()=>{if(!authority||!uid||!token)return false;const i=await authority.authenticate(token);return Boolean(i?.verified&&i.platformAdmin&&i.uid===uid)}
    const unavailable=()=>res.status(503).json({error:'Source publication readback unavailable.'})
    if(!port?.publishReservationStatus||!await current())return unavailable()
    const state=await port.publishReservationStatus(exact.request);if(!await current())return unavailable()
    if(state==='absent')return res.status(404).json({schema:'ourstudio.owner-source-publish-absence.v1',publishId:pid,request:exact.request,reservation:'absent'})
    if(state!=='present')return unavailable()
    const result=await port.publishStatus?.(pid);if(!result||!await current())return unavailable();return res.json(result)
   }
   const result=await port?.publishStatus?.(pid);return result?res.json(result):res.status(404).json({error:'Source publication unavailable.'})
  }catch{return res.status(503).json({error:'Source publication readback unavailable.'})}
 })
}
