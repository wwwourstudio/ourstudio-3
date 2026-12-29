import test from 'node:test'
import assert from 'node:assert/strict'
import { original } from '../src/builderData'
import { deriveProjectChecklist } from '../src/projectChecklist'
import { builderNextActions, builderDraftSuggestions, isTodoListRequest, nextLeafAction } from '../src/builderNextActions'
import { buildDependencyMap, autoCompileSite } from '../src/dependencyMap'
const model=(id:'instagram'|'youtube')=>{
 const site={...structuredClone(original),footerSocialLinks:[{platform:id,url:''}]}
 const graph=buildDependencyMap(site)
 return {graph,checklist:deriveProjectChecklist({projectId:id,revision:3,site,version:{site,label:'Fixture'},messages:[],graph,running:false})}
}
test('four composer suggestions prioritize exact actionable leaves and follow the new project',()=>{
 const a=model('instagram'),b=model('youtube')
 const one=builderNextActions(a.checklist,a.graph,'home'),two=builderNextActions(b.checklist,b.graph,'home')
 assert(one.length>0&&one.length<=4);assert(two.length>0&&two.length<=4);assert(one.every(a=>a.item.taskKind==='assumption'));assert(two.every(a=>a.item.taskKind==='assumption'))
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
 const unqualified={...first,key:'unknown',state:'unavailable' as const,taskKind:'blocker' as const}
 const list=builderNextActions({...c,items:[unqualified,first,{...first,key:'duplicate'},...c.items]},graph,'home')
 assert.equal(list.filter(x=>x.key==='node:leaf-footer-social-instagram').length,1)
 assert(!list.some(x=>x.key==='unknown'||x.key==='duplicate'))
})
test('no missing leaves: no fabricated optional inspections or release actions',()=>{
 const {graph,checklist:c}=model('instagram')
 const list=builderNextActions({...c,items:[],next:[]},graph,'home')
 assert.equal(list.length,0)
 assert.deepEqual(builderNextActions({...c,items:[],next:[]}),[])
})

test('actual leaf next steps are chat scoped: owner URL, measured layout and qualified automatic style',()=>{
 const site={...structuredClone(original),footerSocialLinks:[{platform:'instagram' as const,url:''}],styles:{...original.styles,'hero-title':{fontSize:'999px'}}}
 const graph=buildDependencyMap(site),social=graph.nodeMap['leaf-footer-social-instagram']
 assert.equal(nextLeafAction(site,social,{local:true,approved:false}).kind,'answer')
 assert.equal(nextLeafAction(site,social,{local:false,approved:false}).kind,'review')
 const font=Object.values(graph.nodeMap).find(n=>n.issues.some(i=>i.code==='FONT_SIZE_BOUNDS'))!
 assert(font);assert.equal(nextLeafAction(site,font,{local:true,approved:false}).kind,'local')
 const result=autoCompileSite(site);assert.equal(result.site.styles['hero-title'].fontSize,'180px');assert.equal(result.site.footerSocialLinks?.[0].url,'')
 assert.equal(result.compiled.nodeMap[font.id].issues.length,0);assert(result.compiled.nodeMap[social.id].issues.length>0)
})

test('optional next ideas are diverse explicitly draft-only prompts using actual page and exclusions',()=>{
 const suggestions=builderDraftSuggestions(original,3);assert.equal(suggestions.length,3);assert.equal(new Set(suggestions.map(s=>s.key)).size,3);assert(suggestions.every(s=>s.label.startsWith('Draft: ')&&s.prompt.length));assert(!suggestions.some(s=>s.label.includes('Inspect')))
 const excluded={...original,dojoIntent:{kind:'website' as const,requested:[],installed:[],reviewIntent:false,excluded:['faq']},sections:original.sections.filter(s=>s!=='faq'),pages:original.pages?.map(p=>({...p,sections:p.sections.filter(s=>s!=='faq')}))};assert(!builderDraftSuggestions(excluded).some(s=>s.key==='draft:faq-plan'))
})

test('only explicit read-only to-do queries reveal the checklist',()=>{
 for(const q of ["What's left?", "What's next?",'Show me the to-do list','What remains to do?','Todo list'])assert(isTodoListRequest(q));for(const q of ['Add a to-do list app','Show me the checkout','Remove all remaining work','Create a website'])assert(!isTodoListRequest(q))
})
