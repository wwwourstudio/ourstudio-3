import test from 'node:test'
import assert from 'node:assert/strict'
import { graphStages, graphTimelineBlocked, graphTimelinePending, readSavedTimeline, timelineFromPlanResponse } from '../src/dependencyTimeline'

function evidence(statuses: string[]) {
  return { method: 'ourstudio.axiom.advisory-plan.v1', receiptDigest: 'a'.repeat(64), stages: graphStages.map((id,i)=>({id,status:statuses[i],privateNode:'private'})), secret: 'must not leak' }
}
test('projection accepts actual bounded waiting and ready states, strips evidence', () => {
  for(const statuses of [['waiting','pending','pending','unavailable'],['complete','waiting','pending','unavailable']]){
    const result=timelineFromPlanResponse({stage:'clarify',questions:[{}],evidence:evidence(statuses)})
    assert.deepEqual(result,{state:'waiting',steps:statuses})
    assert(!JSON.stringify(result).includes('private'))
    assert(!JSON.stringify(result).includes('receiptDigest'))
  }
  const result=timelineFromPlanResponse({stage:'planning-complete',evidence:evidence(['complete','complete','complete','unavailable'])})
  assert.deepEqual(result,{state:'plan-ready',steps:['complete','complete','complete','unavailable']})
})
test('unqualified, malformed, mismatched or fabricated stage projections never green-light',()=>{
  const valid=evidence(['complete','complete','complete','unavailable'])
  for(const value of [
    null,{}, {stage:'plan-review',evidence:valid},
    {stage:'planning-complete'},
    {stage:'planning-complete',evidence:{...valid, receiptDigest:'nope'}},
    {stage:'planning-complete',evidence:{...valid, method:'unknown'}},
    {stage:'planning-complete',evidence:{...valid, stages:[...valid.stages].reverse()}},
    {stage:'planning-complete',evidence:evidence(['complete','complete','complete','complete'])},
    {stage:'clarify',evidence:evidence(['complete','waiting','pending','unavailable']),questions:[]},
    {stage:'clarify',evidence:evidence(['complete','waiting','complete','unavailable']),questions:[{}]},
    {stage:'planning-complete',evidence:evidence(['complete','pending','complete','unavailable'])},
  ]) assert.deepEqual(timelineFromPlanResponse(value),graphTimelineBlocked('unverified'))
})
test('pending and blocked projection never advance by timer, persisted running becomes interrupted',()=>{
  assert.deepEqual(graphTimelinePending(),{state:'working',steps:['working','pending','pending','pending']})
  assert.deepEqual(readSavedTimeline(graphTimelinePending()),graphTimelineBlocked('stopped'))
  assert.equal(readSavedTimeline({state:'plan-ready',steps:['complete','complete','complete','complete']}),null)
  assert.deepEqual(readSavedTimeline({...graphTimelineBlocked(),receiptDigest:'secret'}),graphTimelineBlocked())
  assert.equal(readSavedTimeline(null),null)
})
