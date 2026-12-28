import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createDefaultProject, loadProjectsState, saveProjectsState } from '../src/projectStorage'
import { original, documentFor, assets } from '../src/builderData'
import { elementGraphReference } from '../src/elementGraph'

test('one canonical site snapshot retains parameter changes and a reusable recipe reference only', () => {
  const data = new Map<string, string>()
  Object.defineProperty(globalThis, 'window', {configurable:true,value:{localStorage:{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)}}})
  try {
    const p = createDefaultProject('Fixture', original)
    const variant = {...original,styles:{...original.styles,'hero-title':{fontSize:'48px',color:'#f5f5f5'}},textOverrides:{...original.textOverrides,'hero-title':'A different instance'}}
    p.versions.push({site:variant,label:'Edit'})
    p.current=1
    assert(saveProjectsState([p],p.id))
    const loaded=loadProjectsState().projects[0]
    assert.deepEqual(loaded.versions[0].elementGraph,elementGraphReference())
    assert.deepEqual(loaded.versions[1].elementGraph,loaded.versions[0].elementGraph)
    assert.equal(loaded.versions[1].site.styles['hero-title'].fontSize,'48px')
    assert.equal(loaded.versions[1].site.textOverrides['hero-title'],'A different instance')
    assert.deepEqual(Object.keys(loaded.versions[1].elementGraph!).sort(),['recipe','schema','source'])
    assert(!documentFor(loaded.versions[1].site,assets,{exportMultiPage:true}).includes('ourstudio.documentFor/element-graph/v1'))
  } finally { Reflect.deleteProperty(globalThis,'window') }
})

import { verifyElementGraph, type ElementGraph } from '../src/elementGraph'
test('bottom-up graph checks reject tampered ownership or missing reusable definition and never confer browser/release evidence', () => {
  const instance = {id:'leaf',parentId:null,pageId:'home',definitionId:'recipe',attributes:{},directText:'',inlineCss:'',sourceReferences:[],declaredStyle:{},parameters:{},ruleIds:[],childIds:[],browserValidation:'not-measured' as const}
  const graph:ElementGraph={recipe:elementGraphReference(),definitions:{recipe:{id:'recipe',tag:'section',role:'section'}},instances:{leaf:instance},roots:['leaf'],rules:{},cssStatus:'declared-rules',unmatchedStyleKeys:[]}
  assert.deepEqual(verifyElementGraph(graph),{structuralVerified:true,checked:1,errors:[],browserMeasurementsPending:1,productionBuildVerified:false})
  assert.equal(verifyElementGraph({...graph,definitions:{}}).structuralVerified,false)
  assert.equal(verifyElementGraph({...graph,instances:{leaf:{...instance,childIds:['leaf']}}}).structuralVerified,false)
  assert.equal(verifyElementGraph({...graph,instances:{leaf:{...instance,parentId:'missing'}}}).structuralVerified,false)
})
