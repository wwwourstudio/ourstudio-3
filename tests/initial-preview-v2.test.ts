import test from 'node:test'
import assert from 'node:assert/strict'
import {composeInitialPreview} from '../src/initialPreviewGraph'
import {verifyInitialPreview} from '../src/initialPreviewVerifier'
import {buildDependencyMap} from '../src/dependencyMap'
import {documentFor, normalizeSite} from '../src/builderData'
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
 const html=documentFor(saved,['https://invalid.example/sample.jpg'],{exportMultiPage:true});assert(!html.includes('invalid.example'));assert(!html.includes('Northline'));assert(html.includes('[Add your public contact]'))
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
