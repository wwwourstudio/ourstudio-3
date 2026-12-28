import assert from 'node:assert/strict'
import {test} from 'node:test'
import {original} from '../src/builderData'
import {autoCompileSite,buildDependencyMap,fixDependencyNode,buildDojoRuntimeDiagnostic} from '../src/dependencyMap'
import {draftRepairQuestion,resolveRepairQuestion,applyRepairAnswer} from '../src/repairQuestion'
test('multiple exact explicit scalar repairs verify static leaves, preserve unrelated content and leave assumptions blocked',()=>{
 const site={...structuredClone(original),textOverrides:{'hero-title':''},styles:{'hero-subtitle':{color:'#888888',backgroundColor:'#888888',padding:'14px'},brand:{fontSize:'200px'},'header-cta':{color:'not-a-color'},'section-hero':{padding:'22px'}}}
 const before=buildDependencyMap(site),report=autoCompileSite(site)
 assert(report.fixedNodeIds.length>=2,JSON.stringify(report.fixedNodeIds))
 assert.equal(report.site.styles['hero-subtitle'].padding,'14px')
 assert.equal(report.site.styles.brand.fontSize,'180px')
 assert.equal(report.site.textOverrides['hero-title'],'')
 assert.deepEqual(report.site.styles['header-cta'],site.styles['header-cta'])
 assert.deepEqual(report.site.styles['section-hero'],site.styles['section-hero'])
 assert.deepEqual(report.site.journeys,site.journeys);assert.deepEqual(report.site.pages,site.pages)
 assert(report.compiled.errorCount<before.errorCount);assert(report.compiled.errorCount>0)
 assert(report.assumptions.some(a=>a.question.includes('Hero Headline')))
 assert.equal(autoCompileSite(report.site).fixedNodeIds.length,0)
 const unknown=Object.values(report.compiled.nodeMap).find(n=>n.elementId==='header-cta'&&n.issues.length)!
 assert.equal(fixDependencyNode(report.site,unknown).site,report.site)
})
test('scope/version/issue identity, exact required answer and provider boundary',()=>{
 const site={...original,textOverrides:{'hero-title':''}}
 const node=Object.values(buildDependencyMap(site).nodeMap).find(n=>n.elementId==='hero-title'&&n.issues.length)!
 const draft=draftRepairQuestion(site,'project-a',4,node.id);assert(draft);assert(draft.prompt.includes(node.id))
 assert.equal(resolveRepairQuestion(site,'project-b',4,draft),null);assert.equal(resolveRepairQuestion(site,'project-a',5,draft),null)
 assert.equal(applyRepairAnswer(site,'project-a',4,draft,'unknown'),null)
 const next=applyRepairAnswer(site,'project-a',4,draft,'Exact owner headline');assert(next);assert.equal(next.textOverrides['hero-title'],'Exact owner headline')
 assert.equal(buildDependencyMap(next).nodeMap[node.id].issues.length,0);assert.deepEqual(next.styles,site.styles);assert.deepEqual(next.journeys,site.journeys)
 assert.equal(draftRepairQuestion(next,'project-a',4,node.id),null)
 const runtime=buildDojoRuntimeDiagnostic().root.children[0]
 assert.equal(fixDependencyNode(site,runtime).site,site);assert.equal(draftRepairQuestion(site,'project-a',4,runtime.id),null)
})
test('contrast without explicit background, duplicate route and malformed brand require input, no assumptions applied',()=>{
 const site={...original,styles:{'hero-title':{color:'#202e29'}},accent:'invalid'}
 const report=autoCompileSite(site);assert.equal(report.site,site);assert.equal(report.fixedNodeIds.length,0)
 assert(report.assumptions.length>0)
})
