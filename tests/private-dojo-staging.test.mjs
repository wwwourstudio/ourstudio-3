import assert from 'node:assert/strict'
import express from 'express'
import {createHash,randomBytes} from 'node:crypto'
import {mkdtempSync,chmodSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {SitePairRegistry} from '../site-pair-registry.mjs'
import {createPrivateDojoStagingRouter} from '../src/server/privateDojoStaging.ts'
import {runAdvisoryPlan} from '../src/server/advisoryPlanner.ts'
import {encodePlanInputWithBinding,questionsFor} from '../src/plannerContract.ts'
import {createLocalBuildPlan} from '../src/graphSiteCompiler.ts'
import {discoverPrivateDojoStage,executePrivateDojoStage} from '../src/privateDojoStageClient.ts'
import {documentFor} from '../src/builderData.ts'
const root=mkdtempSync(join(tmpdir(),'private-stage-'));chmodSync(root,0o700)
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const category=process.argv[2]??'clinic';assert.ok(['clinic','service','catalog'].includes(category));
const project='proj-stage-alpha',uid='owner-alpha',siteId='stage-alpha'
const secret=randomBytes(32).toString('hex'),foreign=randomBytes(32).toString('hex')
const checks=[],ok=(name,value)=>{assert.ok(value,name);checks.push(name)}
let pair=null,session=null,server=null,route=null,base='',snapshot=null,loads=0,mutateOnRead=false
const pp={registryPath:join(root,'registry.sqlite'),statePath:join(root,'host.sqlite'),pairPath:join(root,'pairs.sqlite'),coreDir:join(root,'no-core'),pythonPath:process.execPath}
const openPair=()=>{pair=new SitePairRegistry(pp);session=pair.session(siteId,uid)}
const scope=()=>pair.read(session).scope
const transport={
 verifyIdentity:async(t)=>t===secret?{uid,verified:true,audience:'staging-fixture'}:t===foreign?{uid:'owner-beta',verified:true,audience:'staging-fixture'}:null,
 readCurrent:async(o,p)=>{loads++;if(o!==uid||p!==project)return null;if(mutateOnRead&&loads%2===0)return {...snapshot,revision:hash(['changed',snapshot.revision])};return structuredClone(snapshot)},
 verifyPair:(owner,site,dojo,neo)=>{const s=scope();return owner===s.owner&&site===s.site&&dojo===s.dojo&&neo===s.neoId}
}
const config=()=>({explicitLocalQualification:true,target:{purpose:'bounded-private-website-local-qualification',audience:'staging-fixture',ownerId:uid,projectId:project,siteId,dojoId:scope().dojo,neoId:scope().neoId},transport,statePath:join(root,'jobs.sqlite')})
async function open(cfg){route=createPrivateDojoStagingRouter(cfg);const app=express();app.use('/api/private-dojo',route.router);server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));base='http://127.0.0.1:'+server.address().port}
async function close(){await new Promise(r=>server.close(r));route.close();server=null;route=null}
const realFetch=globalThis.fetch
globalThis.fetch=(u,i)=>realFetch(typeof u==='string'&&u.startsWith('/')?base+u:u,i)
const key=async()=>secret
const raw=(path,body,token=secret)=>realFetch(base+'/api/private-dojo/'+path,{method:body===undefined?'GET':'POST',headers:{...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json'},...(body===undefined?{}:{body:typeof body==='string'?body:JSON.stringify(body)})})
try{
 pair=new SitePairRegistry(pp);const A=pair.enroll(uid,siteId,true);pair.enroll('owner-beta','stage-beta',true);session=pair.session(siteId,uid);
 const prompt=category==='catalog'?'build a product catalog website':category==='service'?'build a service business website':'build a doctor website',answers=questionsFor(category).map((v,i)=>({question:v.question,answer:['Example Clinic Synthetic','Synthetic public offering','Clinic contact only','Warm neutral'][i]}))
 const binding=await encodePlanInputWithBinding({intent:'new-site',prompt,answeredAssumptions:answers});const advisory=runAdvisoryPlan(binding.input);assert.equal(advisory.stage,'planning-complete')
 const plan=await createLocalBuildPlan(project,0,advisory.evidence,binding)
 snapshot={projectId:project,ownerId:uid,index:0,revision:hash(['initial',plan]),site:{buildPhase:'awaiting-clarification'},plan}
 await open();ok('default deny',(await raw('status?projectId='+project)).status===503);await close()
 process.env.NODE_ENV='production';await open(config());ok('fixture cannot enable production',(await raw('status?projectId='+project)).status===503);await close();delete process.env.NODE_ENV
 await open(config());
 ok('missing auth denied before body',(await raw('execute','invalid',null)).status===401)
 ok('foreign owner denied before body',(await raw('execute','invalid',foreign)).status===403)
 ok('foreign project denied',(await raw('status?projectId=proj-wrong')).status===403)
 ok('actual production client rejects fixture status',await discoverPrivateDojoStage(project,key).then(()=>false,()=>true))
 const status=await discoverPrivateDojoStage(project,key,'local-qualification-fixture');ok('explicit fixture client receives exact saved revision',status.index===0&&status.planSeal===plan.seal)
 const noApproval=await executePrivateDojoStage(status,key,'build',null,false).then(()=>false,()=>true);ok('no execution without explicit approval',noApproval)
 const built=await executePrivateDojoStage(status,key,'build',null,true);ok('actual eight-leaf worker result',built.site.title==='Example Clinic Synthetic'&&built.metrics.recipes===8&&built.receipt.rows.length===8&&built.site.textOverrides['about-title']===(category==='catalog'?'Products':'Services')&&built.site.modules.length===0&&built.site.pricing.length===0)
 const again=await executePrivateDojoStage(status,key,'build',null,true);ok('exact replay',JSON.stringify(again)===JSON.stringify(built))
 const originalFetch=globalThis.fetch;globalThis.fetch=async(u,i)=>{const response=await originalFetch(u,i);if(typeof u==='string'&&u.endsWith('/execute')&&response.ok){const x=await response.json();x.result.site.title='tampered';return new Response(JSON.stringify(x),{status:200,headers:{'Content-Type':'application/json'}})}return response};ok('client rejects tampered completed result',await executePrivateDojoStage(status,key,'build',null,true).then(()=>false,()=>true));globalThis.fetch=originalFetch
 const exactFetch=globalThis.fetch;globalThis.fetch=async(u,i)=>{const response=await exactFetch(u,i);if(typeof u==='string'&&u.endsWith('/execute')&&response.ok){const x=await response.json();const {receiptHash,...basis}=x.receipt;basis.source='f17c0129764fd426407f593f61ce966f6f8d9fcf';x.receipt={...basis,receiptHash:hash(basis)};return new Response(JSON.stringify(x),{status:200,headers:{'Content-Type':'application/json'}})}return response};ok('old source receipt rejected even with recomputed hash',await executePrivateDojoStage(status,key,'build',null,true).then(()=>false,()=>true));globalThis.fetch=exactFetch
 const altered={...status,revision:hash('wrong')}
 ok('stale revision denied',await executePrivateDojoStage(altered,key,'build',null,true).then(()=>false,()=>true))
 ok('unqualified chat unavailable',(await raw('chat',{})).status===503)
 const edited=structuredClone(built.site);edited.textOverrides['about-body']='';edited.textOverrides['footer-top']='Owner unrelated edit'
 snapshot={...snapshot,index:2,revision:hash(['edit',edited]),site:edited,receipt:built.receipt}
 const goodSnapshot=snapshot;const corrupt=structuredClone(snapshot.receipt);corrupt.rows[0].receipt='0'.repeat(64);snapshot={...snapshot,receipt:corrupt,revision:hash('bad receipt')};const corruptStatus=await discoverPrivateDojoStage(project,key,'local-qualification-fixture');ok('corrupted saved graph receipt denied',await executePrivateDojoStage(corruptStatus,key,'repair','about-body',true).then(()=>false,()=>true));snapshot=goodSnapshot
 const repairStatus=await discoverPrivateDojoStage(project,key,'local-qualification-fixture')
 const repaired=await executePrivateDojoStage(repairStatus,key,'repair','about-body',true)
 ok('actual exact repair receipt reuse',repaired.metrics.reused===8&&repaired.metrics.recipes===0)
 ok('other edit preserved',repaired.site.textOverrides['about-body']==='Synthetic public offering'&&repaired.site.textOverrides['footer-top']==='Owner unrelated edit')
 ok('wrong currently present leaf denied',await executePrivateDojoStage(repairStatus,key,'repair','footer-tagline',true).then(()=>false,()=>true))
 ok('stale build cannot replay against newer saved version',await executePrivateDojoStage(status,key,'build',null,true).then(()=>false,()=>true))
 await close();pair.close();openPair();await open(config())
 const replay=await executePrivateDojoStage(repairStatus,key,'repair','about-body',true);ok('restart exact replay and stable assigned Neo',JSON.stringify(replay)===JSON.stringify(repaired)&&scope().neoId===A.neoId)
 const save=snapshot;snapshot={...snapshot,index:3,revision:hash(['next',edited])};const fresh=await discoverPrivateDojoStage(project,key,'local-qualification-fixture');loads=0;mutateOnRead=true
 ok('snapshot changed during worker no completed result',await executePrivateDojoStage(fresh,key,'repair','about-body',true).then(()=>false,()=>true));mutateOnRead=false;snapshot=save
 writeFileSync('private-staging-draft.html',documentFor(repaired.site,[],{editMode:true}))
 writeFileSync('private-staging-receipt.json',JSON.stringify({checks,built,repaired,scope:scope(),productionAuthorized:false},null,2))
 console.log('PASS',checks.length)
}finally{globalThis.fetch=realFetch;if(server)await close();try{pair?.close()}catch{}rmSync(root,{recursive:true,force:true})}
