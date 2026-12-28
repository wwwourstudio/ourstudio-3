import test from 'node:test'
import assert from 'node:assert/strict'
import { artifactFromAdvisoryResponse, readSavedImplementationPlan, submittedAnswerLabel } from '../src/implementationPlanArtifact'
import { questionsFor, PLAN_PROTOCOL } from '../src/plannerContract'
import { graphStages } from '../src/dependencyTimeline'
const questions=questionsFor('clinic')
const response=(stage:'clarify'|'planning-complete',missing=questions)=>({
  stage,reply:'Actual advisory scope',...(stage==='clarify'?{questions:missing}:{}),
  evidence:{method:PLAN_PROTOCOL,receiptDigest:'a'.repeat(64),stages:graphStages.map((id,i)=>({id,status:(stage==='clarify'?['complete','waiting','pending','unavailable']:['complete','complete','complete','unavailable'])[i]}))},
})
const decisions=questions.map((q,i)=>({question:q.question,answer:['Example Clinic','Public service','Public contact','You decide the creative direction'][i]}))
test('advisory snapshot retains only actual accepted and outstanding choices, no graph evidence',()=>{
 const partial=artifactFromAdvisoryResponse(response('clarify',questions.slice(1)), 'I want to build a website for a doctor', [decisions[0],{...decisions[1],answer:'Skipped'}])
 assert(partial)
 assert.equal(partial.state,'waiting')
 assert.deepEqual(partial.decisions,[decisions[0]])
 assert.deepEqual(partial.questions,questions.slice(1).map(q=>q.question))
 assert(!JSON.stringify(partial).includes('receiptDigest'))
 const ready=artifactFromAdvisoryResponse(response('planning-complete'), 'I want to build a website for a doctor', decisions)
 assert(ready)
 assert.equal(ready.state,'plan-ready');assert.equal(ready.timeline.steps[3],'unavailable')
 assert.deepEqual(readSavedImplementationPlan(JSON.parse(JSON.stringify(ready))),ready)
})
test('missing, skipped or malformed responses cannot yield ready artifacts',()=>{
 assert.equal(artifactFromAdvisoryResponse(response('planning-complete'), 'I want to build a website for a doctor', decisions.slice(0,3)),null)
 assert.equal(artifactFromAdvisoryResponse(response('planning-complete'), 'I want to build a website for a doctor', [...decisions.slice(0,3),{...decisions[3],answer:'Skipped'}]),null)
 assert.equal(artifactFromAdvisoryResponse({stage:'planning-complete',reply:'fake'},'clinic website',decisions),null)
 const ready=artifactFromAdvisoryResponse(response('planning-complete'), 'I want to build a website for a doctor', decisions)!
 assert.equal(readSavedImplementationPlan({...ready,timeline:{state:'plan-ready',steps:['complete','complete','complete','complete']}}),null)
 assert.equal(readSavedImplementationPlan({...ready,questions:[questions[0].question]}),null)
 assert.equal(submittedAnswerLabel('Skipped',true),'Not answered · required')
 assert.equal(submittedAnswerLabel('unknown',true),'Unresolved · required')
 assert.equal(submittedAnswerLabel('You decide the creative direction',true),'You decide the creative direction')
})
