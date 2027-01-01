import {GRAPH_OPERATION_CATALOG,type GraphOperationDescriptor} from './graphOperationCatalog'
import {matrixDraftRows,validateMatrixDraft,type MatrixDraft} from './matrixGraphDraft'
import {digestSource,gitSourceBlob} from './browserSystemSource'
import {newModuleIdentity,validNewModuleCandidate} from './sourceModuleCreation'
import {sourceFunctionById,type SourceModuleGraph} from './sourceModuleGraph'
import {verifyGraphOperationReceipt} from './graphOperationReceipt'
import type {ArchivedModuleCreation} from './ownerModuleCreationArchive'
const sha=(s:string)=>digestSource('SHA-256',new TextEncoder().encode(s))
export type GraphExecutionIssue={id:string;reason:'invalid-graph'|'missing-node'|'wrong-scope'|'compound-operation'|'unbound-leaf'|'ambiguous-binding'|'contract-unavailable'|'invalid-input'|'unverified-receipt';detail:string}
export type GraphExecutionAdmission={target:string;requiredIds:string[];operations:GraphOperationDescriptor[];issues:GraphExecutionIssue[];admitted:boolean}
/** Structural graph persistence is separate. Only the selected required closure is
 * admitted; every terminal operation must be unique, typed and independently verifiable. */
export function admitGraphExecutionClosure(draft:MatrixDraft,target:string,inputs:ReadonlyMap<string,unknown>):GraphExecutionAdmission{
 const issues:GraphExecutionIssue[]=[],requiredIds:string[]=[],operations:GraphOperationDescriptor[]=[]
 const issue=(id:string,reason:GraphExecutionIssue['reason'],detail:string)=>issues.push({id,reason,detail})
 if(!validateMatrixDraft(draft)){issue(target,'invalid-graph','Graph record validation failed.');return {target,requiredIds,operations,issues,admitted:false}}
 const graphRows=matrixDraftRows(draft),rows=new Map(graphRows.map(r=>[r[0],r])),parents=new Map(graphRows.flatMap(r=>r[3].map(c=>[c,r[0]] as const))),seen=new Set<string>()
 const protectedScope=(id:string)=>{for(let n:string|undefined=id;n;n=parents.get(n))if(n==='design-1')return true;return false}
 function visit(id:string){if(seen.has(id))return;seen.add(id);requiredIds.push(id)
  const r=rows.get(id);if(!r){issue(id,'missing-node','Required exact graph identity is absent.');return}
  if(!protectedScope(id)){issue(id,'wrong-scope','Required graph identity is not protected in this owner scope.');return}
  const bindings=GRAPH_OPERATION_CATALOG.filter(b=>b.leaf===id),compound=r[3].length>0||Boolean(r[4])
  if(compound&&bindings.length)issue(id,'compound-operation','A branch or alias is not an atomic worker target. An existing binding cannot execute it.')
  if(!compound){if(bindings.length===0)issue(id,'unbound-leaf','Required leaf has no qualified versioned operation binding; planned or unknown leaves block executable qualification.')
   else if(bindings.length!==1||GRAPH_OPERATION_CATALOG.filter(b=>b.id===bindings[0].id).length!==1)issue(id,'ambiguous-binding','Exactly one versioned operation binding is required.')
   else{const b=bindings[0];operations.push(b);if(!b.inputSchema||!b.outputSchema||!b.verifierId||!/^.+\.v[1-9][0-9]*$/.test(b.id)||!/^.+\.v[1-9][0-9]*$/.test(b.verifierId))issue(id,'contract-unavailable','Typed input, output, and independent versioned verifier are required.')
    else if(!inputs.has(id)||!b.validate(inputs.get(id)))issue(id,'invalid-input','Required leaf has no valid exact typed input.')}
  }
  for(const c of r[3])visit(c);for(const p of r[5])visit(p);if(r[4])visit(r[4])
 }
 visit(target);return {target,requiredIds,operations,issues,admitted:issues.length===0&&operations.length>0}
}
export function graphExecutionBlockers(admission:GraphExecutionAdmission){return admission.issues.length?admission.issues.slice(0,12).map(i=>i.id+' ['+i.reason+'] '+i.detail).join('; ')+(admission.issues.length>12?'; '+(admission.issues.length-12)+' additional required blockers in this closure.':''):'The exact required closure has no executable operation.'}
/** This lane supports one atomic candidate operation, not execution of an arbitrary branch.
 * Verify its candidate, current scope and independent evidence before compiler admission. */
export async function assertGraphBoundCandidateCurrent(record:ArchivedModuleCreation,ctx:{owner:string;draft:MatrixDraft;graph:SourceModuleGraph}){
 const b=record.binding,s=record.synthesis,c=record.candidate
 if(!b||!s)throw Error('Executable qualification blocked: graph binding or independent synthesis receipt missing.')
 const input={goal:s.goal,importerId:c.importer.id},result=admitGraphExecutionClosure(ctx.draft,b.leaf,new Map([[b.leaf,input]]))
 if(!result.admitted)throw Error('Executable qualification blocked: '+graphExecutionBlockers(result))
 if(result.operations.length!==1||result.operations[0].leaf!==b.leaf)throw Error('Executable qualification blocked: this candidate-only lane requires one exact atomic operation and cannot adopt additional prerequisite receipts.')
 const descriptor=result.operations[0],exact=sourceFunctionById(ctx.graph,c.importer.id)
 if(descriptor.lane!=='component-model')throw Error('Executable qualification blocked: this module compiler lane cannot admit a source replacement operation.')
 if(!validNewModuleCandidate(c)||b.ownerScope!==await sha(ctx.owner)||c.ownerScope!==b.ownerScope||b.project!==descriptor.project||b.matrixRevision!==ctx.draft.revision||b.matrixDigest!==await sha(JSON.stringify(ctx.draft))||b.sourceRevision!==ctx.graph.revision||b.sourceTree!==ctx.graph.tree||c.revision!==ctx.graph.revision||c.tree!==ctx.graph.tree||!exact||exact.path!==c.importer.path||exact.blob!==c.importer.blob||exact.start!==c.importer.start||exact.end!==c.importer.end||exact.sha256!==c.importer.beforeSha256||record.candidateDigest!==await sha(newModuleIdentity(c))||await sha(record.before)!==c.importer.beforeSha256||await sha(c.creation.content)!==c.creation.sha256||await gitSourceBlob(c.creation.content)!==c.creation.blob||!await verifyGraphOperationReceipt(record,b))throw Error('Executable qualification blocked: '+b.leaf+' [unverified-receipt] exact owner, Matrix revision, source, candidate or receipt digest mismatch.')
 const verifier=await descriptor.load();if(!await verifier.verifyComponentModelEvidence(c,record.candidateDigest,s,record.workers.map(w=>w.id),record.before))throw Error('Executable qualification blocked: '+b.leaf+' [unverified-receipt] independent typed output verifier did not agree.')
 const [create,importer]=record.workers;if(record.workers.length!==2||create.id===importer.id||create.digest!==await sha(JSON.stringify([create.id,'create:'+c.creation.path,await sha(''),c.creation.sha256]))||importer.digest!==await sha(JSON.stringify([importer.id,c.importer.id,c.importer.beforeSha256,await sha(c.importer.replacement)])))throw Error('Executable qualification blocked: '+b.leaf+' [unverified-receipt] exact worker evidence mismatch.')
 return result
}
