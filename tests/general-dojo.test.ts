import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compileGeneralDojo,planCapabilityRemoval,GENERAL_CAPABILITIES,type Capability,type GoalScope} from '../src/generalDojoGraph'
import {generalNewSiteScope,generalPlanForSite} from '../src/generalDojoIntent'
import {composeInitialPreview} from '../src/initialPreviewGraph'
import {verifyInitialPreview} from '../src/initialPreviewVerifier'
import {buildDependencyMap} from '../src/dependencyMap'
import {documentFor,normalizeSite} from '../src/builderData'
const scope=(requested:string[],installed:string[]=[]):GoalScope=>({kind:'app',requested,installed,reviewIntent:true})
test('arbitrary capability manifests expand independent of industry; exact closure and mandatory dashboard',()=>{
 const newCapability:Capability={id:'observatory',label:'Observatory',dependsOn:['database'],pages:['Observation history'],records:['Observation'],endpoints:['Instrument connection'],controls:['Observation settings']}
 const graph=compileGeneralDojo(scope(['observatory']),[...GENERAL_CAPABILITIES,newCapability])
 assert.deepEqual(graph.capabilities,['database','observatory'])
 assert(graph.nodes.some(n=>n.id==='feature:observatory:page:observation-history'))
 assert(graph.dashboardControls.includes('dashboard:observatory:observation-settings'))
 assert(graph.nodes.some(n=>n.id==='dashboard'&&n.dependsOn.includes('dashboard:observatory:observation-settings')))
 assert(!graph.releaseReady)
 const visited=new Set<string>()
 for(const n of graph.nodes){assert(!visited.has(n.id));for(const d of n.dependsOn)assert(visited.has(d));visited.add(n.id)}
 assert.equal(planCapabilityRemoval(scope(['observatory']),'database',[...GENERAL_CAPABILITIES,newCapability]).allowed,false)
 const removed=planCapabilityRemoval(scope(['observatory']),'observatory',[...GENERAL_CAPABILITIES,newCapability]);assert(removed.allowed);assert(removed.removed.includes('dashboard:observatory:observation-settings'))
 assert(compileGeneralDojo(removed.scope).nodes.some(n=>n.id==='dashboard'))
 assert.throws(()=>compileGeneralDojo(scope(['invented'])))
 assert.throws(()=>compileGeneralDojo(scope(['observatory']),[...GENERAL_CAPABILITIES,{...newCapability,dependsOn:['observatory']}]))
 assert.throws(()=>compileGeneralDojo(scope(['store','store'])))
})
test('mixed goals, actual active controls, removal closure and no empty-feature dashboard erasure',()=>{
 for(const [ids,covered] of [[['store','blog'],['catalog','store','blog']],[['rentals','ai-tool'],['booking','rentals','ai-tool']],[[],[]]] as const){
  const plan=compileGeneralDojo(scope([...ids]))
  assert.deepEqual(new Set(plan.capabilities),new Set(covered))
  assert(plan.dashboardControls.includes('dashboard-content'))
  assert(plan.dashboardControls.includes('dashboard-analytics'))
  assert(plan.nodes.filter(n=>n.kind==='endpoint').every(n=>n.state==='unqualified'))
 }
 const plan=compileGeneralDojo(scope([],['blog']))
 assert(plan.nodes.find(n=>n.id==='dashboard:blog:posts')?.label.includes('installed capability'))
 assert(!plan.nodes.some(n=>n.id==='dashboard:store:orders'))
 assert.equal(planCapabilityRemoval(scope(['rentals']),'booking').allowed,false)
})
for(const prompt of ['Build a photography website with booking and a blog','Build an inventory app with an AI tool and database','Create a blue and green website for a doctor','Build a gallery and rental website','I want a website with a mysterious new capability','Create a website without a store','Build a doctor website']){
 test('new project preview/general graph: '+prompt,()=>{
  const x=composeInitialPreview(prompt,true);assert(x);assert(verifyInitialPreview(prompt,x,true))
  const restored=normalizeSite(JSON.parse(JSON.stringify(x.site)))
  const graph=generalPlanForSite(restored);assert(graph);assert(graph.nodes.some(n=>n.id==='dashboard'))
  const map=buildDependencyMap(restored)
  assert(map.nodeMap['group-owner-dashboard']);assert.equal(map.nodeMap['leaf-dojo-owner-auth'].ownStatus,'error');assert.equal(map.compiled,false)
  const html=documentFor(restored,[],{exportMultiPage:true});assert(!html.includes('Northline'));assert(!html.includes('Owner dashboard authentication'))
  const fake=structuredClone(x);fake.site.dojoIntent!.requested.push('payments');assert(!verifyInitialPreview(prompt,fake,true))
 })
}
test('no build, external action, or assumed feature for negated or invalid input',()=>{
 const scope=generalNewSiteScope('Build a website without a store');assert(scope);assert.deepEqual(scope.requested,[])
 assert.equal(generalNewSiteScope('Delete the checkout'),null)
 assert.equal(generalNewSiteScope('Build a website named "<script>"'),null)
})
