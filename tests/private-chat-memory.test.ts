import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createBlankProject} from '../src/projectStorage'
import {encodePlanInputWithBinding,questionsFor} from '../src/plannerContract'
import {runAdvisoryPlan} from '../src/server/advisoryPlanner'
import {createLocalBuildPlan,compileApprovedGraph} from '../src/graphSiteCompiler'
import {preparePrivateChatMemory,restorePrivateChatMemory,retrievePrivateMemoryRange} from '../src/privateChatMemory'
import {canonicalJson} from '../src/releaseProtocol'
const current=()=>true
async function fixture(){
 const p=createBlankProject();const scope={ownerScope:'fixture-owner',projectId:p.id,sessionId:'fixture-session'}
 const qs=questionsFor('clinic'),answers=['Synthetic Clinic','Owner public services','Public contact example.invalid','Clean blue and white']
 const binding=await encodePlanInputWithBinding({intent:'new-site',phase:'review',prompt:'doctor website',answeredAssumptions:qs.map((q,i)=>({question:q.question,answer:answers[i]}))});assert(binding)
 const advisory=runAdvisoryPlan(binding.input);assert.equal(advisory.stage,'planning-complete');assert(advisory.stage==='planning-complete')
 const plan=await createLocalBuildPlan(p.id,0,advisory.evidence,binding)
 const compiled=await compileApprovedGraph(plan,{projectId:p.id,baseVersion:0,planSeal:plan.seal,explicit:true})
 p.versions.push({site:compiled.site,label:'Approved draft'});p.current=1
 p.messages.push({prompt:'fixture approval',reply:'Local build',localBuildPlan:plan,localBuildReceipt:compiled.receipt,versionIndex:1})
 return {p,scope,answers}
}
test('1000+ synthetic turns: bounded artifact, recover exact owner decisions and unstructured text, repeat idempotent',async()=>{
 const {p,scope,answers}=await fixture()
 assert.equal(await preparePrivateChatMemory(p,scope,current),null)
 for(let i=0;i<1500;i++)p.messages.push({prompt:'Synthetic unresolved prose '+i+' '+('a'.repeat(300)),reply:'Do not interpret arbitrary content '+i+' '+' b'.repeat(100)})
 const original=canonicalJson(p),start=performance.now(),memory=await preparePrivateChatMemory(p,scope,current);assert(memory)
 assert.equal(memory.artifact.archive.count,1477);assert.equal(memory.recent.length,24);assert.equal(memory.artifact.facts.length,4)
 assert.deepEqual(memory.artifact.facts.map(f=>f.value),answers)
 assert.equal(memory.artifact.reviewCount,1476);assert.equal(memory.artifact.status,'partial-review-required')
 assert(!canonicalJson(memory.artifact).includes('Synthetic unresolved prose'))
 assert.equal(canonicalJson(p),original)
 const recovered=await retrievePrivateMemoryRange(p,scope,memory.artifact,memory.ranges[0],current);assert.deepEqual(recovered,p.messages.slice(0,100))
 const repeated=await restorePrivateChatMemory(p,scope,memory.artifact,current);assert.deepEqual(repeated.artifact,memory.artifact)
 const artifactBytes=Buffer.byteLength(canonicalJson(memory.artifact)),recentBytes=Buffer.byteLength(canonicalJson(memory.recent)),rangeBytes=Buffer.byteLength(canonicalJson(memory.ranges))
 assert(artifactBytes<8000);assert(artifactBytes+recentBytes+rangeBytes<memory.transcriptBytes*.1)
 console.log({turns:p.messages.length,transcriptBytes:memory.transcriptBytes,artifactBytes,recentBytes,rangeBytes,elapsedMs:Math.round(performance.now()-start)})
 p.messages.push({prompt:'New synthetic prompt',reply:'New result'})
 await assert.rejects(restorePrivateChatMemory(p,scope,memory.artifact,current),/stale/)
 const next=await preparePrivateChatMemory(p,scope,current);assert(next);assert.equal(next.artifact.archive.count,1478);assert.deepEqual(next.artifact.facts,memory.artifact.facts)
 assert.notEqual(next.artifact.digest,memory.artifact.digest)
})
test('different owner/project/session, stale current version, altered facts, mutated archive range, corrupted receipt all fail closed',async()=>{
 const {p,scope}=await fixture();for(let i=0;i<80;i++)p.messages.push({prompt:'x',reply:'y'})
 const m=await preparePrivateChatMemory(p,scope,current);assert(m)
 await assert.rejects(restorePrivateChatMemory(p,{...scope,ownerScope:'other'},m.artifact,current),/scope/)
 await assert.rejects(restorePrivateChatMemory(p,{...scope,projectId:'other'},m.artifact,current),/scope/)
 await assert.rejects(restorePrivateChatMemory(p,scope,m.artifact,()=>false),/scope/)
 const fabricated=structuredClone(m.artifact);fabricated.facts[0].value='Invented facts'
 await assert.rejects(restorePrivateChatMemory(p,scope,fabricated,current),/corrupted/)
 await assert.rejects(retrievePrivateMemoryRange(p,scope,m.artifact,{...m.ranges[0],endExclusive:1},current),/range invalid/)
 p.current=0;await assert.rejects(restorePrivateChatMemory(p,scope,m.artifact,current),/stale/)
 p.current=1;p.messages[0].localBuildReceipt!.rows[0].artifact='a'.repeat(64)
 const corrupt=await preparePrivateChatMemory(p,scope,current);assert(corrupt);assert.equal(corrupt.artifact.facts.length,0);assert.equal(corrupt.artifact.reviewCount,57)
})
test('oversized recent message is indexed, not inserted into bounded context; raw text survives exact retrieval',async()=>{
 const {p,scope}=await fixture();p.messages.push({prompt:'oversized private fixture '+'x'.repeat(150_000),reply:'preserve'})
 const m=await preparePrivateChatMemory(p,scope,current);assert(m);assert.equal(m.recent.length,0);assert.equal(m.artifact.archive.count,2);assert(!canonicalJson(m.artifact).includes('oversized private fixture'))
 assert.deepEqual(await retrievePrivateMemoryRange(p,scope,m.artifact,m.ranges[0],current),p.messages)
})
