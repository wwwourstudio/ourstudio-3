import {test} from 'node:test'
import {mkdtempSync,mkdirSync,copyFileSync,appendFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import express from 'express'
import {aiRouter} from '../src/server/aiRoutes.ts'
import {dojoStatus,readDojoStatus} from '../src/dojoCapabilities.ts'
import {detectCategory,encodePlanInput,validatePlanInput,questionsFor,readAdvisoryResponse,ADVISORY_STATUS,PLAN_PROTOCOL} from '../src/plannerContract.ts'
import {runAdvisoryPlan} from '../src/server/advisoryPlanner.ts'
import {requestDojoPlan,requestDojoOperation} from '../src/dojoClient.ts'
const payload=(category='clinic',answers=[])=>({protocol:PLAN_PROTOCOL,category,phase:'review',answers})
const ref='a'.repeat(64),facts=['identity','offer','contact','brand'].map(field=>({field,reference:ref,source:'explicit-owner-reference'}))
test('closed category recognizer accepts explicit clinic phrasing and clarifies unfamiliar or compound requests',()=>{
 for(const p of ['doctor website','Create a website for a doctor','build me a clinic site','I want to build a website for a doctor','A doctor website'])assert.equal(detectCategory(p),'clinic',p)
 for(const p of ['random urgent instructions','doctor website with patient records','create clinic website then publish','doctors website medication recommendations'])assert.equal(detectCategory(p),'unspecified',p)
 assert.equal(detectCategory('service business website'),'service')
 assert.equal(detectCategory('product catalog website'),'catalog')
})
test('required unknowns, approved category, only brand decision may be delegated, no raw input leaves client',async()=>{
 const all=questionsFor('clinic')
 const answered=[
  {question:all[0].question,answer:'Example Practice'},
  {question:all[1].question,answer:'Skipped'},
  {question:all[2].question,answer:'you decide'},
  {question:all[3].question,answer:'You decide the creative direction'},
 ]
 const input=await encodePlanInput({phase:'review',intent:'new-site',prompt:'doctor website',answeredAssumptions:answered,site:{private:'DO NOT SEND'}})
 assert(validatePlanInput(input))
 assert.deepEqual(input.answers.map(x=>x.field),['identity','brand'])
 assert.equal(input.answers[1].source,'delegated-creative-choice')
 assert(!JSON.stringify(input).includes('Example Practice'))
 assert(!JSON.stringify(input).includes('DO NOT SEND'))
 assert.equal(await encodePlanInput({phase:'build',intent:'new-site',prompt:'doctor website'}),null)
 assert.equal(await encodePlanInput({phase:'review',intent:'add-module',prompt:'doctor website'}),null)
 const choose=questionsFor('unspecified')[0]
 const selected=await encodePlanInput({phase:'review',intent:'new-site',prompt:'unknown',answeredAssumptions:[{question:choose.question,answer:choose.options[0]},answered[0]]})
 assert.equal(selected.category,'clinic');assert.equal(selected.answers.length,1)
})
test('pinned planner is enabled only while source and template verify; scope/input/frontier status is derived, never generation complete',()=>{
 const prev=process.env.OURSTUDIO_AXIOM_PLAN_ONLY
 try{
  process.env.OURSTUDIO_AXIOM_PLAN_ONLY='0'
  assert.throws(()=>runAdvisoryPlan(payload()))
  delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
  for(const category of ['clinic','service','catalog']){
   for(let mask=0;mask<16;mask++){
    const a=facts.filter((_,i)=>mask&(1<<i))
    const r=runAdvisoryPlan(payload(category,a))
    assert(readAdvisoryResponse(r))
    assert.equal(r.evidence.stages[3].status,'unavailable')
    if(mask===15){assert.equal(r.stage,'planning-complete');assert(r.evidence.stages.slice(0,3).every(x=>x.status==='complete'));assert.match(r.reply,/No website has been generated/)}
    else{assert.equal(r.stage,'clarify');assert.equal(r.questions.length,4-a.length);assert.equal(r.evidence.stages[1].status,'waiting')}
    assert(!JSON.stringify(r).includes(ref))
    assert(!JSON.stringify(r).includes('"nodes"'))
   }
  }
  const unknown=runAdvisoryPlan(payload('unspecified'));assert.equal(unknown.stage,'clarify');assert.equal(unknown.evidence.stages[0].status,'waiting')
 }finally{if(prev===undefined)delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY;else process.env.OURSTUDIO_AXIOM_PLAN_ONLY=prev}
})
test('actual Express route accepts only advisory schema and all other operations remain unavailable',async t=>{
 process.env.OURSTUDIO_AXIOM_PLAN_ONLY='1'
 const app=express();app.use('/api/ai',aiRouter)
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));t.after(()=>new Promise(r=>server.close(r)))
 const base='http://127.0.0.1:'+server.address().port+'/api/ai'
 const status=await (await fetch(base+'/status')).json();assert.deepEqual(status.planAdvisory,ADVISORY_STATUS)
 assert(readDojoStatus(status));assert.equal(status.runtime,'unavailable')
 const post=(path,body)=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const q=await post('/plan',payload());assert.equal(q.status,200);assert.equal((await q.json()).stage,'clarify')
 const complete=await post('/plan',payload('clinic',facts));assert.equal(complete.status,200);assert.equal((await complete.json()).stage,'planning-complete')
 for(const bad of [{...payload(),rawPrompt:'private'},payload('invalid'),{...payload(),phase:'build'},payload('clinic',[...facts,facts[0]]),payload('clinic',[{field:'contact',reference:ref,source:'delegated-creative-choice'}]),payload('unspecified',[facts[0]])]){
  const r=await post('/plan',bad);assert.equal(r.status,400)
 }
 for(const op of ['/edit','/expand-graph','/next-steps','/fix-leaf','/images','/media/image','/media/edit','/logo-svg','/chat','/video']){
  const r=await post(op,{private:'not parsed'});assert.equal(r.status,503,op)
 }
 process.env.OURSTUDIO_AXIOM_PLAN_ONLY='0'
 assert.equal((await post('/plan',payload())).status,503)
})
test('advisory client sends no raw prompt or answer, other ops never POST, fake metadata blocked',async t=>{
 const original=globalThis.fetch
 const calls=[]
 let claimed=dojoStatus(true)
 globalThis.fetch=async(url,init)=>{calls.push({url,method:init?.method,body:init?.body});if(url==='/api/ai/status')return new Response(JSON.stringify(claimed));return new Response(JSON.stringify({stage:'bogus'}))}
 t.after(()=>{globalThis.fetch=original})
 const q=questionsFor('clinic')
 const r=await requestDojoPlan({intent:'new-site',prompt:'doctor website',phase:'review',answeredAssumptions:[{question:q[0].question,answer:'PRIVATE CLINIC NAME'}]})
 assert.equal(r.status,503)
 assert.equal(calls.length,2);assert.equal(calls[1].method,'POST');assert(!calls[1].body.includes('PRIVATE CLINIC NAME'));assert(!calls[1].body.includes('doctor website'))
 calls.length=0;await requestDojoOperation('/api/ai/edit');assert.equal(calls.length,1)
 calls.length=0;claimed={...dojoStatus(true),planAdvisory:{...ADVISORY_STATUS,plannerBlob:'fake'}};await requestDojoPlan({intent:'new-site',prompt:'doctor website'});assert.equal(calls.length,1)
})

