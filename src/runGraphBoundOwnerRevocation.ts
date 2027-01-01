import {admitGraphExecutionClosure} from './graphExecutionAdmission'
import {OWNER_REVOCATION_TARGET,OWNER_REVOCATION_OPERATION,validOwnerRevocationIntent,readOwnerRevocationReceipt,type OwnerRevocationRequest} from './ownerRevocationContract'
import {canonicalJson,sha256} from './releaseProtocol'
import type {MatrixDraft} from './matrixGraphDraft'
/** Current owner-only observation; no source/candidate, Neo, compile or release action. */
export async function runGraphBoundOwnerRevocation(input:unknown,ctx:{owner:string;current:()=>boolean;signal:AbortSignal;readDraft:()=>Promise<MatrixDraft>;expectedMatrixRevision?:number;check:(request:OwnerRevocationRequest)=>Promise<unknown>}){
 const current=()=>{if(!ctx.owner||!ctx.current()||ctx.signal.aborted)throw Error('Protected owner or operation scope changed. No current revocation receipt.')}
 current();if(!validOwnerRevocationIntent(input))throw Error('Exact current-owner revocation intent required.')
 const draft=await ctx.readDraft(),digest=await sha256(JSON.stringify(draft));current()
 if(ctx.expectedMatrixRevision!==undefined&&draft.revision!==ctx.expectedMatrixRevision||draft.overrides.some(r=>r.id===OWNER_REVOCATION_TARGET))throw Error('Reviewed Matrix revision or revocation contract changed.')
 const admitted=admitGraphExecutionClosure(draft,OWNER_REVOCATION_TARGET,new Map([[OWNER_REVOCATION_TARGET,input]]))
 if(!admitted.admitted||admitted.requiredIds.length!==1||admitted.operations.length!==1||admitted.operations[0].id!==OWNER_REVOCATION_OPERATION)throw Error('Exact atomic revocation check is not admitted.')
 const request:OwnerRevocationRequest={schema:'ourstudio.owner-revocation-request.v1',challenge:Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')}
 const raw=await ctx.check(request);current();const latest=await ctx.readDraft()
 if(latest.revision!==draft.revision||await sha256(JSON.stringify(latest))!==digest)throw Error('Current Matrix revision changed during revocation observation.')
 const receipt=await readOwnerRevocationReceipt(ctx.owner,request,raw);current();if(!receipt)throw Error('Exact fresh provider revocation receipt unavailable.')
 const body={schema:'ourstudio.graph-owner-revocation-observation.v1' as const,project:'system:ourstudio' as const,leaf:OWNER_REVOCATION_TARGET,matrixRevision:draft.revision,matrixDigest:digest,ownerScope:receipt.ownerScope,providerReceipt:receipt,authorityGranted:false as const,compileAuthorized:false as const,publishAuthorized:false as const}
 const receiptDigest=await sha256(canonicalJson(body));current();if(Date.now()>=receipt.expiresAt)throw Error('Current owner observation expired. No current revocation receipt.')
 return {...body,receiptDigest}
}
