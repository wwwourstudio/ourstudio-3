import test from 'node:test'
import assert from 'node:assert/strict'
import { original } from '../src/builderData'
import { deriveProjectChecklist } from '../src/projectChecklist'
import { builderNextActions } from '../src/builderNextActions'
import { buildDependencyMap } from '../src/dependencyMap'
const model=(id:'instagram'|'youtube')=>{
 const site={...structuredClone(original),footerSocialLinks:[{platform:id,url:''}]}
 const graph=buildDependencyMap(site)
 return {graph,checklist:deriveProjectChecklist({projectId:id,revision:3,site,version:{site,label:'Fixture'},messages:[],graph,running:false})}
}
test('four composer suggestions prioritize exact actionable leaves and follow the new project',()=>{
 const a=model('instagram'),b=model('youtube')
 const one=builderNextActions(a.checklist,a.graph,'home'),two=builderNextActions(b.checklist,b.graph,'home')
 assert.equal(one.length,4);assert.equal(two.length,4)
 assert(one.some(item=>item.key==='node:leaf-footer-social-instagram'))
 assert(!one.some(item=>item.key.includes('youtube')))
 assert(two.some(item=>item.key==='node:leaf-footer-social-youtube'))
 assert(!two.some(item=>item.key.includes('instagram')))
 assert(!one.some(item=>item.key==='release'))
 assert.deepEqual(builderNextActions(a.checklist,a.graph,'home',true),[])
})
test('composer suggestions do not duplicate actions or promise unavailable work',()=>{
 const {graph,checklist:c}=model('instagram')
 const first=c.items.find(x=>x.key==='node:leaf-footer-social-instagram')!
 const unqualified={...first,key:'unknown',state:'unavailable' as const}
 const list=builderNextActions({...c,items:[unqualified,first,{...first,key:'duplicate'},...c.items]},graph,'home')
 assert.equal(list.filter(x=>x.key==='node:leaf-footer-social-instagram').length,1)
 assert(!list.some(x=>x.key==='unknown'||x.key==='duplicate'))
})
test('no missing leaves: optional inspections are current graph nodes, not fabricated required tasks or release actions',()=>{
 const {graph,checklist:c}=model('instagram')
 const list=builderNextActions({...c,items:[],next:[]},graph,'home')
 assert.equal(list.length,4)
 for(const item of list){assert(item.kind==='inspect'&&graph.nodeMap[item.nodeId]);assert(item.detail.includes('Optional review'))}
 assert.deepEqual(builderNextActions({...c,items:[],next:[]}),[])
})
