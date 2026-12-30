import {copyDigest,copyScope,verifyLocalCopy,type CopyAction,type CopyEdit,type CopyResult,type CopyScope} from './localCopyEdit'
import {literalCopyProposal} from './previewCopy'
import {planLocalMatrixGraph} from './localMatrixPolicy'
export const COPY_GRAPH_RECIPE='ourstudio.dojo.copy-graph.v1' as const
export const COPY_GRAPH_NODES=[{id:'scope',deps:[]},{id:'literal',deps:['scope']},{id:'neo-copy',deps:['literal']},{id:'independent-check',deps:['neo-copy','scope','literal']}] as const
export type CopyNode=typeof COPY_GRAPH_NODES[number]['id']
export type CopyGraphNote={node:CopyNode;state:'verified'|'blocked'|'waiting';receipt?:string;reason?:'scope'|'literal'|'worker'|'verification'|'prerequisite'}
export type LeafGraphEvidence<R extends string=string,N extends string=string>={recipe:R;graphDigest:string;scopeDigest:string;learnedModel:false;notes:(Omit<CopyGraphNote,'node'>&{node:N})[];status:'verified-to-commit'|'blocked'}
export type CopyGraphEvidence=LeafGraphEvidence<typeof COPY_GRAPH_RECIPE,CopyNode>
export class LeafGraphBlocked extends Error {constructor(readonly evidence:LeafGraphEvidence){super('Local leaf graph is blocked. Your draft is unchanged.')}}
export class CopyGraphBlocked extends Error {constructor(readonly evidence:CopyGraphEvidence){super(evidence.notes.some(n=>n.reason==='worker')?'Local Neo could not check this exact text edit. Your draft is unchanged.':'Local copy graph is blocked. Your draft is unchanged.')}}
/** Run the existing bounded typed recipe, not a learned graph constructor.
 * The owning App still checks current auth/project/version before committing.
 * Only hashes and status are durable notes; never retain the prompt in these notes. */
export async function runScopedLeafGraph<A extends {scope:CopyScope;site:CopyAction['site']},E,T extends {resultDigest:string},R extends string,N extends string>(action:A,expected:E,owner:string|null,recipe:R,nodes:readonly {id:N;deps:readonly N[]}[],qualify:(action:A,expected:E)=>boolean,dispatch:(action:A)=>Promise<T>,verify:(action:A,expected:E,result:T)=>Promise<boolean>):Promise<{result:T;evidence:LeafGraphEvidence<R,N>}> {
 if(nodes.length!==4)throw Error('Expected four typed graph stages')
 const allocation=planLocalMatrixGraph(nodes,4,new TextEncoder().encode(JSON.stringify(action)).length)
 const scopeDigest=await copyDigest(action.scope),graphDigest=await copyDigest({recipe,nodes,policy:allocation.policy})
 const notes:LeafGraphEvidence<R,N>['notes']=nodes.map(({id})=>({node:id,state:'waiting'}));let result:T|undefined
 const evidence=(status:LeafGraphEvidence['status']):LeafGraphEvidence<R,N>=>({recipe,scopeDigest,graphDigest,learnedModel:false,notes:notes.map(n=>({...n})),status})
 for(let i=0;i<nodes.length;i++){
  const {id,deps}=nodes[i],parents=deps.map(d=>notes.find(n=>n.node===d))
  if(parents.some(p=>p?.state!=='verified')){notes[i]={node:id,state:'waiting',reason:'prerequisite'};continue}
  let checked:unknown
  try {
   if(i===0) {const actual=await copyScope(action.site,action.scope.projectId,action.scope.baseVersion,owner);if(JSON.stringify(actual)!==JSON.stringify(action.scope))throw Error();checked=scopeDigest}
   if(i===1) {if(!qualify(action,expected))throw Error();checked=await copyDigest(expected)}
   if(i===2){result=await dispatch(action);if(!result)throw Error();checked=await copyDigest(result)}
   if(i===3){if(!result||!await verify(action,expected,result))throw Error();checked=result.resultDigest}
   notes[i]={node:id,state:'verified',receipt:await copyDigest({recipe,graphDigest,scopeDigest,node:id,parents:parents.map(p=>p!.receipt),checked})}
  }catch {notes[i]={node:id,state:'blocked',reason:i===0?'scope':i===1?'literal':i===2?'worker':'verification'}}
 }
 if(notes.some(n=>n.state!=='verified')||!result)throw new LeafGraphBlocked(evidence('blocked'))
 return {result,evidence:evidence('verified-to-commit')}
}
export async function runCopyGraph(action:CopyAction,expected:CopyEdit,owner:string|null,dispatch:(action:CopyAction)=>Promise<CopyResult>):Promise<{result:CopyResult;evidence:CopyGraphEvidence}> {
 try{return await runScopedLeafGraph(action,expected,owner,COPY_GRAPH_RECIPE,COPY_GRAPH_NODES,(a,e)=>JSON.stringify(literalCopyProposal(a.site,a.selection,a.prompt))===JSON.stringify(e),dispatch,verifyLocalCopy)}
 catch(error){if(error instanceof LeafGraphBlocked)throw new CopyGraphBlocked(error.evidence as CopyGraphEvidence);throw error}
}
