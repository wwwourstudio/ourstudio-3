import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sourceLeafReviewInventory,sourceLeafChoices,sourceLeafDraftReview,confirmSourceLeafReview} from '../src/sourceLeafReview'
import type {SourceModuleGraph,SourceModuleLeaf} from '../src/sourceModuleGraph'
const path='src/components/Value.ts',id='source-function:'+path+':0',sourceScope='test-owner:0',sha='a'.repeat(64)
const file=(path:string,syntax:SourceModuleLeaf['syntax'],count=1):SourceModuleLeaf=>({path,blob:'b'.repeat(40),syntax,imports:[],externalImports:[],unresolved:[],sourceLength:count*10,functions:syntax==='parsed'?[{id:'source-function:'+path+':0',name:'makeValue',kind:'FunctionDeclaration',start:0,end:10,parent:null,dependencies:[],sha256:sha}]:[],regions:Array.from({length:count},(_,i)=>({start:i*10,end:i*10+10,kind:'Source',sha256:sha}))})
const files=[file(path,'parsed',250),file('src/components/style.css','non-typescript'),file('tools/Other.ts','parsed'),file('src/components/Unparsed.ts','unavailable')]
const graph:SourceModuleGraph={schema:'ourstudio.source-module-graph.v1',revision:'c'.repeat(40),tree:'d'.repeat(40),files,edgeCount:0,functionCount:2,regionCount:253,manifestFileCount:4,inventory:[],complete:false}
test('exact source picker restricts current authorized TypeScript files and pages exact ranges',()=>{
 const inventory=sourceLeafReviewInventory(graph)!;assert.deepEqual(inventory.files.map(f=>f.path),[path]);assert.equal(sourceLeafChoices(inventory,path,'function','makevalue').choices[0].id,id)
 const range=sourceLeafChoices(inventory,path,'region','',100);assert.equal(range.total,250);assert.equal(range.choices.length,100);assert.equal(range.choices[0].start,1000);assert.equal(sourceLeafChoices(inventory,path,'region','',200).choices.length,50)
 assert.equal(sourceLeafChoices(inventory,'tools/Other.ts','function','').total,0);assert.equal(sourceLeafReviewInventory({...graph,regionCount:0}),null)
})
test('review exact code is structurally bound and stale or changed goal fails closed',()=>{
 const inventory=sourceLeafReviewInventory(graph)!,draft={id,code:'export function makeValue(){ return 9 }\n'}
 const result=sourceLeafDraftReview(draft,inventory,sourceScope);assert.deepEqual(result.errors,[]);assert(result.review);const review=result.review
 assert.equal(review.request.leaf,'matrix-v5-456');assert.deepEqual(review.request.input,{schema:'ourstudio.source-leaf-replacement.v1',edits:[draft]})
 assert.deepEqual(confirmSourceLeafReview(review,draft,graph,sourceScope),review)
 for(const bad of [{...draft,code:''},{...draft,code:' '},{...draft,code:'x'.repeat(16001)},{...draft,code:'nul\0'},{...draft,id:'source-region:'+path+':99999'},{...draft,id:'source-function:tools/Other.ts:0'}])assert.equal(sourceLeafDraftReview(bad,inventory,sourceScope).review,null)
 assert.equal(confirmSourceLeafReview(review,draft,{...graph,revision:'e'.repeat(40)},sourceScope),null);assert.equal(confirmSourceLeafReview(review,draft,graph,'other'),null);assert.equal(confirmSourceLeafReview(review,{...draft,code:'change'},graph,sourceScope),null)
})
