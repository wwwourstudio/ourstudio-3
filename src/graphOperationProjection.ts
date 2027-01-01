import type {DepNode,DepIssue} from './dependencyMap'
import type {MatrixDraft} from './matrixGraphDraft'
import type {SourceModuleGraph} from './sourceModuleGraph'
import type {ArchivedModuleCreation} from './ownerModuleCreationArchive'
import {assertGraphBoundCandidateCurrent} from './graphExecutionAdmission'
import {validNewModuleReceipt} from './sourceModuleCreation'
export const GRAPH_OPERATION_RECEIPT_EVENT='ourstudio-graph-operation-receipt-changed'
function node(id:string,label:string,sublabel:string,status:DepNode['status'],children:DepNode[]=[],issues:DepIssue[]=[],requirementIds?:string[]):DepNode{
 const errorCount=issues.filter(i=>i.severity==='error').length+children.reduce((n,c)=>n+c.errorCount,0),warningCount=issues.filter(i=>i.severity==='warning').length+children.reduce((n,c)=>n+c.warningCount,0)
 return {id,label,sublabel,kind:children.length?'group':'leaf',status:errorCount?'error':warningCount?'warning':status,ownStatus:status,issues,errorCount,warningCount,issueCount:errorCount+warningCount,children,...(requirementIds?{requirementIds}:{})}
}
/** Only used after exact encrypted archive readback and current-scope admission.
 * The observed candidate has its own node. Canonical architecture remains planned. */
function project(record:ArchivedModuleCreation):DepNode{
 const b=record.binding!,base='graph-operation-evidence:'+record.candidateDigest,constReceipt=record.receipt
 const candidate=node(base+'/candidate','Candidate independently verified','Three verified worker outputs · not an executable release', 'ok')
 const issues:DepIssue[]=constReceipt?.status==='diagnostics'?constReceipt.diagnostics.map((d,i)=>({id:base+'/compile:'+i,severity:'error',code:'TS'+d.code,message:d.path+':'+d.line+':'+d.column+' · TS'+d.code,fixLabel:'Review exact candidate'})):[]
 const compile=constReceipt?node(base+'/compile',constReceipt.status==='clean'?'Exact candidate compiled':'Exact compile blocked · '+constReceipt.total+' errors',constReceipt.status==='clean'?'Confined TypeScript check passed; no publication capability':'Compiler receipt · '+constReceipt.diagnostics.length+' visible diagnostics of '+constReceipt.total,constReceipt.status==='clean'?'ok':'error',[],issues):node(base+'/compile','Exact compile pending','Candidate verification does not establish compiler success.','warning')
 const receiptNode=node(base+'/receipt','Verified operation receipt',b.receiptDigest+' · Matrix revision '+b.matrixRevision+' · Source revision '+b.sourceRevision,'ok')
 const release=node(base+'/release','Not published','No source write, main push or live release authorized by this receipt.','warning')
 const rollups=node(base+'/rollup','Candidate receipt rollup',b.rollups.length+' independently reconstructable ancestor steps; not branch compilation','ok',b.rollups.map((r,i)=>node(base+'/rollup/'+i,r.id,'Candidate receipt only · '+r.digest,'ok')))
 const result=node(base,'Graph operation · '+record.candidate.creation.path.split('/').at(-1),constReceipt?.status==='diagnostics'?'Compiler blocked · unpublished':constReceipt?.status==='clean'?'Exact candidate compiled · unpublished':'Candidate verified · compile pending · unpublished',constReceipt?.status==='diagnostics'?'error':'warning',[candidate,compile,release,receiptNode,rollups],[],[b.leaf])
 result.matrixContract={purpose:'Observed owner-local candidate evidence only. The reusable source operation and its ancestor architecture are not universally marked verified.',inputs:['Matrix revision '+b.matrixRevision,'Source revision '+b.sourceRevision,'Source tree '+b.sourceTree,'Exact leaf '+b.leaf],outputs:['Candidate '+b.candidateDigest,'Operation receipt '+b.receiptDigest,...(constReceipt?['Compiler output '+constReceipt.outputDigest]:[])],checks:['Current owner, project, Matrix digest, source tree and atomic operation independently reverified.','Candidate-only ancestor receipt chain retained. No release authority or publication proof.']}
 return result
}
export async function readGraphOperationProjection(ctx:{owner:string;draft:MatrixDraft;graph:SourceModuleGraph;current:()=>boolean;signal?:AbortSignal}):Promise<DepNode[]>{
 const check=()=>{if(!ctx.current()||ctx.signal?.aborted)throw Error('Owner or graph scope changed.')};check()
 const {openOwnerModuleCreationArchive}=await import('./ownerModuleCreationArchive');check();const archive=await openOwnerModuleCreationArchive(ctx.owner,()=>ctx.current()&&!ctx.signal?.aborted,true)
 try{const h=await archive.history();check();const nodes:DepNode[]=[]
  for(const entry of h.records){if(!entry.graphOperation||entry.revision!==ctx.graph.revision||entry.tree!==ctx.graph.tree||entry.graphOperation.matrixRevision!==ctx.draft.revision)continue
   try{const record=await archive.read(entry.digest);check();if(!record?.binding||record.binding.receiptDigest!==entry.graphOperation.receiptDigest)continue
    await assertGraphBoundCandidateCurrent(record,{owner:ctx.owner,draft:ctx.draft,graph:ctx.graph});check()
    if(record.receipt!==undefined&&!validNewModuleReceipt(record.receipt,record.candidate,record.candidateDigest))continue
    nodes.push(project(record))
   }catch{check()} // Stale, corrupted or mismatched records remain historical only.
  }
  check();return nodes
 }finally{archive.close()}
}
