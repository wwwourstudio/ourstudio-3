import type {MatrixDraft} from './matrixGraphDraft'
import {admittedNaturalReview,proposeNaturalGraph,suggestNaturalSiteFeature,type MatrixGraphRequest,type MatrixGraphResponse,type NaturalGraphReview} from './naturalGraphPlanner'
import {runNeoMatrixGraphDraft} from './runNeoMatrixGraphDraft'
type Store={read:()=>Promise<MatrixDraft>;save:(revision:number,candidate:MatrixDraft)=>Promise<MatrixDraft>}
export type NaturalPlanSession={current:NaturalGraphReview|null}
export async function executeOwnerMatrixRequest(request:MatrixGraphRequest,ctx:{owner:string;store:Store;session:NaturalPlanSession;current:()=>boolean;signal:AbortSignal;onStart?:(id:string)=>void;onSaved:(draft:MatrixDraft,id:string)=>void}):Promise<MatrixGraphResponse>{
 const {owner,store,session,current,signal,onStart,onSaved}=ctx
 if(!current()||signal.aborted)throw Error('Owner graph request is no longer current.')
 const draft=await store.read();if(!current()||signal.aborted)throw Error('Owner graph request is no longer current.')
 if(request.kind==='natural-cancel'){const prior=session.current;if(!prior||prior.owner!==owner||prior.digest!==request.digest)return {message:'This review is already closed or unavailable. No graph changed.'};session.current=null;return {message:'Graph plan review cancelled. No graph or source changed.'}}
 if(request.kind==='blueprint-list'||request.kind==='blueprint-show'){
  session.current=null
  const blueprints=await import('./blueprintGraphReview')
  if(!current()||signal.aborted)throw Error('Owner graph request is no longer current.')
  if(request.kind==='blueprint-list')return {message:blueprints.listProtectedGraphBlueprints(request.filter,request.page)}
  const result=await blueprints.proposeBlueprintGraph(owner,draft,request.query,()=>current()&&!signal.aborted)
  if(!current()||signal.aborted)throw Error('Owner graph request is no longer current.')
  session.current=result.review??null;return {message:result.message,review:result.review?.card}
 }
 if(request.kind==='natural-help'){
  session.current=null
  return {message:'Tell me the graph goal and exact parent, for example: Plan a workflow called My compiler checks under Planning intelligence using Compiler verification. For a new capability include input, output and check clauses separated by semicolons. I will prepare a review before saving.'}
 }
 if(request.kind==='natural-site-suggestion'){session.current=null;return {message:suggestNaturalSiteFeature(draft,request.feature,request.site)}}
 if(request.kind==='natural-plan'){
  session.current=null
  const result=await proposeNaturalGraph(owner,draft,request.intent)
  if(!current()||signal.aborted)throw Error('Owner graph request is no longer current.')
  session.current=result.review??null
  return {message:result.message,review:result.review?.card}
 }
 const command=request.kind==='natural-approve'?await admittedNaturalReview(session.current,owner,draft,request.digest):request
 session.current=null
 if(!current()||signal.aborted)throw Error('Owner graph request is no longer current.')
 const result=await runNeoMatrixGraphDraft(draft,command,current,signal,onStart)
 if(!current()||signal.aborted)throw Error('Graph authoring cancelled.')
 if(command.kind==='declare-bindings'&&(JSON.stringify(await store.read())!==JSON.stringify(draft)||!current()||signal.aborted))throw Error('Exact binding graph changed before save. No graph changed.')
 const saved=await store.save(draft.revision,result.draft)
 if(!current()||signal.aborted)throw Error('Owner scope changed after graph save.')
 if(command.kind==='declare-bindings'&&JSON.stringify(saved)!==JSON.stringify(result.draft))throw Error('Exact declaration checkpoint readback differs.')
 onSaved(saved,result.id)
 if(command.kind==='declare-bindings'){return {message:'Declared '+command.bindings.length+' existing qualified operation IDs on compatible authored leaves. Independently checked Neo graph-record proposal '+result.workerId+'; encrypted draft revision '+saved.revision+'; graph-record receipt '+result.receiptDigest+'. No operation executed, no execution receipt created, no source or release changed.'}}
 return {id:result.id,created:result.created,revision:saved.revision,workerId:result.workerId,receiptDigest:result.receiptDigest,...(result.rootIds?{rootIds:result.rootIds}:{})}
}
