import test from 'node:test'
import assert from 'node:assert/strict'
import {skillCatalog,BROWSER_SKILL_IDS,demoSkillRequest,planSkillGraph,retainSkillReceipt} from '../src/neoSkillRegistry'
import {executeSkill} from '../src/neoSkillKernels'
import {verifySkillResult} from '../src/neoSkillVerifier'
import {createSkillStudyQueue,startSkillJob,completeSkillJob,saveSkillStudyQueue,loadSkillStudyQueue,importSkillReferences,tutorialStudyGraph} from '../src/neoSkillStudyQueue'
const scope='a'.repeat(64)
test('installed original primitives independently verify and form parallel leaves',()=>{
 assert.equal(skillCatalog.length,17)
 const inputs=BROWSER_SKILL_IDS.map(demoSkillRequest)
 const graph=planSkillGraph(inputs)
 assert.equal(graph.filter(n=>n.id.startsWith('neo:')).length,4)
 for(const request of inputs){const result=executeSkill(request);assert(verifySkillResult(request,result));assert(!verifySkillResult(request,{}))}
})
test('durable scope-separated receipts restore, tampered result fails',async()=>{
 const storage={value:'',getItem(){return this.value},setItem(_k:string,v:string){this.value=v}}
 let q=await createSkillStudyQueue(scope)
 const job=q.jobs.find(x=>x.primitiveId)!
 assert.equal(q.jobs.filter(x=>x.state==='queued-numeric').length,4)
 q=startSkillJob(q,job.id)
 const request=demoSkillRequest(job.primitiveId!),result=executeSkill(request),receipt=await retainSkillReceipt(scope,'example',request,result)
 q=await completeSkillJob(q,job.id,{result,receipt})
 saveSkillStudyQueue(q,storage)
 assert.equal((await loadSkillStudyQueue(scope,storage)).jobs.find(x=>x.id===job.id)?.state,'numeric-verified')
 const corrupted=JSON.parse(storage.value);corrupted.jobs.find((x:any)=>x.id===job.id).result={};storage.value=JSON.stringify(corrupted)
 assert.equal((await loadSkillStudyQueue(scope,storage)).jobs.find(x=>x.id===job.id)?.state,'failed-numeric')
})
test('metadata-only reference leaves are durable and distinct, never executable',async()=>{
 let q=await createSkillStudyQueue(scope)
 const tutorialUrl='https://tympanus.net/codrops/example/'
 q=await importSkillReferences(q,[{cardId:'a',title:'Example',tutorialUrl},{cardId:'b',title:'Example',tutorialUrl}])
 const [a,b]=q.jobs.slice(-2)
 assert.notEqual(a.logicalInstanceId,b.logicalInstanceId);assert.equal(a.state,'reference-only');assert.throws(()=>startSkillJob(q,a.id))
 assert.equal(tutorialStudyGraph(a).at(-1)?.state,'pending')
 await assert.rejects(importSkillReferences(q,[{cardId:'a',title:'Example',tutorialUrl:'https://tympanus.net.evil.invalid/codrops/'}]))
 assert.equal(q.fullTutorialsVerified,0)
})
