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
 for(const [ids,covered] of [[['store','blog'],['catalog','payments','checkout','store','blog']],[['rentals','ai-tool'],['booking','rentals','ai-tool']],[[],[]]] as const){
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
for(const prompt of ['Build a photography website with booking and a blog','Build an inventory app with an AI tool and database','Create a blue and green website for a doctor','Build a gallery and rental website','I want a website with a mysterious new capability','Create a website without a store','Build a doctor website','A neighborhood bakery website','Blue and green website for a doctor']){
 test('new project preview/general graph: '+prompt,()=>{
  const x=composeInitialPreview(prompt,true);assert(x);assert(verifyInitialPreview(prompt,x,true))
  const restored=normalizeSite(JSON.parse(JSON.stringify(x.site)))
  const graph=generalPlanForSite(restored);assert(graph);assert(graph.nodes.some(n=>n.id==='dashboard'))
  const map=buildDependencyMap(restored)
  assert(map.nodeMap['group-owner-dashboard']);assert.equal(map.nodeMap['leaf-dojo-owner-auth'].ownStatus,'warning');assert.equal(map.compiled,false)
  const html=documentFor(restored,[],{exportMultiPage:true});assert(!html.includes('Northline'));assert(!html.includes('Owner dashboard authentication'))
  const fake=structuredClone(x);fake.site.dojoIntent!.requested.push('payments');assert(!verifyInitialPreview(prompt,fake,true))
 })
}
test('no build, external action, or assumed feature for negated or invalid input',()=>{
 const scope=generalNewSiteScope('Build a website without a store');assert(scope);assert.deepEqual(scope.requested,[])
 assert.equal(generalNewSiteScope('Delete the checkout'),null)
 assert.equal(generalNewSiteScope('How do I publish a website?'),null)
 assert.equal(generalNewSiteScope('Update the website'),null)
 assert.equal(generalNewSiteScope('Build a website named "<script>"'),null)
})

test('named colors drive declared role palettes across industries, with exact contrast and no invented branding',()=>{
 const colors=['blue','green','red','yellow','orange','purple','pink','brown','white','black','gray','teal','navy','gold','silver','beige','cyan','magenta']
 let qualified=0
 for(const a of colors)for(const b of colors)if(a!==b){
  const p=`Build a ${a} and ${b} website for a designer`
  const x=composeInitialPreview(p,true);assert(x);assert(verifyInitialPreview(p,x,true),p);assert.equal(x.intent.visual?.status,'provisional',p);assert(x.intent.visual?.roles);qualified++
 }
 assert.equal(qualified,306)
})

test('art direction has independent visual dimensions and rejects tampering',()=>{
 const a='Create an editorial airy photography website',b='Build a minimal technical centered app'
 const x=composeInitialPreview(a,true)!,y=composeInitialPreview(b,true)!
 assert(verifyInitialPreview(a,x,true));assert(verifyInitialPreview(b,y,true))
 assert.equal(x.site.previewArt?.typeface,'editorial-serif');assert.equal(x.site.previewArt?.rhythm,'airy')
 assert.equal(y.site.previewArt?.motif,'plain');assert.equal(y.site.previewArt?.alignment,'center')
 assert.notDeepEqual(x.site.previewArt,y.site.previewArt)
 assert(documentFor(x.site,[]).includes('Georgia, "Times New Roman", serif'))
 const fake=structuredClone(x);fake.site.previewArt!.typeface='modern-sans';assert(!verifyInitialPreview(a,fake,true))
})

test('signed intent keeps positive and excluded features distinct even beyond the failing seven-token window',()=>{
 const prompt='Build a website with reservations but don’t take payments'
 const x=generalNewSiteScope(prompt)!;assert(x.requested.includes('booking'));assert(!x.requested.includes('payments'));assert(x.excluded?.includes('payments'))
 const p='Build a website without an original custom fully responsive web experience designed for approved public owner use photo gallery'
 const n=generalNewSiteScope(p)!;assert(n.excluded?.includes('gallery'));assert(!n.requested.includes('gallery'))
 const uncertain=generalNewSiteScope('Create a website with a gallery and maybe booking')!
 assert(uncertain.requested.includes('gallery'));assert(uncertain.uncertain?.includes('booking'));assert(!uncertain.requested.includes('booking'))
 const contradiction=generalNewSiteScope('Build an online store without payments')!
 const graph=compileGeneralDojo(contradiction)
 assert(graph.nodes.some(n=>n.id==='intent:exclude:payments'&&n.state==='owner-input'))
 assert(graph.capabilities.includes('payments'));assert(!graph.releaseReady)
 const preview=composeInitialPreview('Create a website with a gallery rather than a store',true)!;assert(verifyInitialPreview('Create a website with a gallery rather than a store',preview,true));assert(preview.intent.grid==='Gallery');assert(!preview.site.dojoIntent!.requested.includes('store'))
})

test('owner answer is an actual prerequisite node for the capability and its data/pages/endpoints',()=>{
 const scope=generalNewSiteScope('Create a website with a gallery and maybe booking')!
 let graph=compileGeneralDojo(scope)
 assert(graph.nodes.some(n=>n.id==='intent:ask:booking'&&n.state==='owner-input'));assert(!graph.capabilities.includes('booking'));assert(graph.nodes.some(n=>n.id==='pending:booking'&&n.dependsOn[0]==='intent:ask:booking'))
 const denied=planCapabilityRemoval(scope,'booking');assert(denied.allowed);assert(denied.scope.answers?.some(a=>a.id==='booking'&&a.decision==='exclude'))
 const answered={...scope,requested:[...scope.requested,'booking'],uncertain:[],answers:[{id:'booking',decision:'include' as const}]}
 graph=compileGeneralDojo(answered)
 const decision=graph.nodes.find(n=>n.id==='intent:include:booking')!
 assert(decision.label.includes('owner answered yes'))
 for(const n of graph.nodes.filter(n=>n.id==='feature:booking'||n.id.startsWith('feature:booking:')))assert(n.dependsOn.includes(decision.id))
 assert.throws(()=>compileGeneralDojo({...scope,answers:[{id:'booking',decision:'include'}]}))
})
