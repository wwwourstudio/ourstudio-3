import {createOwnerLocalTutorialRouter} from './ownerLocalTutorial'
import express from 'express'
import { mkdtempSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OfflineRegistry } from '../../kits/axiom-site-dojo-scoped-companion-v1/registry.mjs'
import {constructProjectGraph} from '../../kits/axiom-site-dojo-scoped-companion-v1/project-motion-runner.mjs'
import {CAPABILITIES,capability} from '../../kits/axiom-site-dojo-scoped-companion-v1/capability-catalog.mjs'
import {selectProjectPlan} from '../../kits/axiom-site-dojo-scoped-companion-v1/project-capability-plan.mjs'
import {createOwnerLocalPairing,isLocalRequest,exactPairRevision} from './ownerLocalPairing'
/** Explicit CLI-only local operator path, never Firebase/hosted account authority. */
export function createOwnerLocalMotion(){
 const router=express.Router(),pairing=createOwnerLocalPairing(),{owner,authorize}=pairing
 const dir=mkdtempSync(join(tmpdir(),'ourstudio-local-motion-')),statePath=join(dir,'registry.sqlite')
 const clean=()=>rmSync(dir,{recursive:true,force:true})
 process.once('exit',clean);process.once('SIGTERM',()=>{clean();process.exit(0)});process.once('SIGINT',()=>{clean();process.exit(0)})
 router.use((req,res,next)=>{res.setHeader('Cache-Control','no-store');if(!isLocalRequest(req)){res.status(403).json({error:'Local companion only'});return}next()})
 router.post('/pair',pairing.prePair,express.json({limit:'1kb',strict:true}),pairing.pairHandler)
 router.get('/status',(_req,res)=>res.json({available:true,scope:'owner-local-operator-only',productionAuthorized:false,...pairing.status(),capabilities:CAPABILITIES.map(({id,title,scope})=>({id,title,scope}))}))
 const execute=(graph:ReturnType<typeof constructProjectGraph>,ids:string[])=>{
  const reg=new OfflineRegistry({statePath,coreDir:join(dir,'no-core'),pythonPath:join(dir,'no-python'),projectGraph:graph})
  try{
   if(reg.approveProjectGraph(owner).status!=='approved')throw Error('current project already bound to a different revision')
   const token=reg.openLocalSession(graph.projectId,owner)
   if(!token)throw Error('local scope unavailable')
   return ids.map(id=>{
    const selected=capability(id);if(!selected)throw Error('unqualified recipe')
    const q={version:'axiom.site.v1',requestId:selected.prefix+'-'+graph.digest.slice(0,56),siteId:graph.projectId,sourceRevision:graph.digest,page:'home',component:selected.node,capability:selected.id,kind:'proposal',inputs:{graph:graph.digest},evidence:[]}
    const response=reg.dispatch(token,JSON.stringify(q))
    if(response.reason!==selected.outcome||!response.receipt||!reg.validateReceipt(token,JSON.stringify(q),JSON.stringify(response.receipt)))throw Error('local recipe unavailable')
    return {scope:'owner-local-operator-only',graph,receipt:response.receipt,result:response.result,replayed:response.replayed,productionAuthorized:false}
   })
  }finally{reg.close()}
 }
 const refused=(res:express.Response)=>res.status(409).json({error:'Local Dojo refused this project/revision. No change was applied.'})
 router.post('/session',authorize,express.json({limit:'1kb',strict:true}),(req,res)=>{if(!exactPairRevision(res,req.body)){res.status(403).end();return}res.json({ownerId:owner,ready:true,productionAuthorized:false})})
 router.post('/motion',authorize,express.json({limit:'1kb',strict:true}),(req,res)=>{
  try{
   const b=req.body
   if(!b||!exactPairRevision(res,b)||Object.keys(b).sort().join(',')!=='capability,projectId,siteDigest,version'||!capability(b.capability))throw Error('invalid request')
   const graph=constructProjectGraph(owner,b.projectId,b.version,b.siteDigest)
   res.json(execute(graph,[b.capability])[0])
  }catch{refused(res)}
 })
 router.post('/plan',authorize,express.json({limit:'2kb',strict:true}),(req,res)=>{
  try{
   const b=req.body
   if(!b||!exactPairRevision(res,b)||Object.keys(b).sort().join(',')!=='constraints,projectId,siteDigest,version')throw Error('invalid typed plan')
   const graph=constructProjectGraph(owner,b.projectId,b.version,b.siteDigest)
   const plan=selectProjectPlan(graph,b.constraints)
   if(plan.status!=='ready'){res.status(422).json({plan,productionAuthorized:false});return}
   const results=execute(graph,plan.nodes.map(n=>n.capability))
   res.json({scope:'owner-local-operator-only',plan,results,productionAuthorized:false})
  }catch{refused(res)}
 })
 router.use('/tutorial',createOwnerLocalTutorialRouter({owner,authorize}))
 return router
}
