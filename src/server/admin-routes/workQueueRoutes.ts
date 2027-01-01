import express,{type Router} from 'express'
import type {AdminAuthority} from './adminAuthority.ts'
export function registerWorkQueueRoutes(router:Router,authority?:AdminAuthority){
 router.get('/work-queue/status',(_req,res)=>authority?.workQueue?res.json({available:true}):res.status(503).json({error:'Private work queue unavailable.'}))
 router.get('/work-queue',async(_req,res)=>{if(!authority?.workQueue)return res.status(503).json({error:'Private work queue unavailable.'});try{return res.json(await authority.workQueue.read())}catch{return res.status(503).json({error:'Private work queue unavailable.'})}})
 router.post('/work-queue/tasks',express.json({limit:'3kb'}),async(req,res)=>{if(!authority?.workQueue)return res.status(503).json({error:'Private work queue unavailable.'});const b=req.body;if(!b||Object.keys(b).length!==1||typeof b.task!=='string'||!b.task.trim()||b.task.length>500||/[\x00-\x1f]/.test(b.task))return res.status(400).json({error:'Enter a task of 1–500 characters.'});try{return res.json(await authority.workQueue.add(b.task))}catch{return res.status(409).json({error:'Task could not be saved or verified.'})}})
}
