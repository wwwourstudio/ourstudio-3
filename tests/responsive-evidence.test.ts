import assert from 'node:assert/strict'
import { test } from 'node:test'
import { attachModuleToSite, createDefaultModule } from '../src/modules'
import { original, normalizeSite, documentFor, assets } from '../src/builderData'
import { buildDependencyMap, fixDependencyNode, autoCompileSite, requiresOwnerInput } from '../src/dependencyMap'
import { RESPONSIVE_LEAF_ID, RESPONSIVE_WIDTHS, responsiveKey, validResponsiveEvidence, type ResponsiveEvidence } from '../src/responsiveVerification'

const fixture = normalizeSite(original)
function evidence(): ResponsiveEvidence {
  // Synthetic verifier receipt for reducer/validation unit tests only. Real browser tests separately measure geometry.
  return {key:responsiveKey(fixture),state:'verified',screens:fixture.pages!.flatMap(p=>RESPONSIVE_WIDTHS.map(width=>({page:p.id,width,issues:[]})))}
}
test('responsive gate never greens an unmeasured, incomplete, stale or duplicate receipt',()=>{
  assert.equal(buildDependencyMap(fixture).nodeMap[RESPONSIVE_LEAF_ID].status,'error')
  assert.equal(buildDependencyMap(fixture).compiled,false)
  assert.equal(validResponsiveEvidence(fixture,evidence()),true)
  const incomplete=evidence();incomplete.screens.pop()
  assert.equal(validResponsiveEvidence(fixture,incomplete),false)
  const duplicate=evidence();duplicate.screens[0]=duplicate.screens[1]
  assert.equal(validResponsiveEvidence(fixture,duplicate),false)
  const changed={...fixture,styles:{'hero-title':{width:'2000px'}}}
  assert.equal(validResponsiveEvidence(changed,evidence()),false)
  assert.equal(validResponsiveEvidence({...fixture,activePageId:'pricing',sections:['pricing','faq']},evidence()),true)
})
test('actual failed geometry evidence remains blocking and cannot be auto-fixed by static compiler',()=>{
  const failed=evidence();failed.state='failed';failed.screens[0].issues=[{kind:'overlap',element:'pricing-grid'}]
  const graph=buildDependencyMap(fixture,undefined,failed)
  assert.equal(graph.compiled,false)
  const leaf=graph.nodeMap[RESPONSIVE_LEAF_ID]
  assert.equal(leaf.issues[0].code,'RESPONSIVE_GEOMETRY_FAIL')
  assert.equal(leaf.status,'error')
  assert.deepEqual(fixDependencyNode(fixture,leaf).site,fixture)
  const report=autoCompileSite(fixture)
  assert.equal(report.compiled.compiled,false)
  assert(!report.fixedNodeIds.includes(RESPONSIVE_LEAF_ID))
  assert(!report.assumptions.some(a=>a.depNodeId===RESPONSIVE_LEAF_ID))
})
test('structural failures still prevent compile when local responsive samples are complete',()=>{
  const broken={...fixture,accent:'not-a-color'}
  const receipt=evidence();receipt.key=responsiveKey(broken)
  assert.equal(validResponsiveEvidence(broken,receipt),true)
  assert.equal(buildDependencyMap(broken,undefined,receipt).compiled,false)
})

test('factual missing leaves stay blocked and cannot receive sample prices, copy or media', () => {
  const site={...original,title:'',subtitle:''}
  const node:any={id:'leaf-fact',label:'Required fact',elementId:'hero-title',issues:[{code:'EMPTY_COPY',severity:'error',message:'Missing'}]}
  for(const code of ['EMPTY_COPY','MISSING_MEDIA','INVALID_MEDIA_URL','EMPTY_PAGE','INVALID_PRICE']){
    node.issues[0].code=code
    assert.equal(requiresOwnerInput(node),true)
    const result=fixDependencyNode(site,node)
    assert.equal(result.site,site)
    assert.match(result.summary,/Owner input required/)
  }
})

test('geometry renderer includes no interactive scripts; preview and publish preserve them',()=>{
  const site=attachModuleToSite({...fixture,styles:{...fixture.styles,body:{contrastMode:'auto'}}},createDefaultModule('store'))
  const published=documentFor(site,assets,{exportMultiPage:true})
  const geometry=documentFor(site,assets,{exportMultiPage:true,scriptlessGeometry:true})
  const scripts=/<script\b[^>]*>[\s\S]*?<\/script>/gi
  assert((published.match(scripts)??[]).length>=4,'navigation, module and contrast scripts remain in publication')
  assert.match(geometry,/data-export-page=/)
  assert.equal(geometry,published.replace(scripts,''))
  assert.doesNotMatch(geometry,/<script\b/i)
  assert.match(documentFor(site,assets),/os-navigate-page/)
})
