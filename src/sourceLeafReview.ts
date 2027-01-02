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

// Exact active-review identity. No owner answer is inferred from a generic transcript.
const clarificationTask=(v:unknown)=>typeof v==='string'&&/^task-[a-f0-9-]{36}$/.test(v)
export function exactClarificationTask(queue:import('./server/adminWorkQueue').QueueView|null|undefined,prompt:string){
 if(queue?.schema!=='ourstudio.admin-work-queue.v1'||new Set(queue.nodes.map(n=>n.id)).size!==queue.nodes.length)return null
 const matches=queue.nodes.filter(n=>clarificationTask(n.id)&&n.historical===null&&n.label===prompt.trim())
 return matches.length===1?matches[0].id:null
}
export async function pinSourceClarificationAction(owner:string,taskId:string,graph:SourceModuleGraph,draft:SourceLeafDraft,matrix:import('./matrixGraphDraft').MatrixDraft){
 const [p,m]=await Promise.all([import('./releaseProtocol'),import('./matrixGraphDraft')]),selected=selectedSourceLeaf(sourceLeafReviewInventory(graph),draft.id)
 if(!clarificationTask(taskId)||!selected||!m.validateMatrixDraft(matrix)||m.matrixScope(SOURCE_LEAF_OPERATION_TARGET,matrix)!=='protected')throw Error('Exact protected source clarification unavailable.')
 const ownerScope=await p.sha256(owner),graphDigest=await p.sha256(JSON.stringify(matrix))
 const actionDigest=await p.sha256(JSON.stringify([ownerScope,taskId,graphDigest,matrix.revision,SOURCE_LEAF_OPERATION_TARGET,graph.revision,graph.tree,selected.id,selected.blob,selected.start,selected.end,selected.sha256]))
 return {ownerScope,taskId,actionDigest}
}

export type SourceClarificationReviewReader=(taskId:string,signal:AbortSignal)=>Promise<{scopeKey:string;taskId:string;graph:import('./sourceModuleGraph').SourceModuleGraph;draft:import('./sourceLeafReview').SourceLeafDraft}|null>

/** Protected clarification observation contracts, not an owner-answer store.
 * No caller can infer "no prior answer" when authenticated storage is unavailable. */
