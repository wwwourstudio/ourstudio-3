import test from 'node:test'
import assert from 'node:assert/strict'
import {composeInitialPreview,composeInitialPreviewPair} from '../src/initialPreviewGraph'
import {verifyInitialPreview,verifyInitialPreviewPair,verifySavedPreviewPair} from '../src/initialPreviewVerifier'
import {buildDependencyMap} from '../src/dependencyMap'
import {documentFor, normalizeSite} from '../src/builderData'
import {buildHomepageSiteFromVariant} from '../src/aiClient'
import {canonicalJson} from '../src/releaseProtocol'
const examples=[
 ['Build a photography website','Gallery'],
 ['Create an architecture portfolio website','Portfolio'],
 ['Build a rental website named "Studio One" with booking','Rentals'],
 ['Make a product website with checkout','Products'],
 ['Create a website with listings','Listings'],
 ['Design a dark website for a pottery studio',null],
 ['Build a blue and green website for a doctor',null],
 ['Make a website for a designer',null],
 ['Create an event planner website',null],
] as const
for(const [prompt,grid] of examples)test('bounded preview: '+prompt,()=>{
 const x=composeInitialPreview(prompt);assert(x);assert.equal(x.intent.grid,grid);assert(verifyInitialPreview(prompt,x))
 const saved=normalizeSite(JSON.parse(JSON.stringify(x.site)));assert.equal(saved.sourceKind,'axiom.local-preview.v2')
 const html=documentFor(saved,['https://invalid.example/sample.jpg'],{exportMultiPage:true});assert(!html.includes('invalid.example'));assert(!html.includes('Northline'));assert(!html.includes('[Add your public contact]'));assert(!html.includes('[Add your headline]'));assert(!html.includes('Add approved content'))
 assert.equal(saved.journeys.length,0);assert.equal(saved.modules?.length,0);assert.equal(saved.textOverrides['footer-tagline'],'')
 assert.equal(buildDependencyMap({...saved,buildPhase:'compiled'}).compiled,false)
 for(const connection of x.intent.connections)assert.equal(buildDependencyMap(saved).nodeMap['leaf-preview-connection-'+connection].ownStatus,'error')
})
test('existing known paths and ambiguous inputs stay outside composition',()=>{
 for(const p of ['Build a doctor website','Build a catalog website','Build a service website','Create a blog website','Build a website without a gallery','Build a gallery and rental website','Write a poem','Create a website named "<script>"','Build a website named "A" called "B"'])assert.equal(composeInitialPreview(p),null,p)
})
test('independent verifier rejects counterfeit facts, external assets, access, release, graph and state',()=>{
 const p='Build a rental website named "Studio One" with booking'
 const x=composeInitialPreview(p)!
 const changes:Array<(y:typeof x)=>void>=[
  y=>{y.site.textOverrides.brand='Made up'},
  y=>{y.site.textOverrides['hero-subtitle']='Best in Dallas'},
  y=>{y.site.mediaOverrides['hero-img']={src:'https://www.example.test/a.png',kind:'image'}},
  y=>{y.site.linkOverrides!['hero-cta']='https://www.example.test/booking'},
  y=>{y.site.buildPhase='compiled'},
  y=>{y.graph.at(-1)!.state='provisional'},
  y=>{y.graph[0].parents=['release']},
  y=>{y.site.styles['hero-copy']={fontFamily:'Injected'}},
  y=>{y.intent.name='Other owner';y.site.textOverrides.brand='Other owner'},
  y=>{y.intent.connections=[]},
 ]
 for(const mutate of changes){const y=structuredClone(x);mutate(y);assert(!verifyInitialPreview(p,y))}
 assert(!verifyInitialPreview('Build a photography website',x))
})

test('both explicit blue and green seeds map to distinct contrast-checked roles; ambiguous three-color roles are unresolved',()=>{
 for(const prompt of ['Build a blue and green website for a doctor','Make a green and blue website for a doctor']){
  const x=composeInitialPreview(prompt)!;assert(x);assert(verifyInitialPreview(prompt,x))
  assert.deepEqual(x.intent.visual?.requested,prompt.includes('blue and green')?['blue','green']:['green','blue'])
  assert(x.intent.visual?.roles);assert.notEqual(x.intent.visual.roles.primarySeed,x.intent.visual.roles.secondarySeed)
  assert.equal(x.intent.visual.status,'provisional');assert.notEqual(x.site.styles.header.backgroundColor,'#151515')
  assert.notEqual(x.site.styles['section-hero'].backgroundColor,'#e6e6e6')
  const fake=structuredClone(x);fake.site.styles['section-hero'].backgroundColor='#e6e6e6';assert(!verifyInitialPreview(prompt,fake))
 }
 const p='Create a purple and orange and gold website for an architect', x=composeInitialPreview(p)!;assert(x);assert(verifyInitialPreview(p,x));assert.equal(x.intent.visual?.status,'owner-input')
 assert.equal(buildDependencyMap(x.site).nodeMap['leaf-preview-visual-intent'].ownStatus,'warning')
})

