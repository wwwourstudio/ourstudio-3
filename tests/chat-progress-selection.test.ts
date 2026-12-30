import test from 'node:test'
import assert from 'node:assert/strict'
import type {Message,SelectedElement} from '../src/builderData'
import {historicalProgress} from '../src/chatProgressPresentation'
import {selectedElementRole,graphSelectionShape} from '../src/selectedElementRole'
import {elementGraphReference,type ElementGraph,type ParameterInstance} from '../src/elementGraph'
const plan={kind:'plan' as const,phase:'auto' as const,intent:'new-site' as const,originalPrompt:'Build a doctor website'}
test('historical progress keeps evidence, plain reply, and only exact current retry',()=>{
 const completed:Message={prompt:'Build',reply:'Draft ready.',dependencyTimeline:{state:'draft-ready',steps:['complete','complete','complete','complete']},todo:{steps:['Build'],thoughts:['private saved detail'],durationMs:10}}
 const saved=structuredClone(completed)
 assert.deepEqual(historicalProgress(completed,true,3),{reply:'Draft ready.',timelineState:'draft-ready',retry:undefined,retryDraft:undefined})
 assert.deepEqual(completed,saved)
 const failure:Message={prompt:'Build',reply:'Planning failed.',dependencyTimeline:{state:'blocked',steps:['unavailable','pending','pending','pending']},todo:{steps:['Build'],thoughts:[],durationMs:2,failed:true,retryAction:plan}}
 assert.equal(historicalProgress(failure,true,3).retry,undefined)
 assert.equal(historicalProgress(failure,true,3).retryDraft,plan.originalPrompt)
 assert.equal(historicalProgress({...failure,retryBaseVersion:3},true,3).retry,plan)
 assert.equal(historicalProgress({...failure,retryBaseVersion:3},true,4).retry,undefined)
 assert.equal(historicalProgress({...failure,retryBaseVersion:3},false,3).retry,undefined)
 assert.equal(historicalProgress({...failure,retryBaseVersion:3,todo:{...failure.todo!,retryAction:{kind:'edit',prompt:'Revise selected text'}}},true,3).retryDraft,'Revise selected text')
})
test('pending and completed record retain existing reply and do not present invented success or retry',()=>{
 const m:Message={prompt:'Clinic',reply:'Required facts remain unresolved.',dependencyTimeline:{state:'waiting',steps:['complete','waiting','pending','unavailable']},clarifyingQuestions:[{question:'Name?',options:[]}]}
 assert.equal(historicalProgress(m,true,0).reply,m.reply)
 assert.equal(historicalProgress(m,true,0).retry,undefined)
 assert.equal(historicalProgress({prompt:'x',reply:'',dependencyTimeline:{state:'working',steps:['working','pending','pending','pending']}},true,0).timelineState,'stopped')
})
function fixture(tag:string,id:string,attributes:Record<string,string>={},kind:SelectedElement['kind']='text'){
 const instance:ParameterInstance={id:'instance',parentId:null,pageId:'home',elementId:id,definitionId:'def',attributes,directText:'Owner content',inlineCss:'',sourceReferences:[],declaredStyle:{},parameters:{},ruleIds:[],childIds:[],browserValidation:'not-measured'}
 const graph:ElementGraph={recipe:elementGraphReference(),definitions:{def:{id:'def',tag,role:tag}},instances:{instance},roots:['instance'],rules:{},cssStatus:'rules-unavailable',unmatchedStyleKeys:[]}
 const selection:SelectedElement={id,tag,label:id,kind,text:'Owner content',color:'',backgroundColor:''}
 return {graph,selection,instance}
}
test('actual graph tag/class/page determines role; misleading CTA IDs or duplicate instances cannot spoof button',()=>{
 for(const [tag,id,attrs,kind,role] of [
 ['button','ordinary-submit',{},'text','button'],['a','ordinary-link',{class:'os-mod-btn'},'text','button'],
 ['p','cta-not-a-button',{},'text','text'],['a','cta-in-id',{},'text','link'],
 ['img','photo',{},'media','image'],['video','clip',{},'media','video'],['section','feature',{},'container','section'],
 ['div','actual-hero',{'data-section-id':'hero'},'container','section'],['div','grid',{},'container','container'],['input','field',{},'container','unknown'],
 ] as const){
  const {graph,selection}=fixture(tag,id,attrs,kind)
  assert.equal(selectedElementRole(graph,selection,'home'),role)
  assert.equal(selectedElementRole(graph,selection,'other'),'unknown')
  assert.equal(selectedElementRole(graph,{...selection,tag:'fake'},'home'),'unknown')
  assert.equal(graphSelectionShape(graph,id,'home')?.tag,tag)
 }
 const {graph,selection,instance}=fixture('button','actual')
 graph.instances.duplicate={...instance,id:'duplicate'}
 assert.equal(selectedElementRole(graph,selection,'home'),'unknown')
 assert.equal(graphSelectionShape(graph,'actual','home'),null)
})

test('legacy offline reply is accurately relabeled without mutating history',()=>{const m={prompt:'make about section',reply:'AI editing is offline. Select text in the preview to edit it, or type Set the headline to “Your new headline”.'};const before=structuredClone(m);const p=historicalProgress(m,true,1);assert.match(p.reply,/Previous edit failed/);assert.equal(p.retryDraft,m.prompt);assert.equal(historicalProgress(m,false,1).retryDraft,undefined);assert.deepEqual(m,before)})
