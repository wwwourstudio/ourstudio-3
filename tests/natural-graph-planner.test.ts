import assert from 'node:assert/strict'
import {test} from 'node:test'
import {parseNaturalGraphRequest,proposeNaturalGraph,admittedNaturalReview,suggestNaturalSiteFeature} from '../src/naturalGraphPlanner'
import {EMPTY_MATRIX_DRAFT,applyMatrixCommand,parseMatrixGraphCommand} from '../src/matrixGraphDraft'
const owner='owner-fixture',prepare=(s:string)=>{const r=parseNaturalGraphRequest(s);assert(r?.kind==='natural-plan');return r.intent}
test('natural retrieval uses real graph identity and only one explicit reviewed reference',async()=>{
 const draft=structuredClone(EMPTY_MATRIX_DRAFT)
 const plan=await proposeNaturalGraph(owner,draft,prepare('Plan a workflow called Owner intake review under Planning intelligence using Context intake; input: owner request; output: reviewed scope; check: no cross-scope references'))
 assert(plan.review);assert.equal(plan.review.command.kind,'create');assert(plan.review.command.kind==='create');assert.equal(plan.review.card.digest,plan.review.digest);assert.equal(plan.review.card.parent.id,'matrix-v5-189');assert.equal(plan.review.card.reuse?.id,'matrix-v5-190');assert(!('owner' in plan.review.card));assert.equal(plan.review.command.parent,'matrix-v5-189');assert.deepEqual(plan.review.command.spec.requires,['matrix-v5-190'])
 assert.deepEqual(plan.review.command.spec.inputs,['owner request']);assert.equal(draft.revision,0);assert.equal(draft.records.length,0)
 const cmd=await admittedNaturalReview(plan.review,owner,draft,plan.review.digest)
 const saved=applyMatrixCommand(draft,cmd);assert.equal(saved.created,1);assert.deepEqual(saved.draft.records[0].requires,['matrix-v5-190'])
 await assert.rejects(()=>admittedNaturalReview(plan.review!,owner,saved.draft,plan.review!.digest),/stale/)
 await assert.rejects(()=>admittedNaturalReview(plan.review!,'other',draft,plan.review!.digest),/stale/)
 await assert.rejects(()=>admittedNaturalReview(plan.review!,owner,draft,'a'.repeat(64)),/stale/)
 assert.equal(parseNaturalGraphRequest('Build me a website'),null);assert.deepEqual(parseNaturalGraphRequest('Cancel graph plan '+plan.review.digest),{kind:'natural-cancel',digest:plan.review.digest});assert.equal(parseNaturalGraphRequest('Create graph: {"parent":"x"}'),null)
})
test('unknown capability remains blocked until owner-defined atomic contract; no invented implementation',async()=>{
 const draft=structuredClone(EMPTY_MATRIX_DRAFT)
 const vague=await proposeNaturalGraph(owner,draft,prepare('Plan a graph for Quantum widget simulation under Planning intelligence'))
 assert(!vague.review);assert.match(vague.message,/input, expected output and one check/)
 const exact=await proposeNaturalGraph(owner,draft,prepare('Plan a graph called Quantum widget simulation under Planning intelligence; input: state vector; output: predicted state; check: known fixture parity'))
 assert(exact.review);assert(exact.review.command.kind==='create');assert.deepEqual(exact.review.command.spec.requires,[]);assert.match(exact.review.command.spec.purpose??'',/implementation and verification are not yet available/)
 const scoped=await proposeNaturalGraph(owner,draft,prepare('Plan a workflow called Forbidden cross scope under design-v2-10266 using Context intake'))
 assert(!scoped.review);assert.match(scoped.message,/same authorized scope/)
 const ambiguous=applyMatrixCommand(draft,parseMatrixGraphCommand('Add branch Context intake under matrix-v5-197')!).draft
 const a=await proposeNaturalGraph(owner,ambiguous,prepare('Plan a workflow called New test under Planning intelligence using Context intake'))
 assert(!a.review);assert.match(a.message,/exact reusable dependency/)
 const duplicate=await proposeNaturalGraph(owner,draft,prepare('Plan a workflow called Context intake under Planning intelligence'))
 assert(!duplicate.review);assert.match(duplicate.message,/already exists/)
 const cycle=await proposeNaturalGraph(owner,draft,prepare('Plan a workflow called Cycle test under Context intake using Planning intelligence'))
 assert(!cycle.review);assert.match(cycle.message,/ancestor/)
 const noParent=await proposeNaturalGraph(owner,draft,prepare('Plan a graph called Natural task under Planning something'))
 assert(!noParent.review);assert.match(noParent.message,/Candidates:/)
})

test('ordinary site-specific booking language derives actual typed requirements, asks for site scope and does not mutate',()=>{
 const r=parseNaturalGraphRequest('I want to add a booking service to my photography website')
 assert(r?.kind==='natural-site-suggestion');assert.equal(r.feature,'a booking service')
 const draft=structuredClone(EMPTY_MATRIX_DRAFT),msg=suggestNaturalSiteFeature(draft,r.feature,r.site)
 assert.match(msg,/Booking:.*Availability, Reservation.*Authoritative availability, Reservation confirmation/)
 assert.match(msg,/Booking \[design-538\]/);assert.match(msg,/booking@1 is not a production service/);assert.match(msg,/exact site Admin/);assert.match(msg,/No graph or site changed/)
 assert.equal(draft.revision,0);assert.equal(draft.records.length,0)
 assert.equal(parseNaturalGraphRequest('I do not want to add booking to my photography website'),null)
 const unknown=parseNaturalGraphRequest('Add a quantum widget to my photography website');assert(unknown?.kind==='natural-site-suggestion');assert.match(suggestNaturalSiteFeature(draft,unknown.feature,unknown.site),/clarify the exact capability/)
})
