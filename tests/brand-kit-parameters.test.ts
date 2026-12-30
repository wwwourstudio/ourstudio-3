import test from 'node:test'
import assert from 'node:assert/strict'
import {original} from '../src/builderData'
import {buildDependencyMap} from '../src/dependencyMap'
import {initialBrandParameters,checkBrandParameters} from '../src/brandKitParameters'
test('supported exact parameters change declared brand values without altering an unresolved logo or other content',()=>{
 const site=structuredClone(original),draft=initialBrandParameters(site)
 const result=checkBrandParameters(site,{...draft,colors:{...draft.colors,accent:'#7dd3fc'},font:'space-dm',scale:'1.15',shape:'pill',style:'solid',radius:'plush'})
 assert(result.ready,JSON.stringify(result.errors));assert.equal(result.candidate.accent,'#7dd3fc');assert.equal(result.candidate.branding?.displayScale,1.15);assert.equal(result.candidate.branding?.buttonShape,'pill')
 assert.deepEqual(result.candidate.textOverrides,site.textOverrides);assert.deepEqual(result.candidate.journeys,site.journeys);assert.equal(result.candidate.logo,site.logo)
 assert(buildDependencyMap(result.candidate).nodeMap['leaf-brand-kit'].issues.some(i=>i.code==='BRAND_KIT_INPUT'))
})
test('invalid, low contrast, unsupported scale, and numeric no-op cannot apply',()=>{
 const site=structuredClone(original),draft=initialBrandParameters(site)
 assert(!checkBrandParameters(site,{...draft,colors:{...draft.colors,bodyText:'#eeeeee'}}).ready)
 assert(!checkBrandParameters(site,{...draft,colors:{...draft.colors,accent:'red'}}).ready)
 assert(!checkBrandParameters(site,{...draft,scale:'2'}).ready)
 assert(!checkBrandParameters(site,{...draft,scale:'1.0'}).ready)
 assert(!checkBrandParameters(site,draft).ready)
})

test('typed heading and body weights are validated and persist independently',()=>{
 const base=structuredClone(original),draft=initialBrandParameters(base)
 const r=checkBrandParameters(base,{...draft,displayWeight:'600',bodyWeight:'500',scale:'1.2'})
 assert(r.ready,r.errors.join(' '));assert.equal(r.candidate.branding?.displayWeight,600);assert.equal(r.candidate.branding?.bodyWeight,500)
 assert(!checkBrandParameters(base,{...draft,displayWeight:'700; color:red'}).ready)
 assert(!checkBrandParameters(base,{...draft,bodyWeight:'501'}).ready)
 assert.deepEqual(r.candidate.textOverrides,base.textOverrides)
})
