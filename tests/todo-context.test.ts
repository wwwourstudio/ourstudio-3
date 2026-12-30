import assert from 'node:assert/strict'
import test from 'node:test'
import {normalizeSite,original,getActivePage,type SelectedElement} from '../src/builderData'
import {buildDependencyMap} from '../src/dependencyMap'
import {elementGraphReference,type ElementGraph,type ParameterInstance} from '../src/elementGraph'
import {resolvePreviewDependency,resolveTodoContext} from '../src/todoContext'
test('only current unique renderer instances and matching observed selection bind site tasks and reverse dependencies',()=>{
 const site=normalizeSite(structuredClone(original)),pageId=getActivePage(site).id,dep=buildDependencyMap(site),node=Object.values(dep.nodeMap).find(n=>n.elementId==='hero-title'&&n.pageId===pageId)!;assert(node)
 const instance:ParameterInstance={id:'actual',parentId:null,pageId,elementId:'hero-title',definitionId:'heading',attributes:{},directText:'Title',inlineCss:'',sourceReferences:[],declaredStyle:{},parameters:{},ruleIds:[],childIds:[],browserValidation:'not-measured'}
 const renderer:ElementGraph={recipe:elementGraphReference(),definitions:{heading:{id:'heading',tag:'h1',role:'heading'}},instances:{actual:instance},roots:['actual'],rules:{},cssStatus:'declared-rules',unmatchedStyleKeys:[]}
 const selection:SelectedElement={id:'hero-title',tag:'h1',label:'Hero title',kind:'text',text:'Title',color:'',backgroundColor:''}
 assert.deepEqual(resolveTodoContext(site,renderer,node),{kind:'element',elementId:'hero-title',pageId,tab:undefined,mediaTab:undefined})
 assert.equal(resolvePreviewDependency(dep,renderer,selection,pageId)?.id,node.id)
 assert.equal(resolvePreviewDependency(dep,renderer,{...selection,tag:'p'},pageId),null)
 assert.equal(resolvePreviewDependency(dep,renderer,selection,'other-page'),null)
 const duplicate={...renderer,instances:{...renderer.instances,duplicate:{...instance,id:'duplicate'}}};assert.equal(resolveTodoContext(site,duplicate,node),null);assert.equal(resolvePreviewDependency(dep,duplicate,selection,pageId),null)
 const hidden={...site,hiddenElements:{[pageId]:['hero-title']}};assert.equal(resolveTodoContext(hidden,renderer,node),null)
 assert.equal(resolveTodoContext(site,renderer,{...node,elementId:'nonexistent'}),null)
})
