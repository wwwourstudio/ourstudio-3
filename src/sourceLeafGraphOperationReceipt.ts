import {bindAxiomInstancePair} from './axiomSiteInstance'
import {copyDigest} from './localCopyEdit'
import {canonicalJson,sha256} from './releaseProtocol'
import {validLeafCandidate,leafCandidateIdentity,type LeafCandidate} from './dojoSourceLeafPlan'
import {neoIdForNode,NEO_DAG_SCHEMA} from './neoDependencyDag'
import type {SourceLeafRootEvidence} from './runDojoSourceLeafPlan'
import {SOURCE_LEAF_OPERATION,SOURCE_LEAF_OPERATION_INPUT,SOURCE_LEAF_OPERATION_TARGET,type SourceLeafOperationIntent,validSourceLeafOperationIntent} from './sourceLeafOperationDescriptor'

const digest=(x:unknown)=>sha256(canonicalJson(x))
const hex=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v)
type Rollup={id:string;child:string;childDigest:string;digest:string;status:'candidate-receipt-only'}
export type SourceLeafGraphBinding={
 schema:'ourstudio.graph-bound-source-leaf-receipt.v1';operation:typeof SOURCE_LEAF_OPERATION;leaf:typeof SOURCE_LEAF_OPERATION_TARGET;project:'system:ourstudio'
 ownerScope:string;matrixRevision:number;matrixDigest:string;ancestorIds:string[];inputDigest:string;sourceRevision:string;sourceTree:string
 candidateDigest:string;worker:SourceLeafRootEvidence;rollups:Rollup[];status:'candidate-verified-not-compiled';receiptDigest:string
}
type EvidenceCandidate={candidate:LeafCandidate;before:Record<string,string>}
export const sourceLeafOperationIntent=(candidate:LeafCandidate):SourceLeafOperationIntent=>({schema:SOURCE_LEAF_OPERATION_INPUT,edits:[{id:candidate.edits[0].id,code:candidate.edits[0].replacement}]})

/** Exact canonical ancestry; protected graph is planning data, not a receipt. */
export async function sourceLeafOperationAncestry(){
 const {MATRIX_SEED}=await import('./matrixGraphSeed')
 const by=new Map(MATRIX_SEED.map(r=>[r[0],r])),parents=new Map(MATRIX_SEED.flatMap(r=>r[3].map(id=>[id,r[0]] as const))),r=by.get(SOURCE_LEAF_OPERATION_TARGET)
 if(!r||r[2]!=='protected'||r[3].length||r[4]||r[5].length)throw Error('Canonical replacement operation is not atomic.')
 const ancestorIds:string[]=[];for(let id:string|undefined=r[0];id;id=parents.get(id))ancestorIds.unshift(id)
 if(ancestorIds[0]!=='site-root'||!ancestorIds.includes('design-1'))throw Error('Exact protected graph ancestry unavailable.')
 return ancestorIds
}

/** Independently reconstruct the existing Neo scheduler receipt. This lane
 * qualifies one directly observed atomic worker, not a decomposed/reused run. */
