import {admitGraphExecutionClosure,graphExecutionBlockers} from './graphExecutionAdmission'
import {matrixDraftRows,type MatrixDraft} from './matrixGraphDraft'
import {canonicalJson,sha256} from './releaseProtocol'
import {validateNeoDag,type NeoDagPlan} from './neoDependencyDag'
import type {SourceModuleGraph} from './sourceModuleGraph'
export type GraphDagInput={leaf:string;operationId:string;typedInput:unknown;matrixDigest:string;sourceRevision:string;sourceTree:string;inputDigest:string}
export type AdmittedGraphDag={target:string;requiredIds:string[];matrixDigest:string;plan:NeoDagPlan<GraphDagInput>}
const hash=(x:unknown)=>sha256(canonicalJson(x))
/** Flatten containment and aliases to operations. A branch's explicit prerequisite
 * edges constrain every executable descendant; siblings are not serialized unless
 * the dependency graph actually requires it. No runtime binding is invented. */
export async function buildGraphOperationDag(draft:MatrixDraft,target:string,inputs:ReadonlyMap<string,unknown>,owner:string,graph:SourceModuleGraph):Promise<AdmittedGraphDag>{
 const closure=admitGraphExecutionClosure(draft,target,inputs);if(!closure.admitted)throw Error('Executable qualification blocked: '+graphExecutionBlockers(closure))
 const rows=new Map(matrixDraftRows(draft).map(r=>[r[0],r])),bound=new Map<string,typeof closure.operations[number]>(closure.operations.map(o=>[o.leaf,o])),memo=new Map<string,string[]>(),edges=new Map<string,Set<string>>(closure.operations.map(o=>[o.leaf,new Set<string>()]))
 const terminals=(id:string):string[]=>{const cached=memo.get(id);if(cached)return cached;const r=rows.get(id)!;const result=bound.has(id)?[id]:[...new Set([...r[3],...(r[4]?[r[4]]:[])].flatMap(terminals))];memo.set(id,result);return result}
 for(const id of closure.requiredIds){const r=rows.get(id)!;for(const op of terminals(id))for(const p of r[5])for(const dep of terminals(p))if(dep!==op)edges.get(op)!.add(dep)}
 // Scope digests bind the entire selected revision and source tree, not caller-supplied scheduler authority.
 const matrixDigest=await sha256(JSON.stringify(draft)),ownerScope=await sha256(owner),revision=graph.revision,tree=graph.tree
 const nodes=await Promise.all(closure.operations.map(async o=>{const input=structuredClone(inputs.get(o.leaf));return {id:o.leaf,deps:[...edges.get(o.leaf)!].sort(),recipe:o.id,input:{leaf:o.leaf,operationId:o.id,typedInput:input,inputDigest:await hash(input),matrixDigest,sourceRevision:revision,sourceTree:tree}}}))
 const basis={target,requiredIds:closure.requiredIds,matrixDigest,revision,tree,nodes},scope={projectId:'system:ourstudio',baseVersion:draft.revision,ownerScope,pageId:'matrix:'+target,siteDigest:await hash(basis),dojoInstanceId:'dojo-'+(await hash([ownerScope,'system:ourstudio','dojo'])).slice(0,16),siteNeoInstanceId:'neo-'+(await hash([ownerScope,'system:ourstudio','neo'])).slice(0,16)}
 const plan={scope,nodes};validateNeoDag(plan);return {target,requiredIds:closure.requiredIds,matrixDigest,plan}
}
