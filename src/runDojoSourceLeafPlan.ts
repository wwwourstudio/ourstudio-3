import {bindAxiomInstancePair} from './axiomSiteInstance'
import {copyScope} from './localCopyEdit'
import {runNeoDependencyDag,type NeoDagAdapter,type NeoDagOutcome} from './neoDependencyDag'
import {runDisposableNeoWorker} from './neoWorkerPool'
import {digestSource,readBrowserSourceSnapshot,readBrowserSourceFile} from './browserSystemSource'
import {bindLeafPlan,leafCandidateIdentity,type LeafEditIntent,type ExactLeafEdit,type LeafCandidate} from './dojoSourceLeafPlan'
import {sourceFunctionById,type SourceModuleGraph} from './sourceModuleGraph'
import type {Site} from './builderData'
type LeafInput={edit:ExactLeafEdit;before:string}
export type LeafWriteNote={id:string;code:string;beforeSha256:string;afterSha256:string}
export type SourceLeafEvent={id:string;speaker:string;message:string;state:'planned'|'running'|'verified'|'blocked'|'failed';kind:'leaf'|'assembly'|'compile';runId:string;revision:string;at:number;neoId?:string;executionId?:string;workerObserved?:boolean;receiptDigest?:string;candidateDigest?:string;compilerOutputDigest?:string;beforeSha256?:string;afterSha256?:string;blockedBy?:string[];errorCode?:string;childReceipts?:readonly {nodeId:string;digest:string}[]}
const enc=new TextEncoder(),sha=(text:string)=>digestSource('SHA-256',enc.encode(text))
export async function runDojoSourceLeafPlan(site:Site,owner:string,graph:SourceModuleGraph,intents:LeafEditIntent[],isCurrent:()=>boolean,signal:AbortSignal,onEvent:(event:SourceLeafEvent)=>void){
 const candidate=bindLeafPlan(graph,intents);if(!candidate)throw Error('Choose exact non-overlapping writable TypeScript leaf IDs from the current source map.')
 const runId=crypto.randomUUID(),emit=(event:Omit<SourceLeafEvent,'runId'|'revision'|'at'|'kind'>)=>onEvent({...event,kind:'leaf',runId,revision:candidate.revision,at:Date.now()})
 const snap=await readBrowserSourceSnapshot(signal);if(snap.revision!==candidate.revision||snap.tree!==candidate.tree||!isCurrent())throw Error('Source graph is stale. Audit source code first.')
 const files=new Map<string,Awaited<ReturnType<typeof readBrowserSourceFile>>>()
 for(const path of new Set(candidate.edits.map(e=>e.path)))files.set(path,await readBrowserSourceFile(snap,path,signal))
 const inputs:LeafInput[]=[]
 for(const edit of candidate.edits){const f=files.get(edit.path)!,before=f.text.slice(edit.start,edit.end);if(f.blob!==edit.blob||edit.end>f.text.length||await sha(before)!==edit.beforeSha256||before===edit.replacement)throw Error('Exact source range changed or replacement is identical.');inputs.push({edit,before});emit({id:edit.id,speaker:'Dojo',message:'Planned '+edit.id+' from '+candidate.revision.slice(0,12),state:'planned',beforeSha256:edit.beforeSha256})}
 const scope=await copyScope(site,'system:ourstudio',0,owner),pair=await bindAxiomInstancePair('site','private:'+owner,'system:ourstudio')
 const ids=new Map(inputs.map((input,i)=>[input.edit.id,'source-edit-'+i]))
 const nodes=inputs.map(input=>({id:ids.get(input.edit.id)!,recipe:'source-range-replacement',deps:(sourceFunctionById(graph,input.edit.id)?.dependencies??[]).flatMap(id=>ids.has(id)?[ids.get(id)!]:[]),input}))
 const original=new Map(nodes.map(n=>[n.id,n.input.edit.id]))
 const adapter:NeoDagAdapter<LeafInput,LeafWriteNote>={run:async(action,ctx)=>{
  const {edit,before}=action.node.input,requestId=crypto.randomUUID()
  const result=await runDisposableNeoWorker<LeafWriteNote>({createWorker:()=>{const w=new Worker(new URL('./dojoLeafAssignment.worker.ts',import.meta.url),{type:'module'});ctx.observeWorkerStart();return w},requestId,payload:{requestId,id:edit.id,before,replacement:edit.replacement,beforeSha256:edit.beforeSha256},deadlineMs:ctx.deadlineMs,signal:ctx.signal,errorMessage:'Assigned leaf adapter unavailable.',extractResult:r=>r.result as LeafWriteNote|undefined});return {status:'verified',note:result}
 },verify:async(action,result)=>result.status==='verified'&&result.note.id===action.node.input.edit.id&&result.note.code===action.node.input.edit.replacement&&result.note.beforeSha256===action.node.input.edit.beforeSha256&&result.note.afterSha256===await sha(result.note.code)}
 const report=await runNeoDependencyDag({scope:{...scope,dojoInstanceId:pair.dojoInstanceId,siteNeoInstanceId:pair.neoInstanceId},nodes},adapter,{isCurrent,signal,onWorkerStart:(id,neo,executionId)=>emit({id:original.get(id)!,speaker:'Neo '+neo.slice(-8),message:'Started the assigned leaf only.',state:'running',neoId:neo,executionId,workerObserved:true}),onOutcome:(outcome:NeoDagOutcome<LeafWriteNote>)=>{const base={id:original.get(outcome.nodeId)!,speaker:'Dojo verifier',neoId:outcome.neoId,executionId:outcome.executionId,workerObserved:outcome.workerObserved};if(outcome.status==='verified'||outcome.status==='reused'){const r=outcome.receipt;emit({...base,message:'Verified exact returned code · '+r.digest.slice(0,16),state:'verified',receiptDigest:r.digest,beforeSha256:r.note.beforeSha256,afterSha256:r.note.afterSha256,childReceipts:r.childReceipts})}else if('code' in outcome){emit({...base,message:'Not admitted: '+outcome.code,state:outcome.status==='failed'?'failed':'blocked',errorCode:outcome.code,blockedBy:outcome.blockedBy.map(id=>original.get(id)??id)})}}})
 if(!report.complete||signal.aborted||!isCurrent())throw Error('One or more source leaf workers did not qualify; no source changed.')
 const returned=new Map(report.outcomes.flatMap(o=>o.status==='verified'||o.status==='reused'?[[o.receipt.note.id,o.receipt.note.code] as const]:[]))
 const assembled:LeafCandidate={...candidate,edits:candidate.edits.map(e=>({...e,replacement:returned.get(e.id)!}))}
 if(leafCandidateIdentity(assembled)!==leafCandidateIdentity(candidate))throw Error('Assembled graph differs from the exact plan.')
 return {runId,candidate:assembled,before:Object.fromEntries(inputs.map(input=>[input.edit.id,input.before])),candidateDigest:await sha(leafCandidateIdentity(assembled)),planDigest:report.planDigest,files:[...files.keys()],workerStarts:report.workerStarts}
}
