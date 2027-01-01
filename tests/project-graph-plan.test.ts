import {test} from 'node:test'
import assert from 'node:assert/strict'
import {projectGraphIdentity} from '../src/project-graph/identity'
import {emptyProjectGraph,applyProjectGraphCommand} from '../src/project-graph/draft'
import {parseProjectGraphRequest,proposeProjectGraphPlan,admitProjectGraphReview} from '../src/project-graph/plan'
import {projectGraphProjection} from '../src/project-graph/projection'
const identity=(projectId:string)=>projectGraphIdentity({ownerUid:'fixture-owner',providerNamespace:'fixture',projectId,revision:'a'.repeat(64)})
test('bounded ordinary graph review is project-bound and remains planned',async()=>{
 const a=emptyProjectGraph(await identity('proj-aaaa')),b=emptyProjectGraph(await identity('proj-bbbb'))
 const req=parseProjectGraphRequest('Plan a workflow for Booking under Project graph')
 assert(req?.kind==='natural-plan')
 const proposal=await proposeProjectGraphPlan(a,'Alpha Studio',req.intent);assert(proposal.review)
 assert.match(proposal.message,/Plan for Alpha Studio/)
 assert.match(proposal.message,/No source, site, service or provider changed/)
 assert.equal(a.records.length,0)
 const command=await admitProjectGraphReview(proposal.review,a,proposal.review.digest)
 await assert.rejects(admitProjectGraphReview(proposal.review,b,proposal.review.digest))
 const result=applyProjectGraphCommand(a,a.identity,command)
 await assert.rejects(admitProjectGraphReview(proposal.review,result.draft,proposal.review.digest))
 const view=projectGraphProjection(result.draft,'Alpha Studio');assert.equal(view.root.id,a.identity.rootId);assert.equal(view.root.label,'Alpha Studio');assert.equal(view.compiled,false);assert.equal(view.okCount,0)
 assert.equal(view.root.children[0].label,'Booking')
 assert.equal(parseProjectGraphRequest('Add booking to my website'),null)
 const unknown=parseProjectGraphRequest('Plan a workflow for unknown custom system under Project graph');assert(unknown?.kind==='natural-plan')
 assert.equal((await proposeProjectGraphPlan(a,'Alpha Studio',unknown.intent)).review,undefined)
})
