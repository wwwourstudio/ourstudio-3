import {copyDigest,copyScope,verifyLocalCopy,type CopyAction,type CopyEdit,type CopyResult} from './localCopyEdit'
import {literalCopyProposal} from './previewCopy'
import {planLocalMatrixGraph} from './localMatrixPolicy'
export const COPY_GRAPH_RECIPE='ourstudio.dojo.copy-graph.v1' as const
export const COPY_GRAPH_NODES=[{id:'scope',deps:[]},{id:'literal',deps:['scope']},{id:'neo-copy',deps:['literal']},{id:'independent-check',deps:['neo-copy','scope','literal']}] as const
export type CopyNode=typeof COPY_GRAPH_NODES[number]['id']
export type CopyGraphNote={node:CopyNode;state:'verified'|'blocked'|'waiting';receipt?:string;reason?:'scope'|'literal'|'worker'|'verification'|'prerequisite'}
export type CopyGraphEvidence={recipe:typeof COPY_GRAPH_RECIPE;graphDigest:string;scopeDigest:string;learnedModel:false;notes:CopyGraphNote[];status:'verified-to-commit'|'blocked'}
export class CopyGraphBlocked extends Error {constructor(readonly evidence:CopyGraphEvidence){super(evidence.notes.some(n=>n.reason==='worker')?'Local Neo could not check this exact text edit. Your draft is unchanged.':'Local copy graph is blocked. Your draft is unchanged.')}}
/** Run the existing bounded typed recipe, not a learned graph constructor.
 * The owning App still checks current auth/project/version before committing.
 * Only hashes and status are durable notes; never retain the prompt in these notes. */
export async function runCopyGraph(action:CopyAction,expected:CopyEdit,owner:string|null,dispatch:(action:CopyAction)=>Promise<CopyResult>):Promise<{result:CopyResult;evidence:CopyGraphEvidence}> {
 const allocation=planLocalMatrixGraph(COPY_GRAPH_NODES,4,new TextEncoder().encode(JSON.stringify(action)).length)
 const scopeDigest=await copyDigest(action.scope),graphDigest=await copyDigest({recipe:COPY_GRAPH_RECIPE,nodes:COPY_GRAPH_NODES,policy:allocation.policy})
 const notes:CopyGraphNote[]=COPY_GRAPH_NODES.map(({id})=>({node:id,state:'waiting'}));let result:CopyResult|undefined
 const evidence=(status:CopyGraphEvidence['status']):CopyGraphEvidence=>({recipe:COPY_GRAPH_RECIPE,scopeDigest,graphDigest,learnedModel:false,notes:notes.map(n=>({...n})),status})
 for(let i=0;i<COPY_GRAPH_NODES.length;i++){
  const {id,deps}=COPY_GRAPH_NODES[i]
  const parents=deps.map(d=>notes.find(n=>n.node===d))
  if(parents.some(p=>p?.state!=='verified')){notes[i]={node:id,state:'waiting',reason:'prerequisite'};continue}
  let checked:unknown
  try {
   if(id==='scope') {const actual=await copyScope(action.site,action.scope.projectId,action.scope.baseVersion,owner);if(JSON.stringify(actual)!==JSON.stringify(action.scope))throw Error();checked=scopeDigest}
   if(id==='literal') {const proposed=literalCopyProposal(action.site,action.selection,action.prompt);if(!proposed||JSON.stringify(proposed)!==JSON.stringify(expected))throw Error();checked=await copyDigest(expected)}
   if(id==='neo-copy'){result=await dispatch(action);if(!result)throw Error();checked=await copyDigest(result)}
   if(id==='independent-check'){if(!result||!await verifyLocalCopy(action,expected,result))throw Error();checked=result.resultDigest}
   notes[i]={node:id,state:'verified',receipt:await copyDigest({recipe:COPY_GRAPH_RECIPE,graphDigest,scopeDigest,node:id,parents:parents.map(p=>p!.receipt),checked})}
  }catch {notes[i]={node:id,state:'blocked',reason:id==='scope'?'scope':id==='literal'?'literal':id==='neo-copy'?'worker':'verification'}}
 }
 if(notes.some(n=>n.state!=='verified')||!result)throw new CopyGraphBlocked(evidence('blocked'))
 return {result,evidence:evidence('verified-to-commit')}
}