export function createSourceClarificationObservations(context:{
 owner:string;ownerScope:string;draft:import('./matrixGraphDraft').MatrixDraft;graphDigest:string;current:()=>boolean
 readCurrent:()=>Promise<import('./matrixGraphDraft').MatrixDraft>
 readVerifiedPrior:(leaf:string,receiptDigest:string,signal:AbortSignal)=>Promise<{receipt:import('./graphExecutionAdmission').ReusableGraphReceipt;input:unknown;output:unknown}|null>
 readCurrentReview?:SourceClarificationReviewReader
 // This port must independently authenticate the persisted owner response. A
 // generic transcript, draft text or task-input receipt is not this authority.
 readAuthenticatedAnswer?:(query:{ownerScope:string;taskId:string;actionDigest:string},signal:AbortSignal)=>Promise<{status:'unavailable'|'absent'|'present';ownerScope:string;taskId:string;actionDigest:string;receipt?:{schema:'ourstudio.owner-clarification-answer.v1';ownerScope:string;taskId:string;actionDigest:string;decision:'answer'|'decline';value?:string;receiptDigest:string}}|null>
}):readonly import('./graphExecutionAdmission').ReusableGraphOperation[]{
 const lookupId='ourstudio.clarification-existing-answer.v1',questionId='ourstudio.clarification-minimal-question.v1',classifyId='ourstudio.graph-blocker-classification.v1'
 const outputSchema=(id:string)=>id.replace(/\.v1$/,'-result.v1'),verifierId=(id:string)=>id.replace(/\.v1$/,'-verifier.v1')
 const hash=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
 const leaf=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_:-]{1,128}$/.test(v)
 type Input={schema:string;leaf:string;prerequisiteLeaf:string;prerequisiteReceipt:string;taskId:string;actionDigest:string}
 const prefix='Continuous clarification v1 - ',operationFor=(id:string)=>id===lookupId?{name:'Resolve existing answer',prior:'Classify missing evidence',priorId:classifyId}:{name:'Select minimal question',prior:'Resolve existing answer',priorId:lookupId}
 function valid(v:unknown,id:string):v is Input{
  if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).sort().join(',')!=='actionDigest,leaf,prerequisiteLeaf,prerequisiteReceipt,schema,taskId')return false
  const x=v as Input,o=operationFor(id),r=context.draft.records.find(n=>n.id===x.leaf),p=context.draft.records.find(n=>n.id===x.prerequisiteLeaf)
  return x.schema===id&&leaf(x.leaf)&&leaf(x.prerequisiteLeaf)&&hash(x.prerequisiteReceipt)&&hash(x.actionDigest)&&/^task-[a-f0-9-]{36}$/.test(x.taskId)&&r?.label===prefix+o.name&&r.checks.includes('operation:'+id)&&r.requires.length===1&&r.requires[0]===x.prerequisiteLeaf&&p?.label===prefix+o.prior&&p.checks.includes('operation:'+o.priorId)
 }
 async function observe(value:unknown,id:string,signal:AbortSignal){
  const check=()=>{if(!context.current()||signal.aborted)throw Error('Clarification scope changed.')}
  check();if(!valid(value,id)||!context.owner||!hash(context.ownerScope)||!hash(context.graphDigest))throw Error('Exact clarification input required.')
  const [g,p]=await Promise.all([import('./matrixGraphDraft'),import('./releaseProtocol')]),h=(v:unknown)=>p.sha256(JSON.stringify(v))
  const fresh=async()=>{check();const d=await context.readCurrent();check();if(d.revision!==context.draft.revision||await h(d)!==context.graphDigest||!g.validateMatrixDraft(d))throw Error('Clarification graph changed.');check();return d}
  const d=await fresh(),o=operationFor(id)
  if(await p.sha256(context.owner)!==context.ownerScope||g.matrixScope(value.leaf,d)!=='protected'||g.matrixScope(value.prerequisiteLeaf,d)!=='protected')throw Error('Protected clarification scope required.')
  const saved=await context.readVerifiedPrior(value.prerequisiteLeaf,value.prerequisiteReceipt,signal);check()
  if(!saved)throw Error('Verified clarification prerequisite unavailable.')
  const {receipt,input,output}=saved,{receiptDigest,...body}=receipt
  if(receipt.schema!=='ourstudio.reusable-graph-execution.v1'||receiptDigest!==value.prerequisiteReceipt||receiptDigest!==await h(body)||receipt.inputDigest!==await h(input)||receipt.outputDigest!==await h(output)||receipt.ownerScope!==context.ownerScope||receipt.graphDigest!==context.graphDigest||receipt.revision!==d.revision||receipt.leaf!==value.prerequisiteLeaf||receipt.operationId!==o.priorId||receipt.verifierId!==verifierId(o.priorId)||!output||typeof output!=='object')throw Error('Clarification prerequisite receipt mismatch.')
  const evidence=output as {schema?:unknown;ownerScope?:unknown;graphDigest?:unknown;revision?:unknown;leaf?:unknown;target?:unknown;kind?:unknown;taskId?:unknown;actionDigest?:unknown;state?:unknown;answerReceipt?:unknown;reviewDigest?:unknown}
  if(evidence.schema!==outputSchema(o.priorId)||evidence.ownerScope!==context.ownerScope||evidence.graphDigest!==context.graphDigest||evidence.revision!==d.revision||evidence.leaf!==value.prerequisiteLeaf||evidence.target!==SOURCE_LEAF_OPERATION_TARGET)throw Error('No supported exact source-review clarification for this prerequisite.')
  if(id===lookupId&&evidence.kind!=='typed-input-unresolved'||id===questionId&&(evidence.taskId!==value.taskId||evidence.actionDigest!==value.actionDigest))throw Error('Clarification prerequisite does not identify the exact current action.')
  if(!context.readCurrentReview||!context.readAuthenticatedAnswer)throw Error('Authenticated owner-answer store or active review observation unavailable. Cannot infer no prior answer.')
  const review=await context.readCurrentReview(value.taskId,signal);check()
  if(!review||review.taskId!==value.taskId||review.scopeKey!==JSON.stringify([context.owner,d.revision]))throw Error('Exact active source review unavailable.')
  const inventory=sourceLeafReviewInventory(review.graph),selected=selectedSourceLeaf(inventory,review.draft.id)
  if(!selected||!inventory)throw Error('Exact authorized source range not selected.')
  const actionDigest=await h([context.ownerScope,value.taskId,context.graphDigest,d.revision,SOURCE_LEAF_OPERATION_TARGET,review.graph.revision,review.graph.tree,selected.id,selected.blob,selected.start,selected.end,selected.sha256])
  if(actionDigest!==value.actionDigest)throw Error('Source review action digest changed.')
  const query={ownerScope:context.ownerScope,taskId:value.taskId,actionDigest},found=await context.readAuthenticatedAnswer(query,signal);check()
  if(!found||found.status==='unavailable'||found.ownerScope!==query.ownerScope||found.taskId!==query.taskId||found.actionDigest!==query.actionDigest)throw Error('Authenticated owner-answer readback unavailable or cross-scope.')
  let state:'existing-answer'|'declined'|'review-ready'|'missing-replacement',answerReceipt:string|null=null
  const validation=sourceLeafDraftReview(review.draft,inventory,review.scopeKey)
  if(found.status==='present'){
   const r=found.receipt;if(!r||r.schema!=='ourstudio.owner-clarification-answer.v1'||r.ownerScope!==query.ownerScope||r.taskId!==query.taskId||r.actionDigest!==query.actionDigest||!hash(r.receiptDigest))throw Error('Exact owner answer receipt missing.')
   const {receiptDigest:answerDigest,...answerBody}=r;if(answerDigest!==await h(answerBody))throw Error('Owner answer receipt digest mismatch.')
   if(r.decision==='decline'&&r.value===undefined){state='declined';answerReceipt=answerDigest}
   else if(r.decision==='answer'&&typeof r.value==='string'&&sourceLeafDraftReview({id:selected.id,code:r.value},inventory,review.scopeKey).review){state='existing-answer';answerReceipt=answerDigest}
   else throw Error('Owner answer does not satisfy exact source review.')
  }else if(found.status==='absent'&&!found.receipt){
   if(validation.review)state='review-ready'
   else if(!review.draft.code.trim()&&validation.errors.length===1&&validation.errors[0]==='Enter the complete replacement code (1–16,000 characters).')state='missing-replacement'
   else throw Error('Current source review has unresolved fields beyond this supported question.')
  }else throw Error('Unexpected owner-answer readback.')
  const reviewDigest=await h([actionDigest,review.draft.id,await p.sha256(review.draft.code),state,answerReceipt])
  if(id===questionId&&(evidence.state!==state||evidence.answerReceipt!==answerReceipt||evidence.reviewDigest!==reviewDigest))throw Error('Existing-answer observation changed; recheck exact current evidence.')
  await fresh()
  const base={schema:outputSchema(id),ownerScope:query.ownerScope,taskId:query.taskId,actionDigest,graphDigest:context.graphDigest,revision:d.revision,leaf:value.leaf,target:SOURCE_LEAF_OPERATION_TARGET,state,answerReceipt,reviewDigest,sourceChanged:false,graphChanged:false,executionAuthorized:false,publishAuthorized:false}
  if(id===lookupId)return base
  return {...base,question:state==='missing-replacement'?{field:'replacement-code',prompt:'What complete replacement code should this exact source range use?',range:{id:selected.id,path:selected.path,start:selected.start,end:selected.end,beforeSha256:selected.sha256},choices:['Enter code in the existing source review','Cancel'],requiresSeparateReviewConfirmation:true}:null,ownerQuestionRequired:state==='missing-replacement',answerRequestedExternally:false}
 }
 return [lookupId,questionId].map(id=>({id,inputSchema:id,outputSchema:outputSchema(id),verifierId:verifierId(id),validateInput:v=>valid(v,id),execute:(v,s)=>observe(v,id,s),verify:async(v,out,s)=>{try{return JSON.stringify(await observe(v,id,s))===JSON.stringify(out)}catch{return false}}}))
}
