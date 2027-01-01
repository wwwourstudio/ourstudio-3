import {allowedSystemSource} from './protectedSystemProject'
import {validSourceModuleGraph,sourceFunctionById,type SourceModuleGraph,type SourceModuleLeaf} from './sourceModuleGraph'
import {bindLeafPlan} from './dojoSourceLeafPlan'
import {graphOperationFor,type GraphOperationRequest} from './graphOperationCatalog'
import {SOURCE_LEAF_OPERATION_TARGET,SOURCE_LEAF_OPERATION_INPUT,validSourceLeafOperationIntent,type SourceLeafOperationIntent} from './sourceLeafOperationDescriptor'
import type {ComponentModelReviewBinding} from './componentModelReview'

export type SourceLeafReviewBinding=ComponentModelReviewBinding
export type SourceLeafReviewRequest=Extract<GraphOperationRequest,{kind:'graph-operation-run'}>
export type SourceLeafChoice={id:string;name:string;kind:string;path:string;blob:string;start:number;end:number;sha256:string}
export type SourceLeafDraft={id:string;code:string}
export type SourceLeafReview={binding:SourceLeafReviewBinding;request:SourceLeafReviewRequest;leaf:SourceLeafChoice;replacement:string}
export type SourceLeafInventory={graph:SourceModuleGraph;files:SourceModuleLeaf[]}
const writable=(path:string)=>allowedSystemSource(path)&&/^src\/.+\.tsx?$/.test(path)
const validRange=(id:string,start:number,end:number)=>id.length<=260&&start>=0&&end>start&&end<=512000
export function sourceLeafReviewInventory(graph:SourceModuleGraph|null):SourceLeafInventory|null{
 if(!validSourceModuleGraph(graph)||graphOperationFor(SOURCE_LEAF_OPERATION_TARGET)?.lane!=='source-leaf-replacement')return null
 return {graph,files:graph.files.filter(f=>writable(f.path)&&f.syntax==='parsed'&&(f.functions.length||f.regions?.length)).sort((a,b)=>a.path.localeCompare(b.path))}
}
export function sourceLeafChoices(inventory:SourceLeafInventory|null,path:string,kind:'function'|'region',query:string,offset=0,limit=100){
 const file=inventory?.files.find(f=>f.path===path),q=query.trim().toLowerCase(),choices:SourceLeafChoice[]=[]
 if(!file)return {choices,total:0}
 let total=0
 // Bound rendering to one file and at most 100 matching exact leaf options.
 const add=(leaf:SourceLeafChoice)=>{if(!validRange(leaf.id,leaf.start,leaf.end)||q&&!leaf.name.toLowerCase().includes(q)&&!leaf.id.toLowerCase().includes(q))return;if(total>=offset&&choices.length<limit)choices.push(leaf);total++}
 if(kind==='function')for(const fn of file.functions)add({id:fn.id,name:fn.name,kind:fn.kind,path,blob:file.blob,start:fn.start,end:fn.end,sha256:fn.sha256})
 else for(const r of file.regions??[])add({id:'source-region:'+path+':'+r.start,name:r.kind+' @ '+r.start,kind:r.kind,path,blob:file.blob,start:r.start,end:r.end,sha256:r.sha256})
 return {choices,total}
}
export function selectedSourceLeaf(inventory:SourceLeafInventory|null,id:string):SourceLeafChoice|null{
 if(!inventory||!id)return null
 const f=sourceFunctionById(inventory.graph,id)
 return f&&inventory.files.some(file=>file.path===f.path)&&validRange(f.id,f.start,f.end)?{id:f.id,path:f.path,blob:f.blob,name:f.name,kind:f.kind,start:f.start,end:f.end,sha256:f.sha256}:null
}
export function sourceLeafDraftReview(draft:SourceLeafDraft,inventory:SourceLeafInventory|null,scopeKey:string):{errors:string[];review:SourceLeafReview|null}{
 const errors:string[]=[],leaf=selectedSourceLeaf(inventory,draft.id)
 if(!scopeKey)errors.push('Protected owner scope unavailable.')
 if(!inventory)errors.push('Audit source code to load the current exact source graph.')
 else if(!inventory.files.length)errors.push('No eligible TypeScript source ranges found.')
 if(!leaf)errors.push('Choose an exact function or source range.')
 if(!draft.code.trim()||draft.code.length>16000||draft.code.includes('\0'))errors.push('Enter the complete replacement code (1–16,000 characters).')
 if(errors.length||!inventory||!leaf)return {errors,review:null}
 const intent:SourceLeafOperationIntent={schema:SOURCE_LEAF_OPERATION_INPUT,edits:[{id:leaf.id,code:draft.code}]}
 // Match the existing executor contract and candidate admission, not a free-form path.
 if(!validSourceLeafOperationIntent(intent)||!bindLeafPlan(inventory.graph,intent.edits))return {errors:['This range or replacement does not satisfy the exact operation contract.'],review:null}
 const binding={scopeKey,sourceRevision:inventory.graph.revision,sourceTree:inventory.graph.tree}
 return {errors:[],review:{binding,request:{kind:'graph-operation-run',leaf:SOURCE_LEAF_OPERATION_TARGET,input:intent},leaf,replacement:draft.code}}
}
export function confirmSourceLeafReview(review:SourceLeafReview,draft:SourceLeafDraft,graph:SourceModuleGraph|null,scopeKey:string){
 const fresh=sourceLeafDraftReview(draft,sourceLeafReviewInventory(graph),scopeKey).review
 return fresh&&JSON.stringify(fresh)===JSON.stringify(review)?fresh:null
}
