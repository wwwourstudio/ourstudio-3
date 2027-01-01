import type {ArchivedModuleCreation} from './ownerModuleCreationArchive'
import type {SourceModuleGraph} from './sourceModuleGraph'
import {openMatrixDraftStore} from './matrixGraphDraftStore'
import {assertGraphBoundCandidateCurrent} from './graphExecutionAdmission'
/** Bound graph candidates add a required executable guard on top of, never instead of,
 * the existing isolated TypeScript compiler. Direct legacy module candidates are unchanged. */
export async function openGraphBoundCompileAdmission(owner:string,record:ArchivedModuleCreation,graph:SourceModuleGraph|null,current:()=>boolean,signal:AbortSignal){
 if(!graph||!current()||signal.aborted)throw Error('Executable qualification blocked: current exact source graph unavailable. Audit source first.')
 const store=await openMatrixDraftStore(owner,current,true)
 const verify=async()=>{if(!current()||signal.aborted)throw Error('Owner or graph scope changed.');const draft=await store.read();await assertGraphBoundCandidateCurrent(record,{owner,draft,graph});if(!current()||signal.aborted)throw Error('Owner or graph scope changed.')}
 try{await verify();return {verify,close:store.close}}catch(e){store.close();throw e}
}
