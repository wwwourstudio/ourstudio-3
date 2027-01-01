import assert from 'node:assert/strict'
import {test} from 'node:test'
import {componentReviewGraph} from './component-model-review-fixture'
import {blankComponentModelDraft,blankComponentModelRow,componentModelImporters,componentModelDraftReview,confirmComponentModelReview} from '../src/componentModelReview'
import {requireGraphOperationInput} from '../src/graphOperationCatalog'
import {validComponentModelImporterId} from '../src/componentModelSynthesis'
const graph=componentReviewGraph(),scope='fixture-owner:matrix-revision-3'
const intent=()=>({name:'StatusModel',heading:'Current status',importerId:'source-region:src/components/StudioCard.tsx:0',rows:[
 {...blankComponentModelRow(0),id:'title',kind:'text' as const,label:'Title',field:'title',fallback:'Not provided'},
 {...blankComponentModelRow(1),id:'count',kind:'count' as const,label:'Count',field:'count',fallback:'Unavailable'},
 {...blankComponentModelRow(2),id:'ready',kind:'state' as const,label:'Ready',field:'ready',whenTrue:'Ready',whenFalse:'Waiting'}
]})
test('component importer picker uses only exact admitted first source regions',()=>{
 const inventory=componentModelImporters(graph)!;assert.deepEqual(inventory.options.map(x=>x.path),['src/components/ExistingModel.ts','src/components/StudioCard.tsx'])
 assert(inventory.options.every(x=>validComponentModelImporterId(x.id)&&x.start===0&&x.end===12))
 assert.equal(componentModelImporters(null),null);assert.equal(componentModelImporters({...graph,regionCount:999}),null)
 for(const path of ['AuthPanel','PublishModal','TokenStorage','AccountSettings','Nested/StudioCard','SecretPanel'])assert(!validComponentModelImporterId('source-region:src/components/'+path+'.tsx:0'))
 assert(!validComponentModelImporterId('source-region:src/components/StudioCard.tsx:1'))
})
test('incomplete, unsafe, collision and conflicting rows never yield a run request',()=>{
 const inventory=componentModelImporters(graph)!
 assert.equal(componentModelDraftReview(blankComponentModelDraft(),inventory,scope).review,null)
 assert.equal(componentModelDraftReview(intent(),null,scope).review,null)
 assert.equal(componentModelDraftReview(intent(),inventory,'').review,null)
 const mutations=[
  {...intent(),name:'ExistingModel'}, {...intent(),name:'existingModel'}, {...intent(),name:'AuthModel'}, {...intent(),name:'a name'}, {...intent(),name:'StudioCard'},
  {...intent(),heading:'\nHidden'}, {...intent(),importerId:'source-region:src/components/AuthPanel.tsx:0'},
  {...intent(),rows:[]}, {...intent(),rows:Array.from({length:17},(_,i)=>({...blankComponentModelRow(i),id:'row'+i,label:'Row',field:'field'+i,fallback:'Missing'}))},
  {...intent(),rows:intent().rows.map((r,i)=>i===1?{...r,id:'TITLE'}:r)},
  {...intent(),rows:intent().rows.map((r,i)=>i===1?{...r,field:'title'}:r)},
  {...intent(),rows:intent().rows.map((r,i)=>i===1?{...r,field:'constructor'}:r)},
  {...intent(),rows:intent().rows.map((r,i)=>i===2?{...r,whenFalse:''}:r)},
  {...intent(),rows:intent().rows.map((r,i)=>i===0?{...r,fallback:' trailing '}:r)}
 ]
 for(const draft of mutations){const result=componentModelDraftReview(draft,inventory,scope);assert.equal(result.review,null);assert(result.errors.length)}
})
test('typed review emits only the exact existing operation after current revalidation',()=>{
 const draft=intent(),review=componentModelDraftReview(draft,componentModelImporters(graph),scope).review!
 assert.equal(review.creationPath,'src/components/StatusModel.ts')
 assert.equal(review.request.kind,'graph-operation-run');const checked=requireGraphOperationInput(review.request.leaf,review.request.input)
 assert.deepEqual(checked.intent.goal.rows,[
  {kind:'text',id:'title',label:'Title',field:'title',fallback:'Not provided'},
  {kind:'count',id:'count',label:'Count',field:'count',fallback:'Unavailable'},
  {kind:'state',id:'ready',label:'Ready',field:'ready',whenTrue:'Ready',whenFalse:'Waiting'}])
 assert.deepEqual(confirmComponentModelReview(review,draft,graph,scope),review)
 assert.equal(confirmComponentModelReview(review,draft,componentReviewGraph('e'.repeat(40)),scope),null)
 assert.equal(confirmComponentModelReview(review,draft,componentReviewGraph(undefined,'f'.repeat(40)),scope),null)
 assert.equal(confirmComponentModelReview(review,{...draft,heading:'Altered'},graph,scope),null)
 assert.equal(confirmComponentModelReview(review,draft,graph,'other-owner'),null)
 const tampered={...review,request:{...review.request,leaf:'different-leaf'}}
 assert.equal(confirmComponentModelReview(tampered,draft,graph,scope),null)
})
