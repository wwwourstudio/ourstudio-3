import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {encodePlanInputWithBinding,questionsFor} from '../src/plannerContract.ts'
import {runAdvisoryPlan} from '../src/server/advisoryPlanner.ts'
import {createLocalBuildPlan} from '../src/graphSiteCompiler.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await vite.listen()
const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const ctx=await browser.newContext(),external=[],posts=[]
 await ctx.route('**/*',r=>{
  const req=r.request()
  if(new URL(req.url()).origin!==origin){external.push(req.url());return r.abort()}
  if(req.method()==='POST')posts.push(req.url())
  return r.continue()
 })
 const page=await ctx.newPage(),peer=await ctx.newPage()
 const errors=[]
 for(const tab of [page,peer]){
  tab.on('pageerror',e=>errors.push(e.message))
  await tab.goto(origin+'/src/localMatrixPolicy.ts')
  await tab.evaluate(async()=>{window.matrix=await import('/src/localMatrixPolicy.ts')})
 }
 const binding=await encodePlanInputWithBinding({intent:'new-site',phase:'review',prompt:'doctor website',answeredAssumptions:questionsFor('clinic').map(({question},i)=>({question,answer:['Synthetic Care','Public wellness services','Contact care@example.invalid','Warm neutral'][i]}))})
 assert(binding)
 const plan=await createLocalBuildPlan('proj-test-matrix',0,runAdvisoryPlan(binding.input).evidence,binding)
 const approval={projectId:plan.projectId,baseVersion:0,planSeal:plan.seal,explicit:true}
 await page.evaluate(async()=>{window.compute=await import('/src/localCompute.ts')})
 // Real Dojo dispatch must respect the Matrix lease already held by another site/tab.
 await peer.evaluate(()=>{window.held=window.matrix.withLocalMatrixLease(async()=>{await new Promise(r=>window.release=r)})})
 await peer.waitForFunction(()=>typeof window.release==='function')
 await assert.rejects(page.evaluate(({plan,approval})=>window.compute.runLocalGraph(plan,approval,()=>{}),{plan,approval}),/compute is busy/)
 await peer.evaluate(()=>window.release());await peer.evaluate(()=>window.held)
 const {run,progress}=await page.evaluate(async({plan,approval})=>{
    const progress=[]
    const run=await window.compute.runLocalGraph(plan,approval,event=>progress.push(event))
    return {run,progress}
 },{plan,approval})
 assert.equal(run.result.site.title,'Synthetic Care')
 assert.equal(run.result.receipt.rows.length,8)
 assert.equal(run.execution.siteDigest,run.result.receipt.siteDigest)
 assert.equal(run.execution.policy,'matrix.local-admission.v1')
 assert.equal(run.execution.workUnitsUpperBound,8)
 assert.equal(run.execution.criticalPathUnits,3)
 assert.equal(run.execution.leaseScope,'same-origin')
 assert.equal(run.execution.concurrency,1)
 assert(run.execution.inputBytes>0&&run.execution.inputBytes<=run.execution.maxInputBytes)
 assert.equal(progress.filter(x=>x.phase==='checked').length,8)
 await assert.rejects(page.evaluate(({plan,approval})=>window.compute.runLocalGraph(plan,{...approval,explicit:false},()=>{}),{plan,approval}),/Approve the current plan/)
 const repaired=await page.evaluate(async({plan,approval,result})=>{
   const site=structuredClone(result.site)
   site.textOverrides['about-body']=''
   site.textOverrides['footer-top']='Keep this exact edit'
   return window.compute.runLocalRepair(site,plan,approval,'about-body',result.receipt)
 },{plan,approval,result:run.result})
 assert.equal(repaired.result.site.textOverrides['about-body'],'Public wellness services')
 assert.equal(repaired.result.site.textOverrides['footer-top'],'Keep this exact edit')
 assert.equal(repaired.execution.operation,'repair')
 assert.equal(repaired.execution.leaseScope,'same-origin')
 assert.deepEqual(external,[]);assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
 console.log('PASS actual browser Dojo → Matrix admission → Neo worker → independent verifier, competing tab denied, explicit approved build + scoped repair, zero provider dispatch; execution:',JSON.stringify(run.execution))
 await ctx.close()
}finally{await browser.close();await vite.close()}
