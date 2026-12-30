import express from 'express'
import {adminQuestion,makeAdminManifest} from '../adminHealthContract.ts'
import type {AdminWorkQueue} from './adminWorkQueue.ts'
import type {EngineeringReader} from './engineeringInventory.ts'
/** Installed only by a separately qualified identity verifier. Never infer super-admin from email or browser state. */
export type AdminAuthority={
 mode:'fixture'|'runtime'
 dedicatedAdminUid:string
 authenticate(token:string):Promise<{uid:string;verified:boolean;platformAdmin:boolean}|null>
 readPlatformEvidence():Promise<unknown>
 engineeringSnapshot?:EngineeringReader
 workQueue?:AdminWorkQueue
}
export function createAdminRouter(authority?:AdminAuthority){
 const router=express.Router()
 router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next()})
 // The production default mounts this deny-only boundary. No privileged runtime or UID is configured.
 router.use(async(req,res,next)=>{
  const auth=req.get('authorization')??''
  if(!auth.startsWith('Bearer ')||auth.length>8192)return res.status(401).json({error:'Authentication required.'})
  if(!authority||!authority.dedicatedAdminUid)return res.status(503).json({error:'Private administration unavailable.'})
  try{
   const identity=await authority.authenticate(auth.slice(7))
   if(!identity?.verified)return res.status(401).json({error:'Authentication required.'})
   if(identity.uid!==authority.dedicatedAdminUid||identity.platformAdmin!==true)return res.status(403).json({error:'Access denied.'})
   next()
  }catch{return res.status(503).json({error:'Private administration unavailable.'})}
 })
 router.get('/session',(_req,res)=>res.json({authorized:true}))
 router.get('/work-queue',(_req,res)=>{if(!authority?.workQueue)return res.status(503).json({error:'Private work queue unavailable.'});try{return res.json(authority.workQueue.read())}catch{return res.status(503).json({error:'Private work queue unavailable.'})}})
 router.post('/work-queue/tasks',express.json({limit:'3kb'}),async(req,res)=>{if(!authority?.workQueue)return res.status(503).json({error:'Private work queue unavailable.'});const b=req.body;if(!b||Object.keys(b).length!==1||typeof b.task!=='string'||!b.task.trim()||b.task.length>500||/[\x00-\x1f]/.test(b.task))return res.status(400).json({error:'Enter a task of 1–500 characters.'});try{return res.json(await authority.workQueue.add(b.task))}catch{return res.status(409).json({error:'Task could not be saved or verified.'})}})
 const getManifest=async()=>makeAdminManifest(await authority!.readPlatformEvidence(),authority!.mode)
 router.get('/graph',async(_req,res)=>{try{res.json(await getManifest())}catch{res.status(503).json({error:'Platform evidence unavailable.'})}})
 // Optional owner-provisioned snapshot. No default data, no file path from requests.
 router.get('/engineering',(_req,res)=>{if(!authority?.engineeringSnapshot)return res.status(503).json({error:'Private engineering evidence unavailable.'});try{return res.json(authority.engineeringSnapshot.overview())}catch{return res.status(503).json({error:'Private engineering evidence unavailable.'})}})
 router.get('/engineering/module/:index',(req,res)=>{if(!authority?.engineeringSnapshot)return res.status(503).json({error:'Private engineering evidence unavailable.'});if(!/^(?:0|[1-9][0-9]{0,3})$/.test(req.params.index))return res.status(404).json({error:'Not available.'});try{const m=authority.engineeringSnapshot.module(Number(req.params.index));return m?res.json(m):res.status(404).json({error:'Not available.'})}catch{return res.status(503).json({error:'Private engineering evidence unavailable.'})}})
 router.post('/chat',express.json({limit:'2kb'}),async(req,res)=>{
  const body=req.body
  if(!body||Object.keys(body).length!==1||typeof body.question!=='string'||body.question.trim().length===0||body.question.length>256)return res.status(400).json({error:'Enter a short platform status question.'})
  try{res.json(adminQuestion(await getManifest(),body.question))}catch{res.status(503).json({error:'Platform evidence unavailable.'})}
 })
 router.use((_req,res)=>res.status(404).json({error:'Not available.'}))
 return router
}
