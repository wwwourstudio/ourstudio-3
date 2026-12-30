import express from 'express'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdtempSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OfflineRegistry } from '../../kits/axiom-site-dojo-scoped-companion-v1/registry.mjs'
import {constructProjectGraph,PROJECT_NODE,PROJECT_MOTION} from '../../kits/axiom-site-dojo-scoped-companion-v1/project-motion-runner.mjs'
const hash=(s:string)=>createHash('sha256').update(s).digest('hex')
/** Explicit CLI-only local operator path, never Firebase/hosted account authority. */
export function createOwnerLocalMotion(){
 const router=express.Router()
 const code=randomBytes(32).toString('hex')
 const owner='local-'+hash(code).slice(0,32)
 const dir=mkdtempSync(join(tmpdir(),'ourstudio-local-motion-'))
 const statePath=join(dir,'registry.sqlite')
 // This CLI is a foreground temporary qualification session, not a service.
 const clean=()=>rmSync(dir,{recursive:true,force:true})
 process.once('exit',clean);process.once('SIGTERM',()=>{clean();process.exit(0)});process.once('SIGINT',()=>{clean();process.exit(0)})
 console.log('OurStudio owner-local companion pairing code (private terminal): '+code)
 const local=(req:express.Request)=>req.socket.remoteAddress==='127.0.0.1'&&/^127\.0\.0\.1:\d{1,5}$/.test(req.headers.host??'')
 router.use((req,res,next)=>{res.setHeader('Cache-Control','no-store');if(!local(req)){res.status(403).json({error:'Local companion only'});return}next()})
 router.get('/status',(_req,res)=>res.json({available:true,scope:'owner-local-operator-only',productionAuthorized:false}))
 router.post('/motion',(req,res,next)=>{
  const match=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization??'')
  if(req.headers.origin!=='http://'+req.headers.host||req.headers['sec-fetch-site']!=='same-origin'||!match||!timingSafeEqual(Buffer.from(match[1]),Buffer.from(code))){res.status(403).json({error:'Explicit local operator pairing required'});return}
  next()
 },express.json({limit:'1kb',strict:true}),(req,res)=>{
  let reg:OfflineRegistry|undefined
  try{
   const b=req.body
   if(!b||Object.keys(b).sort().join(',')!=='projectId,siteDigest,version')throw Error('invalid request')
   const graph=constructProjectGraph(owner,b.projectId,b.version,b.siteDigest)
   reg=new OfflineRegistry({statePath,coreDir:join(dir,'no-core'),pythonPath:join(dir,'no-python'),projectGraph:graph})
   const enrolled=reg.approveProjectGraph(owner)
   if(enrolled.status!=='approved')throw Error('current project already bound to a different revision')
   const token=reg.openLocalSession(graph.projectId,owner)
   if(!token)throw Error('local scope unavailable')
   const q={version:'axiom.site.v1',requestId:'motion-'+graph.digest.slice(0,56),siteId:graph.projectId,sourceRevision:graph.digest,page:'home',component:PROJECT_NODE,capability:PROJECT_MOTION,kind:'proposal',inputs:{graph:graph.digest},evidence:[]}
   const response=reg.dispatch(token,JSON.stringify(q))
   if(response.reason!=='project_motion_verified'||!response.receipt||!reg.validateReceipt(token,JSON.stringify(q),JSON.stringify(response.receipt)))throw Error('local recipe unavailable')
   res.json({scope:'owner-local-operator-only',graph,receipt:response.receipt,result:response.result,replayed:response.replayed,productionAuthorized:false})
  }catch{res.status(409).json({error:'Local Dojo refused this project/revision. No change was applied.'})}
  finally{reg?.close()}
 })
 return router
}
