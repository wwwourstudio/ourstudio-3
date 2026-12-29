import test from 'node:test'
import assert from 'node:assert/strict'
import { original, type Message } from '../src/builderData'
import { deriveProjectChecklist } from '../src/projectChecklist'
import { buildDependencyMap } from '../src/dependencyMap'
import { responsiveKey, RESPONSIVE_WIDTHS } from '../src/responsiveVerification'
import { draftRepairQuestion } from '../src/repairQuestion'
import { attachModuleToSite, createDefaultModule } from '../src/modules'
const create=(overrides:Partial<Parameters<typeof deriveProjectChecklist>[0]>={})=>{
 const site=overrides.site??structuredClone(original)
 return deriveProjectChecklist({projectId:'one',revision:0,site,version:{site,label:'Original'},messages:[],graph:buildDependencyMap(site),running:false,...overrides})
}
test('real unresolved questionnaire wins and clears only on submitted evidence',()=>{
 const site={...original,buildPhase:'awaiting-clarification' as const}
 const m:Message={prompt:'Clinic',reply:'Need name',clarifyingQuestions:[{question:'Name?',options:[]}],clarifyAction:{kind:'new-site',originalPrompt:'Clinic'}}
 assert.equal(create({site,messages:[m]}).next[0].label,'Name?')
 assert.equal(create({site,messages:[{...m,clarifyingQuestions:[{question:'Name?',options:[],answered:'Clinic'}]}]}).next[0].label,'Review answers')
 assert.notEqual(create({site,messages:[{...m,clarifySubmitted:true}]}).next[0].key,'question:0')
 assert.equal(create({site,messages:[m],running:true}).next.length,0)
})
test('stale responsive evidence cannot clear local check or show release readiness',()=>{
 const site=structuredClone(original)
 const screens=(site.pages??[]).flatMap(p=>RESPONSIVE_WIDTHS.map(width=>({page:p.id,width,issues:[]})))
 const good={key:responsiveKey(site),state:'verified' as const,screens}
 const valid=buildDependencyMap(site,undefined,good)
 assert(!create({site,graph:valid}).items.some(x=>x.key==='layout'))
 assert(!create({site,graph:valid}).items.some(x=>x.key==='release'||x.action?.kind==='review-release'))
 const stale=buildDependencyMap({...site,accent:'#aa6644'},undefined,good)
 assert(!create({site,graph:stale}).items.some(x=>x.key==='layout'))
 assert(create({site,graph:stale,humanWork:{responsiveUnavailable:true}}).items.some(x=>x.key==='layout'))
 assert(!create({site,graph:stale}).items.some(x=>x.key==='release'))
})
test('endpoint blocker remains unresolved and never gets release action',()=>{
 const site=attachModuleToSite(structuredClone(original),createDefaultModule('store'))
 const c=create({site})
 const endpoint=c.items.find(i=>i.key.startsWith('endpoint:'))
 assert(endpoint?.detail.includes('checkout'));assert.equal(endpoint?.state,'unavailable');assert.equal(endpoint?.action,undefined)
 assert(!c.items.some(i=>i.key==='release'))
})
test('separate current project and revision, no stale removal decision',()=>{
 const remove:Message={prompt:'Remove store',reply:'Confirm',capabilityRemove:{id:'store',projectId:'other',versionIndex:0,status:'pending'}}
 const c=create({projectId:'one',revision:1,messages:[remove]})
 assert(!c.items.some(i=>i.key==='removal:0'));assert.equal(c.projectId,'one');assert.equal(c.revision,1)
})

test('current owner question replaces its dependency action; stale question cannot hide current issue',()=>{
 const site={...structuredClone(original),footerSocialLinks:[{platform:'instagram' as const,url:''}]}
 const repairQuestion=draftRepairQuestion(site,'one',0,'leaf-footer-social-instagram')!
 const m:Message={prompt:'',reply:'Input required',repairQuestion,clarifyingQuestions:[{question:'URL?',options:[]}]}
 const exact=create({site,messages:[m]}).items.filter(i=>i.key==='node:leaf-footer-social-instagram')
 assert.equal(exact.length,1);assert.deepEqual(exact[0].action,{kind:'message',index:0})
 const stale=create({site,messages:[m],revision:1}).items.find(i=>i.key==='node:leaf-footer-social-instagram')
 assert.deepEqual(stale?.action,{kind:'map',nodeId:'leaf-footer-social-instagram'})
})
