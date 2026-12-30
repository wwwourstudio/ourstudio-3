import express from 'express'
import { lstatSync,realpathSync } from 'node:fs'
import { isAbsolute,join,resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { OfflineRegistry } from '../../kits/axiom-site-dojo-scoped-companion-v1/registry.mjs'
import { inspectTutorial,TUTORIAL_OWNER,TUTORIAL_SITE,TUTORIAL_GRAPH,TUTORIAL_NODE,TUTORIAL_ID } from '../../kits/axiom-site-dojo-scoped-companion-v1/tutorial-runner.mjs'
const fixtureDir=fileURLToPath(new URL('../../kits/axiom-site-dojo-scoped-companion-v1/tutorial-fixture',import.meta.url))
type LocalAuthority={owner:string;authorize:express.RequestHandler}
function privateLearningDir():string|null{
 const args=process.argv.filter(a=>a.startsWith('--owner-local-learning-dir='))
 if(args.length!==1)return null
 const dir=args[0].slice('--owner-local-learning-dir='.length)
 try{
  if(!isAbsolute(dir)||realpathSync(dir)!==resolve(dir))return null
  const s=lstatSync(dir)
  if(!s.isDirectory()||s.isSymbolicLink()||(s.mode&0o077)!==0|| (typeof process.getuid==='function'&&s.uid!==process.getuid()))return null
  return dir
 }catch{return null}
}
/** Fixed original fixture only. Explicit existing private CLI directory; no browser-supplied filesystem path. */
export function createOwnerLocalTutorialRouter(authority:LocalAuthority){
 const router=express.Router()
 const dir=privateLearningDir()
 const available=()=>Boolean(dir&&privateLearningDir()===dir&&inspectTutorial(fixtureDir)&&/^local-[a-f0-9]{32}$/.test(authority.owner))
 router.use((_req,res,next)=>{res.setHeader('Cache-Control','no-store');next()})
 router.get('/status',(_req,res)=>res.json({available:available(),scope:'owner-local-operator-only',fixture:'owned-learning-procedure-v1',productionAuthorized:false}))
 router.post('/run',authority.authorize,express.json({limit:'1kb',strict:true}),(req,res)=>{
  if(!available()||!dir){res.status(503).json({error:'Explicit private learning directory is required.'});return}
  const b=req.body,pair=res.locals.ownerLocalPair
  if(!b||Object.keys(b).sort().join(',')!=='graph,projectId,siteDigest,version'||b.graph!==TUTORIAL_GRAPH||!pair||pair.projectId!==b.projectId||pair.version!==b.version||pair.siteDigest!==b.siteDigest){res.status(409).json({error:'Only the fixed original tutorial fixture is qualified.'});return}
  let reg:OfflineRegistry|undefined
  try{
   reg=new OfflineRegistry({statePath:join(dir,'tutorial-learning.sqlite'),coreDir:join(dir,'no-core'),pythonPath:join(dir,'no-python'),tutorialDir:fixtureDir})
   if(reg.approveTutorialGraph(TUTORIAL_OWNER).status!=='approved')throw Error('fixture enrollment refused')
   const token=reg.openLocalSession(TUTORIAL_SITE,TUTORIAL_OWNER)
   if(!token)throw Error('fixture owner refused')
   const request={version:'axiom.site.v1',requestId:'tutorial-'+TUTORIAL_GRAPH.slice(0,56),siteId:TUTORIAL_SITE,sourceRevision:TUTORIAL_GRAPH,page:'learning',component:TUTORIAL_NODE,capability:TUTORIAL_ID,kind:'proposal',inputs:{graph:TUTORIAL_GRAPH},evidence:[]}
   const response=reg.dispatch(token,JSON.stringify(request))
   if(response.reason!=='tutorial_fixture_verified'||!response.receipt||!reg.validateReceipt(token,JSON.stringify(request),JSON.stringify(response.receipt)))throw Error('fixture verification refused')
   res.json({scope:'owner-local-operator-only',fixture:'owned-learning-procedure-v1',boundRevision:{projectId:b.projectId,version:b.version,siteDigest:b.siteDigest},receipt:response.receipt,result:response.result,replayed:response.replayed,productionAuthorized:false})
  }catch{res.status(409).json({error:'Local Dojo refused the learning fixture; nothing was promoted.'})}
  finally{reg?.close()}
 })
 return router
}
