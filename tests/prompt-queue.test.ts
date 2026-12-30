import assert from 'node:assert/strict'
import {test} from 'node:test'
import {makeQueuedPrompt,moveQueuedPrompt,editQueuedPrompt,queueDispatchBlock,queueQuestionBlock,queueStoppedByError} from '../src/promptQueue'
const scope={ownerScope:'owner-a',projectId:'project-a',sessionId:'session-a'}
const entries=[1,2,3].map(i=>makeQueuedPrompt(scope,i,'Original '+i,2,[]))
test('exact scoped drafts reorder and edit while retaining original text and identity',()=>{
 const moved=moveQueuedPrompt(entries,3,1);assert.deepEqual(moved.map(x=>x.id),[3,1,2])
 const edited=editQueuedPrompt(moved,3,'Revised');assert.equal(edited[0].text,'Revised');assert.equal(edited[0].originalText,'Original 3')
 assert.equal(entries[2].text,'Original 3');assert.equal(editQueuedPrompt(entries,1,' '),entries)
 for(const changed of [{...scope,ownerScope:'owner-b'},{...scope,projectId:'project-b'},{...scope,sessionId:'session-b'}])assert.match(queueDispatchBlock(entries[0],changed,2,false,false,null)!,/another/)
 assert.match(queueDispatchBlock(entries[0],scope,2,true,false,null)!,/running/)
 assert.match(queueDispatchBlock(entries[0],scope,2,false,true,null)!,/paused/)
 assert.equal(queueDispatchBlock(entries[0],scope,3,false,false,null),null)
 const selected=makeQueuedPrompt(scope,4,'Target edit',2,[{id:'hero-title',tag:'h1',label:'Hero',kind:'text',text:'existing',color:'#fff',backgroundColor:'#000'}])
 assert.match(queueDispatchBlock(selected,scope,3,false,false,null)!,/version changed/)
})
test('questions and approvals block; recorded errors or stop require explicit resume',()=>{
 const message={prompt:'add feature',reply:'need input'}
 for(const m of [
  {...message,clarifyingQuestions:[{question:'Which?',options:['A'],answered:'A'}]},
  {...message,capabilityInstall:{kind:'contact' as const,projectId:'project-a',versionIndex:2,status:'pending' as const}},
  {...message,dependencyTimeline:{state:'waiting' as const,steps:['complete','waiting','pending','unavailable'] as const}},
  {...message,planReview:{title:'x',summary:'x',intent:'edit' as const,originalPrompt:'x',scopeItems:[],decisions:[],plannedSteps:[],status:'pending' as const}},
 ])assert(queueQuestionBlock([m]))
 assert.equal(queueQuestionBlock([{...message,clarifyingQuestions:[{question:'Which?',options:['A'],answered:'A'}],clarifySubmitted:true}]),null)
 assert(queueStoppedByError([{...message,todo:{steps:[],thoughts:[],durationMs:0,failed:true}}]))
 assert(queueStoppedByError([{...message,dependencyTimeline:{state:'stopped',steps:['pending','pending','pending','pending']}}]))
})

test('closed legacy Brand Kit does not hide composer suggestions; genuine pending work still blocks',()=>{
 const message={prompt:'Review brand',reply:'Review closed',brandKitWorkflow:{schema:1,projectId:'project-a',versionIndex:2,revision:'fixture',status:'cancelled'},repairQuestion:{nodeId:'leaf-brand-kit'},dependencyTimeline:{state:'waiting',steps:['complete','waiting','pending','unavailable']}} as unknown as import('../src/builderData').Message
 assert.equal(queueQuestionBlock([message]),null)
 assert(queueQuestionBlock([{...message,brandKitWorkflow:{...message.brandKitWorkflow!,status:'pending'}}]))
 assert(queueQuestionBlock([{...message,clarifyingQuestions:[{question:'Other requirement?',options:['A']}]}]))
 assert(queueQuestionBlock([{...message,repairQuestion:undefined}]))
})
