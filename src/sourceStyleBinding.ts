import {digestSource,gitSourceBlob} from './browserSystemSource'
import {validSourceStyleReceipt,type SourceStyleQuery} from './sourceStyleSynthesis'
import type {SourceModuleGraph} from './sourceModuleGraph'
import type {SourceFile} from './protectedSystemProject'
const sha=(s:string)=>digestSource('SHA-256',new TextEncoder().encode(s))
export async function bindSourceStyle(q:SourceStyleQuery,raw:unknown,file:SourceFile,graph:SourceModuleGraph,owner:string){
 if(!validSourceStyleReceipt(raw,q)||raw.ownerScope!==await sha(owner)||file.path!==q.path||file.revision!==q.revision||file.tree!==q.tree||graph.revision!==q.revision||graph.tree!==q.tree||file.blob!==raw.blob||await gitSourceBlob(file.text)!==raw.blob||await sha(file.text)!==raw.sourceSha256)return null
 const marker=q.attribute+'="'+q.value+'"',before='className="'+raw.before+'"',after='className="'+raw.after+'"',opening=file.text.slice(raw.openingStart,raw.openingEnd)
 if(file.text.split(marker).length!==2||!opening.includes(marker)||!opening.startsWith('<')||!opening.endsWith('>')||opening.split(before).length!==2||file.text.slice(raw.classStart,raw.classEnd)!==before)return null
 const source=graph.files.find(f=>f.path===q.path&&f.blob===file.blob),ranges=source?.regions?.filter(r=>r.start<=raw.classStart&&r.end>=raw.classEnd)
 if(ranges?.length!==1)return null
 const r=ranges[0],part=file.text.slice(r.start,r.end);if(await sha(part)!==r.sha256)return null
 const code=part.slice(0,raw.classStart-r.start)+after+part.slice(raw.classEnd-r.start)
 if(await sha(file.text.slice(0,r.start)+code+file.text.slice(r.end))!==raw.candidateSha256)return null
 return {id:'source-region:'+q.path+':'+r.start,code,before:raw.before,after:raw.after}
}
/** Historical typed style evidence is independently rebound to exact original
 * source bytes, not trusted because a task was once marked complete. */
export type StaticStyleTaskEvidence={
 schema:'ourstudio.static-style-task-evidence.v1';taskId:string;ownerScope:string;inputReceipt:string;request:import('./sourceStyleSynthesis').SourceStyleIntent;locator:import('./sourceStyleSynthesis').SourceStyleReceipt;file:SourceFile;before:string;candidate:import('./dojoSourceLeafPlan').LeafCandidate;candidateDigest:string;bindingReceipt:string|null;compilerReceipt:string|null;receiptDigest:string
}
export async function makeStaticStyleTaskEvidence(owner:string,taskId:string,inputReceipt:string,request:import('./sourceStyleSynthesis').SourceStyleIntent,raw:unknown,file:SourceFile,graph:SourceModuleGraph):Promise<StaticStyleTaskEvidence>{
 const q={...request,revision:graph.revision,tree:graph.tree},edit=await bindSourceStyle(q,raw,file,graph,owner),plans=await import('./dojoSourceLeafPlan')
 if(!edit||!validSourceStyleReceipt(raw,q))throw Error('Exact typed static style token could not be verified.')
 const candidate=plans.bindOwnerLeafPlan(graph,[{id:edit.id,code:edit.code}],await sha(owner));if(!candidate||candidate.edits.length!==1)throw Error('Exact style candidate unavailable.')
 const e=candidate.edits[0],body={schema:'ourstudio.static-style-task-evidence.v1' as const,taskId,ownerScope:await sha(owner),inputReceipt,request,locator:raw,file,before:file.text.slice(e.start,e.end),candidate,candidateDigest:await sha(plans.leafCandidateIdentity(candidate)),bindingReceipt:null,compilerReceipt:null}
 const evidence={...body,receiptDigest:await sha(JSON.stringify(body))}
 if(new TextEncoder().encode(JSON.stringify(evidence)).byteLength>47000)throw Error('Exact style source exceeds the encrypted task evidence budget. No worker assigned.')
 return evidence
}
export async function staticStyleTaskEvidenceValid(owner:string,first:import('./privateAdminTaskPlanner').TaskInputReceipt,raw:unknown):Promise<boolean>{
 try{
  const r=raw as StaticStyleTaskEvidence,hex=(s:unknown)=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s),plans=await import('./dojoSourceLeafPlan')
  if(!r||Object.keys(r).sort().join(',')!=='before,bindingReceipt,candidate,candidateDigest,compilerReceipt,file,inputReceipt,locator,ownerScope,receiptDigest,request,schema,taskId'||r.schema!=='ourstudio.static-style-task-evidence.v1'||first.result.requestedOutcome!=='static-source-style'||r.taskId!==first.result.taskId||r.inputReceipt!==first.receiptDigest||r.ownerScope!==await sha(owner)||JSON.stringify(r.request)!==JSON.stringify(first.result.sourceStyle)||r.bindingReceipt!==null&&!hex(r.bindingReceipt)||r.compilerReceipt!==null&&(!r.bindingReceipt||!hex(r.compilerReceipt))||!plans.validLeafCandidate(r.candidate)||r.candidate.schema!=='ourstudio.source-leaf-candidate.v1'||r.candidate.edits.length!==1||r.candidateDigest!==await sha(plans.leafCandidateIdentity(r.candidate)))return false
  const c=r.candidate,e=c.edits[0],file=r.file,q={...r.request,revision:c.revision,tree:c.tree}
  if(!file||file.schema!=='ourstudio.protected-source-file.v1'||e.path!==q.path||file.path!==e.path||file.blob!==e.blob||e.end>file.text.length||r.before!==file.text.slice(e.start,e.end)||!e.id.startsWith('source-region:')||await sha(r.before)!==e.beforeSha256)return false
  // This is only the archived exact range for a historical verification, not a
  // current graph or new execution authorization.
  const range={schema:'ourstudio.source-module-graph.v1' as const,revision:c.revision,tree:c.tree,files:[{path:e.path,blob:e.blob,sourceLength:file.text.length,regions:[{start:e.start,end:e.end,kind:'Archived exact region',sha256:e.beforeSha256}],externalImports:[],imports:[],unresolved:[],functions:[],syntax:'parsed' as const}],edgeCount:0,functionCount:0,regionCount:1,complete:false}
  const rebound=await bindSourceStyle(q,r.locator,file,range,owner)
  if(!rebound||rebound.id!==e.id||rebound.code!==e.replacement)return false
  const {receiptDigest,...body}=r;return receiptDigest===await sha(JSON.stringify(body))
 }catch{return false}
}