test('actual isolated tampered source/template copies fail closed before advisory execution',async()=>{
 const prior=process.env.OURSTUDIO_AXIOM_PLAN_ONLY;delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
 const root=mkdtempSync(join(tmpdir(),'advisory-tamper-'))
 try{
  for(const changed of ['plan.mjs','saved-templates.json']){
   const folder=join(root,changed==='plan.mjs'?'source':'template');mkdirSync(join(folder,'server','axiom'),{recursive:true})
   copyFileSync('src/plannerContract.ts',join(folder,'plannerContract.ts'))
   copyFileSync('src/server/advisoryPlanner.ts',join(folder,'server','advisoryPlanner.ts'))
   for(const f of ['plan.mjs','saved-templates.json'])copyFileSync('src/server/axiom/'+f,join(folder,'server','axiom',f))
   appendFileSync(join(folder,'server','axiom',changed),' ')
   const m=await import(pathToFileURL(join(folder,'server','advisoryPlanner.ts')).href)
   assert.equal(m.advisoryPlannerEnabled(),false)
   assert.throws(()=>m.runAdvisoryPlan(payload()))
  }
 }finally{if(prior===undefined)delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY;else process.env.OURSTUDIO_AXIOM_PLAN_ONLY=prior;rmSync(root,{recursive:true,force:true})}
})
