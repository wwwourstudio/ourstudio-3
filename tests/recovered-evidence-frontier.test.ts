import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createHash} from 'node:crypto'
import {getAxiomEvidencePins,evidenceFrontierEnabled,createPinnedEvidencePlanner,computePinnedClaimBinding,type EvidenceGraph,type EvidenceReviewNode} from '../src/server/axiomEvidenceAdapter'
const digest=(s:string)=>createHash('sha256').update(s).digest('hex')
function fixture(){
 const scope={siteId:'site_a',principalId:'owner_a',dojoId:'dojo_a',manifestDigest:digest('manifest')}
 const node:EvidenceReviewNode={id:'header',kind:'navigation',goal:'header',claim:digest('header'),producer:'neo_worker',deps:[],required:['brand'],childOf:null}
 const graph:EvidenceGraph={id:'g_one',revision:0,nodes:[node],premises:['prem_brand'],checks:['chk_header'],failures:[]}
 const bound=computePinnedClaimBinding(scope,graph,node,['prem_brand'],[])
 const records:Record<string,Record<string,unknown>>={}
 const record=(id:string,r:Record<string,unknown>)=>records[id]={id,...scope,graphId:graph.id,artifact:digest(id),checker:'independent_verifier',...r}
 record('prem_brand',{type:'premise',premise:'brand',outcome:'verified'})
 record('chk_header',{type:'claim',node:'header',binding:bound,outcome:'verified'})
 const planner=createPinnedEvidencePlanner({registry:{snapshot:t=>t==='tok'?scope:null},readReceipt:id=>records[id]??null})
 return {scope,node,graph,bound,records,record,planner}
}
test('Axiom upstream evidence and planner pins verify; scoped review cannot authorize execution',()=>{
 assert.deepEqual(getAxiomEvidencePins(),{planBlobOk:true,evidenceBlobOk:true,evidenceShaOk:true,templateShaOk:true,valid:true});assert.equal(evidenceFrontierEnabled(),true)
 const {graph,planner}=fixture();const result=planner.review('tok',graph)
 assert.equal(result.status,'proposed'); assert.equal(result.action,'review'); assert.equal(result.execution,'none');assert.equal(result.productionAuthorized,false);assert.equal(planner.review('wrong',graph).status,'rejected')
})
test('wrong owner, wrong manifest, stale binding and producer self-certification are rejected',()=>{
 for(const change of [{principalId:'other'},{manifestDigest:digest('other')},{binding:digest('bad')},{checker:'neo_worker'}]){
  const {graph,records,planner}=fixture();Object.assign(records.chk_header,change);assert.equal(planner.review('tok',graph).status,'rejected')
 }
})
test('verified consistent notes are checked and contradictions or self-certification held',()=>{
 const {graph,planner,record}=fixture()
 const base={type:'worker-note',node:'header',fact:'layout',value:digest('one'),outcome:'verified',producer:'neo_worker',claimReceipt:'chk_header'}
 record('note_a',base);record('note_b',{...base,value:digest('two')});record('note_c',{...base,checker:'neo_worker'})
 const checked=planner.summarize('tok',graph,['note_a']);assert.equal(checked.status,'summary');assert.ok('checked' in checked);assert.equal(checked.checked.length,1)
 const held=planner.summarize('tok',graph,['note_a','note_b','note_c']);assert.equal(held.status,'summary');assert.ok('checked' in held && 'held' in held);assert.equal(held.checked.length,0);assert.equal(held.held.length,2);assert.equal(held.execution,'none')
})
test('first failed leaf can be decomposed only with preserved parent prerequisites',()=>{
 const {graph,node,bound,record,planner}=fixture();graph.checks=[];graph.failures=['failure_one'];record('failure_one',{type:'attempt',node:'header',binding:bound,diagnostic:digest('synthetic failed fixture'),wallMs:1000,proofMs:1000,meaningfulProgress:false,outcome:'native_failure'})
 const child:EvidenceReviewNode={id:'header_child',kind:'layout',goal:'header_child',claim:digest('child'),producer:'neo_worker',deps:[],required:['brand'],childOf:'header'}
 const next:EvidenceGraph={...graph,revision:1,failures:[],nodes:[{...node,deps:['header_child']},child]}
 const outcome=planner.revise('tok',graph,next);assert.equal(outcome.status,'candidate_revision');assert.equal(outcome.execution,'none');assert.ok('productionAuthorized' in outcome);assert.equal(outcome.productionAuthorized,false)
 const bad={...next,nodes:[{...next.nodes[0],required:[]},child]};assert.equal(planner.revise('tok',graph,bad).status,'rejected')
})
