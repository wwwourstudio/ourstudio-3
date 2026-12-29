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
