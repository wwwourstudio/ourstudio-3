// Actual local pair registry + typed planner + short-lived pinned Neo worker. Synthetic facts only.
import assert from 'node:assert/strict'
import {mkdtempSync,chmodSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {SitePairRegistry} from '../site-pair-registry.mjs'
import {questionsFor} from '../src/plannerContract.ts'
const root=mkdtempSync(join(tmpdir(),'ourstudio-catalog-pair-'));chmodSync(root,0o700)
const config={registryPath:join(root,'registry.sqlite'),statePath:join(root,'host.sqlite'),pairPath:join(root,'pairs.sqlite'),coreDir:join(root,'no-core'),pythonPath:process.execPath,enableWebsiteRuntime:true}
let pair;const checks=[]
const ok=(name,value)=>{assert.ok(value,name);checks.push(name)}
try{
 pair=new SitePairRegistry(config)
 const a=pair.enroll('owner-alpha','catalog-alpha',true),b=pair.enroll('owner-beta','catalog-beta',true)
 const session=pair.session(a.site,a.owner),foreign=pair.session(b.site,b.owner)
 ok('one assigned distinct Dojo and Neo per owner site',a.dojo!==b.dojo&&a.neoId!==b.neoId)
 ok('cross-owner session refused',pair.session(a.site,b.owner)===null)
 ok('canonical registry remains unavailable',pair.status(session).canonicalWebsiteWorker==='unavailable')
 const clarify=await pair.questionnaire(session,'A website',[])
 ok('catalog selectable without guessing',clarify.stage==='clarify'&&clarify.questions.some(q=>q.options.includes('Product catalog website')))
 const facts=['Catalog Fixture','Synthetic public goods list','Catalog contact only','Minimal black and white']
 const answers=questionsFor('catalog').map((q,i)=>({question:q.question,answer:facts[i]}))
 const missing=await pair.questionnaire(session,'product catalog website',answers.slice(0,3))
 ok('missing brand blocks',missing.stage==='clarify'&&missing.questions.length===1)
 const reviewed=await pair.questionnaire(session,'product catalog website',answers)
 ok('typed plan ready, not executed',reviewed.stage==='planning-complete'&&reviewed.contract.disposition==='not_executed')
 assert.throws(()=>pair.approveBuild(foreign,reviewed.review,true));checks.push('foreign review denied')
 assert.throws(()=>pair.approveBuild(session,reviewed.review,false));checks.push('explicit approval required')
 const approval=pair.approveBuild(session,reviewed.review,true)
 await assert.rejects(()=>pair.build(foreign,approval,'wrong-build'));checks.push('foreign approval denied')
 const built=await pair.build(session,approval,'catalog-build')
 ok('actual checked worker output',built.outcome.site.title===facts[0]&&built.outcome.site.textOverrides['about-title']==='Products'&&built.outcome.site.textOverrides['about-body']===facts[1]&&built.outcome.site.modules.length===0&&built.outcome.site.pricing.length===0&&built.receipt.productionAuthorized===false&&built.receipt.metrics.recipes===8&&pair.verifyReceipt(session,built.receipt))
 ok('other site receives no build',pair.read(foreign).site===null&&pair.read(foreign).worker.wakeCount===0&&!pair.verifyReceipt(foreign,built.receipt))
 assert.throws(()=>pair.approveRepair(session,'about-body',true));checks.push('present leaf cannot repair')
 pair.edit(session,'footer-top','Preserve unrelated owner edit',true)
 for(const leaf of ['about-body','footer-tagline']){
  pair.edit(session,leaf,'',true)
  const repair=pair.approveRepair(session,leaf,true)
  const repaired=await pair.repair(session,repair,'repair-'+leaf)
  ok('exact repair '+leaf,repaired.outcome.site.textOverrides[leaf]===facts[leaf==='about-body'?1:2]&&repaired.outcome.site.textOverrides['footer-top']==='Preserve unrelated owner edit'&&repaired.receipt.metrics.reused===8&&repaired.receipt.metrics.recipes===0&&pair.verifyReceipt(session,repaired.receipt))
 }
 pair.close();pair=new SitePairRegistry(config)
 const reopened=pair.session(a.site,a.owner)
 ok('durable exact state plus same logical Neo after restart',pair.read(reopened).scope.neoId===a.neoId&&pair.read(reopened).site.textOverrides['footer-tagline']===facts[2]&&pair.read(reopened).worker.wakeCount===3)
 console.log(JSON.stringify({checks:checks.length,productionAuthorized:false,canonicalRuntime:'unavailable',actualLocalNeoTasks:3}))
}finally{pair?.close();rmSync(root,{recursive:true,force:true})}