test('distinct page roles follow actual declared intent and one-page exclusions',()=>{
 const gallery=composeInitialPreview('Build a photography website',true)!
 assert.deepEqual(gallery.site.pages?.map(p=>[p.id,p.sections]),[['home',['hero','journeys','about','contact']],['gallery',['journeys']],['about',['about']],['contact',['contact']]])
 assert(verifyInitialPreview('Build a photography website',gallery,true))
 const services=composeInitialPreview('Build a website with services',true)!
 assert.deepEqual(services.site.pages?.map(p=>p.id),['home','services','contact'])
 const single=composeInitialPreview('Build a single-page photography website',true)!
 assert.equal(single.site.pages?.length,1)
 const excluded=composeInitialPreview('Build a photography website without an about page or contact page',true)!
 assert.deepEqual(excluded.site.pages?.map(p=>p.id),['home','gallery'])
 assert(verifyInitialPreview('Build a photography website without an about page or contact page',excluded,true))
})

test('legacy saved one-page preview renders no bracket or fake empty-card text without migrating its revision',()=>{
 const saved=composeInitialPreview('Build a single-page photography website',true)!.site
 const legacy={...saved,textOverrides:{...saved.textOverrides,'journeys-label':'Add approved content'}}
 const prior=JSON.stringify(legacy),html=documentFor(legacy,[],{exportMultiPage:true})
 assert(!html.includes('Add approved content'));assert(!html.includes('[Add your headline]'));assert(!html.includes('os-preview-slot">'))
 assert.equal(JSON.stringify(legacy),prior);assert.equal(legacy.pages?.length,1)
})

test('legacy homepage A/B and completed generated plan cannot inherit alpine media or demo rows',async()=>{
 const plan={originalPrompt:'Build a doctor website',archetype:'services' as const,brandName:'Example Clinic',answers:[]}
 const raw=await buildHomepageSiteFromVariant({title:'A',summary:'A',swatch:'#2563eb',heroTitle:'Example Clinic',heroSubtitle:'Owner supplied wording',heroKicker:'Welcome',heroCta:'Explore'},'Example Clinic','services',plan)
 for(const candidate of [raw,{...raw,buildPhase:'compiled' as const}]){
  const normalized=normalizeSite(candidate),html=documentFor(candidate,['/alpine-hero.webp','/journey-0.webp'],{exportMultiPage:true})
  assert(!html.includes('alpine-hero.webp'));assert(!html.includes('Mountain peaks'));assert(!html.includes('Northline'))
  assert.equal(normalized.journeys.length,0);assert.equal(normalized.pricing?.length,0);assert.equal(normalized.testimonials?.length,0);assert.equal(normalized.faq?.length,0)
  assert(!Object.values(buildDependencyMap(candidate).nodeMap).some(n=>n.elementId==='hero-img'))
  const approved={...candidate,mediaOverrides:{'hero-img':{kind:'image' as const,src:'/owner-supplied.webp'}}}
  assert(documentFor(approved,['/alpine-hero.webp'],{}).includes('/owner-supplied.webp'))
  assert(!documentFor(approved,['/alpine-hero.webp'],{}).includes('Mountain peaks'))
 }
})

test('actual original artwork and two complete same-brief compositions independently verified, no invented facts or photos',()=>{
 for(const [brief,graphic] of [['Build a doctor website','health'],['Build a photography website','gallery'],['Build a product catalog website','catalog'],['Build an inventory app','workspace']]){
  const pair=composeInitialPreviewPair(brief)!
  assert(verifyInitialPreviewPair(brief,pair));assert.equal(pair.a.site.previewArt?.graphic,graphic)
  assert.notEqual(pair.a.site.previewArt?.composition,pair.b.site.previewArt?.composition)
  assert.deepEqual(pair.a.site.pages,pair.b.site.pages);assert.deepEqual(pair.a.site.textOverrides,pair.b.site.textOverrides)
  for(const x of [pair.a,pair.b]){
   const html=documentFor(x.site,['/alpine-hero.webp'],{exportMultiPage:true})
   assert(html.includes('data-original-art="'+graphic+'"'));assert(!html.includes('alpine-hero.webp'));assert(!html.includes('<img '));assert(!html.includes('[Add your'))
  }
  const forged=structuredClone(pair);forged.b.site.textOverrides['hero-title']='Invented practice'
  assert(!verifyInitialPreviewPair(brief,forged));assert(!verifyInitialPreviewPair(brief,{a:pair.a,b:structuredClone(pair.a)}))
 }
})

