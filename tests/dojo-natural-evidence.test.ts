import assert from 'node:assert/strict'
import test from 'node:test'
import {classifyEvidenceQuestion,lookupSiteEvidence,snapshotSiteEvidence,verifySiteEvidence} from '../src/dojoEvidenceQuestion'
import {buildDependencyMap} from '../src/dependencyMap'
import {original,normalizeSite} from '../src/builderData'
import {normalizeResearchResponse,researchReply,retrieveResearch} from '../src/neoResearch'
const site={...normalizeSite(original),title:'Secret Private Studio'}
test('ordinary questions route only public topic; private context stays local; edits untouched',()=>{
 const publicQuestion=classifyEvidenceQuestion('What is WebGPU?',site)
 assert.deepEqual(publicQuestion,{kind:'public',intent:{topic:'WebGPU',providers:['wikipedia','crossref','github']}})
 assert.equal(classifyEvidenceQuestion('How does CSS Grid work?',site).kind,'public')
 assert.equal(classifyEvidenceQuestion('Why is my website broken?',site).kind,'site')
 assert.equal(classifyEvidenceQuestion('What is Secret Private Studio missing?',site).kind,'site')
 assert.equal(classifyEvidenceQuestion('Research password abc',site).kind,'blocked')
 assert.equal(classifyEvidenceQuestion('What is WebGPU?',site,true).kind,'site')
 assert.equal(classifyEvidenceQuestion('Add an About section',site).kind,'none')
 assert.equal(classifyEvidenceQuestion('How can you fix my headline?',site).kind,'none')
 assert.equal(classifyEvidenceQuestion('Can you fix my headline?',site).kind,'none')
})
test('local Neo evidence is bounded and checked against exact graph',()=>{
 const graph=buildDependencyMap(site),snapshot=snapshotSiteEvidence(site.title,graph),question='What pages does my site have?'
 const result=lookupSiteEvidence(question,snapshot)
 assert.equal(result.siteChanged,false);assert(result.nodes.length>0);assert(result.nodes.every(n=>graph.nodeMap[n.id]))
 assert(verifySiteEvidence(question,snapshot,[],result));assert(!verifySiteEvidence(question,snapshot,[],{...result,summary:'invented'}))
 const missing=lookupSiteEvidence('What is ZZZZZZZZZZZ?',snapshot)
 assert.equal(missing.missingLeaf,'neo.site-graph.lookup')
})
test('public sources contribute short retrieved excerpts and failures identify exact leaves',async()=>{
 const out=normalizeResearchResponse('wikipedia',{query:{pages:{123:{pageid:123,title:'WebGPU',extract:'WebGPU is a graphics and compute API.'}}}})
 assert.match(out[0].detail,/WebGPU is a graphics/);assert.equal(out[0].url,'https://en.wikipedia.org/?curid=123')
 const result=await retrieveResearch({topic:'WebGPU',providers:['wikipedia']},async()=>Response.json({query:{pages:{123:{pageid:123,title:'WebGPU',extract:'WebGPU is a graphics and compute API.'}}}}))
 assert.match(researchReply(result),/WebGPU is a graphics/)
 const failed=await retrieveResearch({topic:'WebGPU',providers:['wikipedia']},async()=>new Response('',{status:503}));assert.match(researchReply(failed),/neo\.public-source\.wikipedia unavailable/)
})
