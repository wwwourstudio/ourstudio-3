import {bindAxiomInstancePair} from './axiomSiteInstance'
import {copyScope} from './localCopyEdit'
import {runNeoDependencyDag,type NeoDagAdapter,type NeoDagOutcome,type NeoDagReceipt} from './neoDependencyDag'
import {runDisposableNeoWorker} from './neoWorkerPool'
import {digestSource,gitSourceBlob,readBrowserSourceSnapshot,readBrowserSourceFile} from './browserSystemSource'
import {bindOwnerLeafPlan,leafCandidateIdentity,SOURCE_LEAF_BATCH_SIZE,type LeafEditIntent,type ExactLeafEdit,type LeafCandidate} from './dojoSourceLeafPlan'
import {sourceFunctionById,type SourceModuleGraph} from './sourceModuleGraph'
import type {Site} from './builderData'
type LeafInput={edit:ExactLeafEdit;before:string}
export type LeafWriteNote={id:string;code:string;beforeSha256:string;afterSha256:string}
export type SourceLeafEvent={id:string;speaker:string;message:string;state:'planned'|'running'|'verified'|'blocked'|'failed';kind:'leaf'|'assembly'|'compile';runId:string;revision:string;at:number;neoId?:string;executionId?:string;workerObserved?:boolean;receiptDigest?:string;candidateDigest?:string;compilerOutputDigest?:string;productionBuild?:import('./dojoSourceLeafPlan').CandidateProductionBuild;beforeSha256?:string;afterSha256?:string;blockedBy?:string[];errorCode?:string;childReceipts?:readonly {nodeId:string;digest:string}[]}
export type SourceLeafRootEvidence={executionId:string|undefined;workerObserved:boolean;receipt:NeoDagReceipt<LeafWriteNote>}
const enc=new TextEncoder(),sha=(text:string)=>digestSource('SHA-256',enc.encode(text))
export async function runDojoSourceLeafPlan(site:Site,owner:string,graph:SourceModuleGraph,intents:LeafEditIntent[],isCurrent:()=>boolean,signal:AbortSignal,onEvent:(event:SourceLeafEvent)=>void,ports={snapshot:readBrowserSourceSnapshot,file:readBrowserSourceFile}){
 const candidate=bindOwnerLeafPlan(graph,intents,await sha(owner));if(!isCurrent()||signal.aborted||!candidate)throw Error('Choose exact non-overlapping writable TypeScript leaf IDs from the current source map.')
 const runId=crypto.randomUUID(),emit=(event:Omit<SourceLeafEvent,'runId'|'revision'|'at'|'kind'>)=>onEvent({...event,kind:'leaf',runId,revision:candidate.revision,at:Date.now()})
 const snap=await ports.snapshot(signal);if(snap.revision!==candidate.revision||snap.tree!==candidate.tree||!isCurrent())throw Error('Source graph is stale. Audit source code first.')
 const files=new Map<string,Awaited<ReturnType<typeof readBrowserSourceFile>>>()
 for(const path of new Set(candidate.edits.map(e=>e.path))){const f=await ports.file(snap,path,signal),listed=snap.files.find(entry=>entry.path===path);if(!listed||f.path!==path||f.revision!==snap.revision||f.tree!==snap.tree||f.blob!==listed.blob||await gitSourceBlob(f.text)!==f.blob)throw Error('Source file does not match the pinned full blob.');files.set(path,f)}
 const inputs:LeafInput[]=[]
 for(const edit of candidate.edits){const f=files.get(edit.path)!,before=f.text.slice(edit.start,edit.end);if(f.blob!==edit.blob||edit.end>f.text.length||await sha(before)!==edit.beforeSha256||before===edit.replacement)throw Error('Exact source range changed or replacement is identical.');inputs.push({edit,before});emit({id:edit.id,speaker:'Dojo',message:'Planned '+edit.id+' from '+candidate.revision.slice(0,12),state:'planned',beforeSha256:edit.beforeSha256})}
 const scope=await copyScope(site,'system:ourstudio',0,owner),pair=await bindAxiomInstancePair('site','private:'+owner,'system:ourstudio')
 const ids=new Map(inputs.map((input,i)=>[input.edit.id,'source-edit-'+i]))
 const nodes=inputs.map(input=>({id:ids.get(input.edit.id)!,recipe:'source-range-replacement',deps:(sourceFunctionById(graph,input.edit.id)?.dependencies??[]).flatMap(id=>ids.has(id)?[ids.get(id)!]:[]),input}))
 const original=new Map(nodes.map(n=>[n.id,n.input.edit.id])),sourceId=(id:string)=>original.get(id.split('/')[0])!,detail=(id:string)=>id.includes('/')?' · scoped subleaf '+id:''
 const segment=(text:string)=>{const points=Array.from(text),mid=Math.floor(points.length/2);return [points.slice(0,mid).join(''),points.slice(mid).join('')]}
 const adapter:NeoDagAdapter<LeafInput,LeafWriteNote>={run:async(action,ctx)=>{
  const {edit,before}=action.node.input,requestId=crypto.randomUUID(),parts=action.children.filter(r=>r.nodeId===action.node.id+'/0'||r.nodeId===action.node.id+'/1').sort((a,b)=>a.nodeId.localeCompare(b.nodeId))
  if(parts.length&&(parts.length!==2||parts.map(p=>p.note.code).join('')!==edit.replacement))throw Error('Scoped subleaf assembly differs from original objective.')
  let started=false;const result=await runDisposableNeoWorker<LeafWriteNote>({createWorker:()=>new Worker(new URL('./dojoLeafAssignment.worker.ts',import.meta.url),{type:'module'}),requestId,payload:{requestId,id:edit.id,before,replacement:edit.replacement,beforeSha256:edit.beforeSha256},deadlineMs:ctx.deadlineMs,signal:ctx.signal,errorMessage:'Assigned leaf adapter unavailable.',validateProgress:p=>!started&&JSON.stringify(p)===JSON.stringify({phase:'started',id:edit.id}),onProgress:()=>{started=true;ctx.observeWorkerStart()},extractResult:r=>started?r.result as LeafWriteNote|undefined:undefined});return {status:'verified',note:result}
 },verify:async(action,result)=>{
  const {edit,before}=action.node.input,parts=action.children.filter(r=>r.nodeId===action.node.id+'/0'||r.nodeId===action.node.id+'/1').sort((a,b)=>a.nodeId.localeCompare(b.nodeId))
  if(parts.length){if(parts.length!==2||parts.map(p=>p.note.code).join('')!==edit.replacement)return false;const chunks=segment(before);for(let i=0;i<2;i++)if(parts[i].note.beforeSha256!==await sha(chunks[i]))return false}
  return result.status==='verified'&&result.note.id===edit.id&&result.note.code===edit.replacement&&result.note.beforeSha256===edit.beforeSha256&&result.note.afterSha256===await sha(result.note.code)
 }}
 const report=await runNeoDependencyDag({scope:{...scope,dojoInstanceId:pair.dojoInstanceId,siteNeoInstanceId:pair.neoInstanceId},nodes},adapter,{isCurrent,signal,trancheSize:SOURCE_LEAF_BATCH_SIZE,
 decompose:async(node,outcome,abort)=>{
  if(abort.aborted||!isCurrent()||outcome.status!=='failed'||!outcome.workerObserved||!['node-deadline','worker-unavailable'].includes(outcome.code))return null
  const {edit,before}=node.input;if(Math.max(before.length,edit.replacement.length)<512)return null
  const b=segment(before),a=segment(edit.replacement);return await Promise.all([0,1].map(async i=>({id:node.id+'/'+i,deps:[...node.deps],recipe:'source-range-fragment',input:{before:b[i],edit:{...edit,replacement:a[i],beforeSha256:await sha(b[i])}}})))
 },
 onDecompose:(id,children)=>{emit({id:sourceId(id),speaker:'Dojo',message:'Drilled down '+id+' into '+children.length+' exact scoped verification subleaves; original objective remains unverified.',state:'planned'});for(const child of children)emit({id:sourceId(child.id),speaker:'Dojo',message:'Planned'+detail(child.id),state:'planned',beforeSha256:child.input.edit.beforeSha256})},
 onWorkerStart:(id,neo,executionId)=>emit({id:sourceId(id),speaker:'Neo '+neo.slice(-8),message:'Started assigned leaf only'+detail(id),state:'running',neoId:neo,executionId,workerObserved:true}),
 onOutcome:(outcome:NeoDagOutcome<LeafWriteNote>)=>{const base={id:sourceId(outcome.nodeId),speaker:'Dojo verifier',neoId:outcome.neoId,executionId:outcome.executionId,workerObserved:outcome.workerObserved};if(outcome.status==='verified'||outcome.status==='reused'){const r=outcome.receipt;emit({...base,message:(outcome.status==='reused'?'Reused independently reverified code · ':'Verified exact returned code · ')+r.digest.slice(0,16)+detail(outcome.nodeId),state:'verified',receiptDigest:r.digest,beforeSha256:r.note.beforeSha256,afterSha256:r.note.afterSha256,childReceipts:r.childReceipts})}else if('code' in outcome){emit({...base,message:'Not admitted: '+outcome.code+detail(outcome.nodeId),state:outcome.status==='failed'?'failed':'blocked',errorCode:outcome.code,blockedBy:outcome.blockedBy.map(id=>sourceId(id)??id)})}}})
 if(!report.complete||signal.aborted||!isCurrent())throw Error('One or more source leaf workers did not qualify; no source changed.')
 const rootReceipts:SourceLeafRootEvidence[]=[],returned=new Map<string,string>();for(const outcome of report.outcomes){const id=original.get(outcome.nodeId);if(!id)continue;if(outcome.status!=='verified'&&outcome.status!=='reused')throw Error('Required root receipt missing.');const edit=candidate.edits.find(e=>e.id===id)!,note=outcome.receipt.note;if(returned.has(id)||note.id!==id||note.beforeSha256!==edit.beforeSha256||note.code!==edit.replacement||note.afterSha256!==await sha(note.code))throw Error('Root receipt differs from exact plan.');returned.set(id,note.code);rootReceipts.push({executionId:outcome.executionId,workerObserved:outcome.workerObserved,receipt:outcome.receipt})}
 if(returned.size!==candidate.edits.length||!isCurrent()||signal.aborted)throw Error('Incomplete or stale source assembly. No source changed.')
 const assembled:LeafCandidate={...candidate,edits:candidate.edits.map(e=>({...e,replacement:returned.get(e.id)!}))}
 if(leafCandidateIdentity(assembled)!==leafCandidateIdentity(candidate))throw Error('Assembled graph differs from the exact plan.')
 return {runId,candidate:assembled,before:Object.fromEntries(inputs.map(input=>[input.edit.id,input.before])),candidateDigest:await sha(leafCandidateIdentity(assembled)),planDigest:report.planDigest,files:[...files.keys()],workerStarts:report.workerStarts,rootReceipts}
}
