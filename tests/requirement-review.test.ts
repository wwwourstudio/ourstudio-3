import assert from 'node:assert/strict'
import test from 'node:test'
import {composeInitialPreview} from '../src/initialPreviewGraph'
import {buildDependencyMap} from '../src/dependencyMap'
import {deriveProjectChecklist} from '../src/projectChecklist'
import {builderComposerDrafts,matchRequirementReview,requirementReviewPrompt} from '../src/builderComposerDrafts'
import {draftRepairQuestion,applyRepairAnswer} from '../src/repairQuestion'
test('exact generated prompt resolves only current unique missing subtitle; stale or cross-page text never matches',()=>{
 const preview=composeInitialPreview('Build a custom app',true);assert(preview)
 const mixed=preview.site,mixedGraph=buildDependencyMap(mixed),mixedChecklist=deriveProjectChecklist({projectId:'fixture',revision:0,site:mixed,version:{site:mixed,label:'Fixture'},messages:[],graph:mixedGraph,running:false})
 const site={...mixed,styles:{...mixed.styles,'hero-subtitle':{...mixed.styles['hero-subtitle'],color:mixed.styles['section-hero'].color,colorSource:'owner' as const}}}
 const graph=buildDependencyMap(site),version={site,label:'Fixture'},checklist=deriveProjectChecklist({projectId:'fixture',revision:0,site,version,messages:[],graph,running:false})
 const prompt=requirementReviewPrompt('Add Hero Subtitle','Home')
 assert.equal(builderComposerDrafts(mixed,mixedChecklist,[],'unknown').find(s=>s.label==='Add Hero Subtitle')?.prompt,prompt)
 const match=matchRequirementReview(prompt,site,checklist,graph);assert(match?.node);assert.equal(match.node.elementId,'hero-subtitle')
 assert.equal(matchRequirementReview(prompt.replace('for Home','for Other'),site,checklist,graph)?.node,null)
 const duplicate={...checklist,items:[...checklist.items,checklist.items.find(i=>i.label==='Add Hero Subtitle')!]}
 assert.equal(matchRequirementReview(prompt,site,duplicate,graph)?.node,null)
 const binding=draftRepairQuestion(site,'fixture',0,match.node.id);assert(binding)
 assert.equal(applyRepairAnswer(site,'other',0,binding,'Exact subtitle'),null)
 assert.equal(applyRepairAnswer(site,'fixture',1,binding,'Exact subtitle'),null)
 const after=applyRepairAnswer(site,'fixture',0,binding,'Exact subtitle');assert(after)
 assert.equal(after.textOverrides['hero-subtitle'],'Exact subtitle');assert.equal(after.title,site.title)
 const checked=buildDependencyMap(after),updated=deriveProjectChecklist({projectId:'fixture',revision:1,site:after,version:{site:after,label:'Answer'},messages:[],graph:checked,running:false})
 assert.equal(matchRequirementReview(prompt,after,updated,checked)?.node,null)
 assert.equal(matchRequirementReview('Refine the headline',site,checklist,graph),null)
})
