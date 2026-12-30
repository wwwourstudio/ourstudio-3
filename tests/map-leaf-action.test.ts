import test from 'node:test'
import assert from 'node:assert/strict'
import {original} from '../src/builderData'
import {buildDependencyMap} from '../src/dependencyMap'
import {mapLeafAction} from '../src/mapLeafAction'
import {draftRepairQuestion,applyRepairAnswer} from '../src/repairQuestion'
const options={local:true,approved:false,rendered:()=>true}
test('map routes exact known actions and never guesses unavailable repairs',()=>{
 const site={...structuredClone(original),styles:{'hero-title':{color:'#777777',backgroundColor:'#777777'},'header-cta':{color:'bad'}},textOverrides:{'hero-subtitle':''},mediaOverrides:{'hero-img':{kind:'image' as const,src:''}}}
 const graph=buildDependencyMap(site,{signedIn:true,emailVerified:true,cloudStatus:'error',cloudRetryable:true})
 const node=(e:string)=>Object.values(graph.nodeMap).find(n=>n.elementId===e&&n.issues.length)!
 assert.equal(mapLeafAction(site,node('hero-title'),options)?.kind,'local')
 assert.equal(mapLeafAction(site,node('hero-title'),{...options,local:false})?.kind,'element')
 assert.equal(mapLeafAction(site,node('hero-subtitle'),options)?.kind,'answer')
 assert.equal(mapLeafAction(site,node('header-cta'),options)?.kind,'element')
 assert.equal(mapLeafAction(site,node('hero-img'),options)?.kind,'element')
 assert.equal(mapLeafAction(site,graph.nodeMap['leaf-account-session'],options)?.kind,'sync')
 assert.equal(mapLeafAction(site,graph.nodeMap['leaf-brand-kit'],options)?.kind,'brand')
 assert.equal(mapLeafAction(site,graph.nodeMap['leaf-responsive-layout'],options)?.kind,'responsive')
})
test('route repair asks exact unique slug and preserves all unrelated fields',()=>{
 const site=structuredClone(original);site.pages=site.pages!.map((p,i)=>i===1?{...p,slug:site.pages![0].slug}:p)
 const id='leaf-route-'+site.pages[1].id,binding=draftRepairQuestion(site,'p',0,id)!
 assert(binding)
 assert.equal(applyRepairAnswer(site,'p',0,binding,'home'),null)
 assert.equal(applyRepairAnswer(site,'p',1,binding,'new-route'),null)
 const result=applyRepairAnswer(site,'p',0,binding,'new-route')!
 assert(result);assert.equal(result.pages![1].slug,'new-route')
 assert.deepEqual(result.pages![0],site.pages[0]);assert.deepEqual(result.styles,site.styles)
 assert.equal(buildDependencyMap(result).nodeMap[id].issues.length,0)
})

test('release review links only to the current app requirements and never auto-publishes',()=>{
 const site={...structuredClone(original),modules:[],dojoIntent:{kind:'app' as const,requested:['workspace','booking'],installed:[],reviewIntent:true}}
 const {nodeMap}=buildDependencyMap(site)
 const release=nodeMap['leaf-dojo-release']
 assert.equal(release.issues[0].code,'DOJO_RELEASE_BLOCKED')
 assert.equal(mapLeafAction(site,release,options)?.kind,'review')
 assert.deepEqual(release.requirementIds,['leaf-dojo-contact','leaf-dojo-responsive','leaf-dojo-dashboard','leaf-dojo-feature--booking','leaf-dojo-feature--workspace'])
 for(const node of Object.values(nodeMap))for(const id of node.requirementIds??[])assert(nodeMap[id],id)
 assert(nodeMap['leaf-dojo-feature--booking'].requirementIds?.includes('leaf-dojo-feature--booking--endpoint--reservation-confirmation'))
})
