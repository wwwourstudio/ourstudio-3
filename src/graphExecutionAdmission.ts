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
 function visit(start:string){const stack=[start];while(stack.length){const id=stack.pop()!;if(seen.has(id))continue;seen.add(id);requiredIds.push(id)
  const r=rows.get(id);if(!r){issue(id,'missing-node','Required exact graph identity is absent.');continue}
  if(!protectedScope(id)){issue(id,'wrong-scope','Required graph identity is not protected in this owner scope.');continue}
  const bindings=GRAPH_OPERATION_CATALOG.filter(b=>b.leaf===id),compound=r[3].length>0||Boolean(r[4])
  if(compound&&bindings.length)issue(id,'compound-operation','A branch or alias is not an atomic worker target. An existing binding cannot execute it.')
  if(!compound){if(bindings.length===0)issue(id,'unbound-leaf','Required leaf has no qualified versioned operation binding; planned or unknown leaves block executable qualification.')
   else if(bindings.length!==1||GRAPH_OPERATION_CATALOG.filter(b=>b.id===bindings[0].id).length!==1)issue(id,'ambiguous-binding','Exactly one versioned operation binding is required.')
   else{const b=bindings[0];operations.push(b);if(!b.inputSchema||!b.outputSchema||!b.verifierId||!/^.+\.v[1-9][0-9]*$/.test(b.id)||!/^.+\.v[1-9][0-9]*$/.test(b.verifierId))issue(id,'contract-unavailable','Typed input, output, and independent versioned verifier are required.')
    else if(!inputs.has(id)||!b.validate(inputs.get(id)))issue(id,'invalid-input','Required leaf has no valid exact typed input.')}
  }
  const edges=[...r[3],...r[5],...(r[4]?[r[4]]:[])];for(let i=edges.length-1;i>=0;i--)stack.push(edges[i])}
 }
 visit(target);return {target,requiredIds,operations,issues,admitted:issues.length===0&&operations.length>0}
}
export function graphExecutionBlockers(admission:GraphExecutionAdmission){return admission.issues.length?admission.issues.slice(0,12).map(i=>i.id+' ['+i.reason+'] '+i.detail).join('; ')+(admission.issues.length>12?'; '+(admission.issues.length-12)+' additional required blockers in this closure.':''):'The exact required closure has no executable operation.'}
/** One trusted runtime contract can be referenced by any compatible protected atomic leaf. Graph data never supplies executable functions. */
export type ReusableGraphOperation={id:string;inputSchema:string;outputSchema:string;verifierId:string;validateInput:(value:unknown)=>boolean;execute:(input:unknown,signal:AbortSignal)=>Promise<unknown>;verify:(input:unknown,output:unknown,signal:AbortSignal)=>Promise<boolean>}
export type ReusableGraphReceipt={schema:'ourstudio.reusable-graph-execution.v1';ownerScope:string;leaf:string;operationId:string;verifierId:string;revision:number;graphDigest:string;inputDigest:string;outputDigest:string;prerequisites:string[];receiptDigest:string}
export function resolveReusableGraphBinding(draft:MatrixDraft,id:string,registry:readonly ReusableGraphOperation[]){
 if(!validateMatrixDraft(draft))throw Error('Invalid graph snapshot.')
 const rows=matrixDraftRows(draft),by=new Map(rows.map(row=>[row[0],row])),parents=new Map(rows.flatMap(row=>row[3].map(child=>[child,row[0]] as const))),row=by.get(id),record=draft.records.find(r=>r.id===id)
 if(!row||!record)throw Error('Exact authored graph leaf not found.')
 let protectedScope=false;for(let parent:string|undefined=id;parent;parent=parents.get(parent))if(parent==='design-1')protectedScope=true
 if(!protectedScope||row[3].length||row[4])throw Error('Select one protected atomic non-alias leaf.')
 const declarations=record.checks.filter(s=>s.startsWith('operation:')).map(s=>s.slice(10));if(declarations.length!==1)throw Error('Exactly one versioned operation declaration is required.')
 const candidates=registry.filter(op=>op.id===declarations[0]);if(candidates.length!==1)throw Error('Unqualified or ambiguous reusable operation '+declarations[0]+'.')
 const operation=candidates[0],versioned=(s:string)=>/^[-A-Za-z0-9_.]+\.v[1-9][0-9]*$/.test(s);if(![operation.id,operation.inputSchema,operation.outputSchema,operation.verifierId].every(versioned)||typeof operation.execute!=='function'||typeof operation.verify!=='function'||typeof operation.validateInput!=='function')throw Error('Typed operation or independent verifier unavailable.')
 return {leaf:id,operation,prerequisiteIds:[...row[5]]}
}
/** The caller supplies only compiled, authorized adapters and a verified receipt port; graph records supply exact data, not arbitrary code. */
export async function executeReusableGraphLeaf(args:{owner:string;target:string;input:unknown;registry:readonly ReusableGraphOperation[];readDraft:()=>Promise<MatrixDraft>;current:()=>boolean;signal:AbortSignal;verifyPrerequisite:(id:string,graphDigest:string,ownerScope:string)=>Promise<string|null>;retain:(receipt:ReusableGraphReceipt,output:unknown)=>Promise<ReusableGraphReceipt>;onPhase?:(phase:'admit'|'neo'|'verifier'|'receipt'|'complete')=>void}){
 const {owner,target,input,registry,readDraft,current,signal,verifyPrerequisite,retain,onPhase}=args,check=()=>{if(!owner||!current()||signal.aborted)throw Error('Owner execution scope changed.')};check();onPhase?.('admit');const draft=await readDraft(),binding=resolveReusableGraphBinding(draft,target,registry),ownerScope=await sha(owner),graphDigest=await sha(JSON.stringify(draft)),exactInput=structuredClone(input);check();if(!binding.operation.validateInput(exactInput))throw Error('Invalid exact typed input for '+binding.operation.id)
 const prerequisites:string[]=[];for(const id of binding.prerequisiteIds){check();const receipt=await verifyPrerequisite(id,graphDigest,ownerScope);if(!receipt||!/^([a-f0-9]{64})$/.test(receipt))throw Error('Unverified prerequisite: '+id);prerequisites.push(receipt)}
 const pin=async()=>{check();const fresh=await readDraft();if(fresh.revision!==draft.revision||await sha(JSON.stringify(fresh))!==graphDigest)throw Error('Graph changed during execution.');check()};await pin();const inputDigest=await sha(JSON.stringify(exactInput));onPhase?.('neo');const output=await binding.operation.execute(exactInput,signal);await pin();onPhase?.('verifier');if(!await binding.operation.verify(exactInput,output,signal))throw Error('Independent operation verifier disagreed.');await pin();const body={schema:'ourstudio.reusable-graph-execution.v1' as const,ownerScope,leaf:target,operationId:binding.operation.id,verifierId:binding.operation.verifierId,revision:draft.revision,graphDigest,inputDigest,outputDigest:await sha(JSON.stringify(output)),prerequisites},receipt={...body,receiptDigest:await sha(JSON.stringify(body))};onPhase?.('receipt');const saved=await retain(receipt,output);await pin();if(JSON.stringify(saved)!==JSON.stringify(receipt))throw Error('Exact graph receipt readback failed.');onPhase?.('complete');return {receipt,output}
}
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
