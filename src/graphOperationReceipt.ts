import {digestSource} from './browserSystemSource'
import {graphOperationFor} from './graphOperationCatalog'
import type {ModuleCreationArtifact} from './runDojoModuleCreation'
const sha=(s:string)=>digestSource('SHA-256',new TextEncoder().encode(s))
type Rollup={id:string;child:string;childDigest:string;digest:string;status:'candidate-receipt-only'}
export type GraphOperationBinding={schema:'ourstudio.graph-operation-receipt.v1';operation:string;leaf:string;project:'system:ourstudio';ownerScope:string;matrixRevision:number;matrixDigest:string;ancestorIds:string[];inputDigest:string;sourceRevision:string;sourceTree:string;candidateDigest:string;workerReceipts:string[];rollups:Rollup[];status:'candidate-verified-not-compiled';receiptDigest:string}
const hex=(x:unknown)=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const identity=(r:Omit<GraphOperationBinding,'receiptDigest'>)=>JSON.stringify([r.schema,r.operation,r.leaf,r.project,r.ownerScope,r.matrixRevision,r.matrixDigest,r.ancestorIds,r.inputDigest,r.sourceRevision,r.sourceTree,r.candidateDigest,r.workerReceipts,r.rollups,r.status])
export const graphOperationInputDigest=(intent:unknown)=>sha(JSON.stringify(intent))
export async function makeGraphOperationReceipt(leaf:string,matrixRevision:number,matrixDigest:string,ancestorIds:string[],artifact:ModuleCreationArtifact):Promise<GraphOperationBinding>{
 const op=graphOperationFor(leaf),s=artifact.synthesis,c=artifact.candidate;if(!op||op.lane!=='component-model'||!s)throw Error('Qualified synthesis evidence is absent.')
 const {MATRIX_SEED}=await import('./matrixGraphSeed');const parents=new Map(MATRIX_SEED.flatMap(r=>r[3].map(id=>[id,r[0]] as const)));const expected:string[]=[];for(let id:string|undefined=leaf;id;id=parents.get(id))expected.unshift(id);if(JSON.stringify(expected)!==JSON.stringify(ancestorIds))throw Error('Exact operation ancestry mismatch.')
 const workerReceipts=[s.receiptDigest,...artifact.workers.map(w=>w.digest)],rollups:Rollup[]=[];let child=leaf,childDigest=await sha(JSON.stringify([leaf,matrixDigest,artifact.candidateDigest,workerReceipts]));for(const id of ancestorIds.slice(0,-1).reverse()){const status='candidate-receipt-only' as const,digest=await sha(JSON.stringify([id,child,childDigest,status]));rollups.push({id,child,childDigest,digest,status});child=id;childDigest=digest}
 const receipt:Omit<GraphOperationBinding,'receiptDigest'>={schema:'ourstudio.graph-operation-receipt.v1',operation:op.id,leaf,project:op.project,ownerScope:c.ownerScope,matrixRevision,matrixDigest,ancestorIds:[...ancestorIds],inputDigest:await graphOperationInputDigest({goal:s.goal,importerId:c.importer.id}),sourceRevision:c.revision,sourceTree:c.tree,candidateDigest:artifact.candidateDigest,workerReceipts,rollups,status:'candidate-verified-not-compiled'}
 return {...receipt,receiptDigest:await sha(identity(receipt))}
}
/** Encrypted candidate archive verifies binding again on every readback. Historical matrix digest is a pinned identity, not proof of latest graph state. */
export async function verifyGraphOperationReceipt(artifact:ModuleCreationArtifact,raw:unknown):Promise<boolean>{
 try{if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join(',')!=='ancestorIds,candidateDigest,inputDigest,leaf,matrixDigest,matrixRevision,operation,ownerScope,project,receiptDigest,rollups,schema,sourceRevision,sourceTree,status,workerReceipts')return false
 const v=raw as GraphOperationBinding;if(!Number.isSafeInteger(v.matrixRevision)||v.matrixRevision<0||!hex(v.matrixDigest)||!Array.isArray(v.ancestorIds)||v.ancestorIds.length<2||v.ancestorIds.length>32||v.ancestorIds[0]!=='site-root'||v.ancestorIds.at(-1)!==v.leaf||new Set(v.ancestorIds).size!==v.ancestorIds.length||v.ancestorIds.some(x=>typeof x!=='string'||x.length>128)||!hex(v.receiptDigest))return false
 const e=await makeGraphOperationReceipt(v.leaf,v.matrixRevision,v.matrixDigest,v.ancestorIds,artifact)
 return JSON.stringify(v)===JSON.stringify(e)
 }catch{return false}
}
