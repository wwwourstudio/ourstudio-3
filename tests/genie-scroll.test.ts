import test from 'node:test'
import assert from 'node:assert/strict'
import {genieVisibility,GENIE_SCROLL_RECIPE,GENIE_SCROLL_PARAMETERS} from '../src/genieScrollEffect'
import {original,documentFor,assets} from '../src/builderData'
import {buildDependencyMap} from '../src/dependencyMap'
test('scroll progress deterministic, in/out and static fallback contract',()=>{
 assert.equal(genieVisibility(700,1000,700),0)
 assert(Math.abs(genieVisibility(350,800,700)-5/7)<1e-12)
 assert.equal(genieVisibility(0,700,700),1)
 assert(Math.abs(genieVisibility(-350,350,700)-5/7)<1e-12)
 assert.equal(genieVisibility(-700,0,700),0)
 assert.equal(genieVisibility(NaN,0,700),0)
 assert.equal(GENIE_SCROLL_PARAMETERS.fallback,'static')
})
test('graph leaf exists only for intentional selected image; generated missing media stays unresolved',()=>{
 const site=structuredClone(original)
 assert(!buildDependencyMap(site).nodeMap['leaf-genie-section-hero'])
 site.styles['section-hero']={animation:{scroll:'genie-scroll'}}
 const leaf=buildDependencyMap(site).nodeMap['leaf-genie-section-hero']
 assert(leaf.sublabel.includes(GENIE_SCROLL_RECIPE));assert(leaf.sublabel.includes('runtime not measured'));assert.equal(leaf.issues.length,0)
 const html=documentFor(site,assets,{exportMultiPage:true})
 assert(html.includes('data-anim-scroll="genie-scroll"'))
 site.mediaOverrides['hero-img']={kind:'video',src:'https://example.invalid/video.mp4'}
 assert.equal(buildDependencyMap(site).nodeMap['leaf-genie-section-hero'].issues[0].code,'GENIE_SOURCE_UNAVAILABLE')
})