async function validWorker(owner:string,artifact:EvidenceCandidate,evidence:SourceLeafRootEvidence){
 if(!evidence||Object.keys(evidence).sort().join(',')!=='executionId,receipt,workerObserved'||evidence.workerObserved!==true||!uuid(evidence.executionId))return false
 const edit=artifact.candidate.edits[0],before=artifact.before[edit.id],receipt=evidence.receipt
 if(!receipt||Object.keys(receipt).sort().join(',')!=='childReceipts,digest,inputDigest,neoId,nodeDigest,nodeId,note,schema,scope'||receipt.schema!==NEO_DAG_SCHEMA||receipt.nodeId!=='source-edit-0'||!Array.isArray(receipt.childReceipts)||receipt.childReceipts.length)return false
 const scope=receipt.scope,pair=await bindAxiomInstancePair('site','private:'+owner,'system:ourstudio')
 if(!scope||Object.keys(scope).sort().join(',')!=='baseVersion,dojoInstanceId,ownerScope,pageId,projectId,siteDigest,siteNeoInstanceId'||scope.projectId!=='system:ourstudio'||scope.baseVersion!==0||scope.ownerScope!==await copyDigest(['ourstudio-local-copy-v1',owner,'system:ourstudio'])||scope.dojoInstanceId!==pair.dojoInstanceId||scope.siteNeoInstanceId!==pair.neoInstanceId||!hex(scope.siteDigest)||typeof scope.pageId!=='string'||!scope.pageId)return false
 if(receipt.neoId!==await neoIdForNode(scope,receipt.nodeId))return false
 const node={id:receipt.nodeId,recipe:'source-range-replacement',deps:[],input:{edit,before}},nodeDigest=await digest(node),childReceipts:[]=[]
 const inputDigest=await digest({scope,nodeDigest,neoId:receipt.neoId,childReceipts})
 const note=receipt.note
 if(!note||Object.keys(note).sort().join(',')!=='afterSha256,beforeSha256,code,id'||note.id!==edit.id||note.code!==edit.replacement||note.beforeSha256!==edit.beforeSha256||note.afterSha256!==await sha256(edit.replacement)||before===edit.replacement||await sha256(before)!==edit.beforeSha256)return false
 return receipt.nodeDigest===nodeDigest&&receipt.inputDigest===inputDigest&&receipt.digest===await digest({schema:NEO_DAG_SCHEMA,scope,nodeId:receipt.nodeId,neoId:receipt.neoId,nodeDigest,inputDigest,childReceipts,note})
}
export async function makeSourceLeafGraphBinding(owner:string,matrixRevision:number,matrixDigest:string,ancestorIds:string[],artifact:EvidenceCandidate,worker:SourceLeafRootEvidence):Promise<SourceLeafGraphBinding>{
 const c=artifact.candidate,ownerScope=await sha256(owner)
 if(!owner||!validLeafCandidate(c)||c.edits.length!==1||c.schema==='ourstudio.source-leaf-candidate.v2'&&c.ownerScope!==ownerScope||!artifact.before||Object.keys(artifact.before).length!==1||typeof artifact.before[c.edits[0].id]!=='string'||!Number.isSafeInteger(matrixRevision)||matrixRevision<0||!hex(matrixDigest)||canonicalJson(ancestorIds)!==canonicalJson(await sourceLeafOperationAncestry())||!await validWorker(owner,artifact,worker))throw Error('Independent graph-bound source replacement receipt verification failed.')
 const intent=sourceLeafOperationIntent(c);if(!validSourceLeafOperationIntent(intent))throw Error('Exact source replacement input unavailable.')
 const candidateDigest=await sha256(leafCandidateIdentity(c)),rollups:Rollup[]=[];let child:string=SOURCE_LEAF_OPERATION_TARGET,childDigest=await digest([child,matrixDigest,candidateDigest,worker.receipt.digest])
 for(const id of ancestorIds.slice(0,-1).reverse()){const status='candidate-receipt-only' as const,d=await digest([id,child,childDigest,status]);rollups.push({id,child,childDigest,digest:d,status});child=id;childDigest=d}
 const body:Omit<SourceLeafGraphBinding,'receiptDigest'>={schema:'ourstudio.graph-bound-source-leaf-receipt.v1',operation:SOURCE_LEAF_OPERATION,leaf:SOURCE_LEAF_OPERATION_TARGET,project:'system:ourstudio',ownerScope,matrixRevision,matrixDigest,ancestorIds:[...ancestorIds],inputDigest:await digest(intent),sourceRevision:c.revision,sourceTree:c.tree,candidateDigest,worker:structuredClone(worker),rollups,status:'candidate-verified-not-compiled'}
 return {...body,receiptDigest:await digest(body)}
}
/** Archive readback authenticates scope, exact replacement and scheduler proof, not just a JSON shape. */
export async function verifySourceLeafGraphBinding(owner:string,artifact:EvidenceCandidate,untrusted:unknown):Promise<boolean>{
 try{
  if(!untrusted||typeof untrusted!=='object'||Array.isArray(untrusted))return false
  const b=untrusted as SourceLeafGraphBinding
  return canonicalJson(b)===canonicalJson(await makeSourceLeafGraphBinding(owner,b.matrixRevision,b.matrixDigest,b.ancestorIds,artifact,b.worker))
 }catch{return false}
}
