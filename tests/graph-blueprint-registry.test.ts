import assert from 'node:assert/strict'
import {test} from 'node:test'
import {graphBlueprintDescriptors,loadGraphBlueprint,parseBlueprintRequest} from '../src/graphBlueprintRegistry'
import {proposeBlueprintGraph} from '../src/blueprintGraphReview'
import {EMPTY_MATRIX_DRAFT,applyMatrixCommand,validateMatrixDraft} from '../src/matrixGraphDraft'
import {admittedNaturalReview} from '../src/naturalGraphPlanner'
test('selected blueprints have pinned exact counts/depth/digests and are valid protected planned graphs',async()=>{
 const descriptors=graphBlueprintDescriptors('protected')
 assert.deepEqual(descriptors.slice(0,6).map(d=>[d.records,d.depth]),[[192,7],[32,7],[43,7],[48,9],[37,7],[49,7]])
 assert.equal(descriptors.reduce((n,d)=>n+d.records,0),819)
 assert.equal(new Set(descriptors.map(d=>d.digest)).size,21)
 assert.deepEqual(graphBlueprintDescriptors('site-scoped'),[])
 assert.deepEqual(parseBlueprintRequest('Show graph blueprints'),{kind:'blueprint-list'})
 assert.deepEqual(parseBlueprintRequest('Show graph blueprint project-audit-v1'),{kind:'blueprint-show',query:'project-audit-v1'})
 assert.equal(parseBlueprintRequest('Create this blueprint'),null)
 for(const d of descriptors){
  const loaded=await loadGraphBlueprint(d.id,EMPTY_MATRIX_DRAFT,'protected',()=>true)
  assert.deepEqual(loaded.descriptor,d);assert(loaded.command.kind==='create');assert.equal(loaded.command.parent,d.parent)
  const proposal=applyMatrixCommand(EMPTY_MATRIX_DRAFT,loaded.command);assert.equal(proposal.created,d.records);assert(validateMatrixDraft(proposal.draft))
 }
 assert.equal(EMPTY_MATRIX_DRAFT.records.length,0)
 await assert.rejects(()=>loadGraphBlueprint('project-audit-v1',EMPTY_MATRIX_DRAFT,'site-scoped',()=>true),/authorized blueprint/)
 await assert.rejects(()=>loadGraphBlueprint('project-audit-v1',EMPTY_MATRIX_DRAFT,'protected',()=>false),/authority/)
})
test('blueprint inspection has no writes and explicit owner/revision digest approval; duplicate root fails closed',async()=>{
 const selected=await proposeBlueprintGraph('fixture-owner',EMPTY_MATRIX_DRAFT,'project-audit-v1',()=>true)
 assert(selected.review);assert.equal(selected.review.card.blueprint?.records,192);assert.equal(selected.review.card.blueprint?.depth,7);assert.equal(selected.review.card.parent.id,'matrix-v4-1');assert(!('owner' in selected.review.card))
 assert.equal(EMPTY_MATRIX_DRAFT.revision,0)
 const command=await admittedNaturalReview(selected.review,'fixture-owner',EMPTY_MATRIX_DRAFT,selected.review.digest)
 const applied=applyMatrixCommand(EMPTY_MATRIX_DRAFT,command);assert.equal(applied.draft.records.length,192)
 const duplicate=await proposeBlueprintGraph('fixture-owner',applied.draft,'project-audit-v1',()=>true)
 assert(!duplicate.review);assert.match(duplicate.message,/cannot be instantiated/)
 await assert.rejects(()=>admittedNaturalReview(selected.review!,'other-owner',EMPTY_MATRIX_DRAFT,selected.review!.digest),/stale/)
 await assert.rejects(()=>admittedNaturalReview(selected.review!,'fixture-owner',applied.draft,selected.review!.digest),/stale/)
})