test('Firebase canonical object-key order preserves exact verified first draft pair; reordered arrays/facts fail',()=>{
 const prompt='Build a website for my business'
 const actual=composeInitialPreviewPair(prompt)!
 const restored=JSON.parse(canonicalJson(actual))
 assert(verifySavedPreviewPair(prompt,restored.a.site,restored.b.site))
 const altered=structuredClone(restored);altered.b.site.pages.reverse()
 assert(!verifySavedPreviewPair(prompt,altered.a.site,altered.b.site))
 const invented=structuredClone(restored);invented.a.site.textOverrides['contact-body']='Invented contact'
 assert(!verifySavedPreviewPair(prompt,invented.a.site,invented.b.site))
})

test('complete photography composition has actual provisional gallery and generated aperture mark without invented client records',()=>{
 const prompt='Build an editorial photography website named "Studio One"'
 const pair=composeInitialPreviewPair(prompt)!
 for(const item of [pair.a,pair.b]){
  assert.equal(item.site.previewComposition,'complete-v1')
  assert.equal(item.site.journeys.length,0)
  assert.equal(item.site.logo,undefined) // provisional mark is generated, never represented as owner approval
  assert.equal(item.site.textOverrides['about-body'],'')
  assert.equal(item.site.textOverrides['contact-body'],'')
  const map=buildDependencyMap(item.site)
  assert.equal(map.compiled,false)
  const html=documentFor(item.site,[],{exportMultiPage:true})
  assert(html.includes('data-preview-generated-logo="aperture"'))
  assert(html.includes('Original illustrations of the portfolio layout'))
  assert.equal((html.match(/data-preview-frame=/g)||[]).length,9)
  assert(html.includes('data-export-anchor="journeys"'))
  assert(html.includes('Contact details are pending.'))
  const routeIds=[...html.matchAll(/\sid="([^"]+)"/g)].map(x=>x[1])
  assert.equal(new Set(routeIds).size,routeIds.length)
 }
 assert(verifyInitialPreviewPair(prompt,pair))
 const forged=structuredClone(pair)
 delete forged.a.site.previewComposition
 assert(!verifyInitialPreviewPair(prompt,forged))
 const legacy=composeInitialPreviewPair(prompt,true)!
 assert(verifySavedPreviewPair(prompt,legacy.a.site,legacy.b.site))
 assert(!verifyInitialPreviewPair(prompt,legacy))
 const single=composeInitialPreview('Build a single-page photography website without an about page or contact page',true)!
 assert.deepEqual(single.site.pages?.map(p=>p.sections),[['hero','journeys']])
 assert(!single.site.previewGraph?.some(n=>n.id==='about'||n.id==='contact'))
})

test('explicit negative or unresolved creative roles do not silently render a gallery or logo',()=>{
 for(const prompt of ['Build a photography website without a gallery or logo','Build a photography website without a gallery but with a contact page','Build a photography website maybe a logo']){
  const x=composeInitialPreviewPair(prompt)!
  assert(verifyInitialPreviewPair(prompt,x))
  const html=documentFor(x.a.site,[],{exportMultiPage:true})
  if(prompt.includes('without a gallery')){assert(!x.a.site.pages?.some(p=>p.sections.includes('journeys')));assert(!html.includes('data-preview-collection="illustrated-layout"'))}
  if(prompt.includes('logo')){assert(!x.a.site.previewGraph?.some(n=>n.id==='preview-mark'));assert(!html.includes('data-preview-generated-logo='))}
 }
})


test('exact architectural photography brief retains natural explicit name and fully rendered composition',()=>{
 const prompt='Build an award-worthy website for a contemporary architectural photography studio called Lumen & Form. Create an art-directed editorial experience with a full-bleed cinematic hero, striking oversized typography, a horizontal portfolio gallery, a thoughtful About page, a contact page, a distinct logo, and refined motion. Make it visually exceptional and responsive.'
 const pair=composeInitialPreviewPair(prompt)!
 assert(verifyInitialPreviewPair(prompt,pair))
 const site=pair.a.site
 assert.equal(site.title,'Lumen & Form')
 assert.equal(site.textOverrides['hero-title'],'Architecture, framed by light.')
 assert.deepEqual(site.previewLayout,{architectural:true,horizontal:true,cinematic:true})
 const html=documentFor(site,[],{exportMultiPage:true})
 assert(html.includes('Lumen &amp; Form'));assert(html.includes('data-preview-cinematic="true"'));assert(html.includes('data-preview-grid-mode="horizontal"'))
 const map=buildDependencyMap(site)
 assert(!Object.values(map.nodeMap).flatMap(n=>n.issues).some(i=>i.code==='EMPTY_CARDS'||i.code==='EMPTY_COPY'))
 assert(!map.compiled)
})
