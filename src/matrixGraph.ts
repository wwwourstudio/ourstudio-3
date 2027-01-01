import type {DepNode} from './dependencyMap'
import {canonicalMatrixContract} from './graphs/canonicalContracts'
import {EMPTY_MATRIX_DRAFT,matrixDraftRows,validateMatrixDraft,type MatrixDraft} from './matrixGraphDraft'

/** Planned records describe the work; they are not executable or verified merely because they exist. */
export function isMatrixPlan(node:DepNode){return /^design-|^matrix-v[45]-|^matrix-draft-|^axiom-(?:image(?:20)?|audio)-v1-|^matrix-video-v[12]-|^matrix-native-compute-v1-|^project-(?:root|node):/.test(node.id)}
export function matrixPlanLabel(node:DepNode):string {
 if(node.errorCount)return node.errorCount+' '+(node.errorCount===1?'error':'errors')
 if(node.warningCount)return node.warningCount+' '+(node.warningCount===1?'warning':'warnings')
 return isMatrixPlan(node)||node.id==='site-root'&&node.label==='Matrix'?'Planned':node.status==='ok'?'Static checks clear':'Not verified'
}
type Attachments={rendered:DepNode[];modules:DepNode|null;agents:DepNode[];tasks:DepNode|null;conversation:DepNode|null;candidates:DepNode[]}

/** Super Admin only. This composes live, owner-authorized records with versioned architecture nodes.
 * No tenant graph, credentials or private source is read by the seed. */
export function buildMatrixGraph(a:Attachments,draft:MatrixDraft=EMPTY_MATRIX_DRAFT):DepNode{
 if(!validateMatrixDraft(draft))throw Error('Matrix draft did not pass validation');const rows=matrixDraftRows(draft),records=new Map(rows.map(r=>[r[0],r]));const contracts=new Map([...draft.records,...draft.overrides].map(r=>[r.id,{purpose:r.purpose,inputs:r.inputs,outputs:r.outputs,checks:r.checks}]))
 const attachments=new Map<string,DepNode[]>()
 const attach=(id:string,nodes:(DepNode|null)[])=>attachments.set(id,nodes.filter((n):n is DepNode=>n!==null))
 attach('design-278',[a.modules])
 attach('design-12',a.agents.filter(n=>n.id==='dojo-execution-map'))
 attach('design-23',a.agents.filter(n=>n.id==='neo-execution-map'))
 attach('design-335',[a.tasks,...a.candidates])
 attach('design-71',[a.conversation])
 attach('design-v2-10097',a.rendered)
 const seen=new Set<string>(),observed=new Set<string>();let conflicts=0
 function actual(node:DepNode):DepNode{
  if(observed.has(node.id)||records.has(node.id)){const id='matrix-observed-conflict:'+ ++conflicts;return {id,label:'Duplicate dependency: '+node.label,sublabel:'Observed duplicate identifier '+node.id,kind:'leaf',status:'error',ownStatus:'error',issues:[{id:id+':duplicate',severity:'error',code:'MATRIX_OBSERVED_DUPLICATE',message:'Observed duplicate identifier '+node.id,fixLabel:'Review identity'}],issueCount:1,errorCount:1,warningCount:0,children:[]}};observed.add(node.id)
  const children=node.children.map(actual),errorCount=node.issues.filter(i=>i.severity==='error').length+children.reduce((n,c)=>n+c.errorCount,0),warningCount=node.issues.filter(i=>i.severity==='warning').length+children.reduce((n,c)=>n+c.warningCount,0)
  return {...node,children,errorCount,warningCount,issueCount:errorCount+warningCount,status:errorCount?'error':warningCount?'warning':node.status}
 }
 function project(id:string):DepNode{
  const row=records.get(id)
  if(!row||seen.has(id))throw Error('Invalid Matrix seed record '+id)
  seen.add(id)
  const [key,label,scope,childIds,reference,requires]=row
  const children=[...childIds.map(project),...(attachments.get(id)??[]).map(actual)]
  // Real issue counts roll up from every actual attachment; planned records do not invent compiler errors.
  const errorCount=children.reduce((n,c)=>n+c.errorCount,0),warningCount=children.reduce((n,c)=>n+c.warningCount,0)
  const requirementIds=[...requires,...(reference?[reference]:[])]
  const contract=contracts.get(key)??canonicalMatrixContract(key)
  return {id:key,label,sublabel:key==='site-root'?'Shared capabilities and isolated project graphs. Planned records are not qualified runtime implementations.':reference?'Versioned '+scope+' · '+(records.get(reference)?.[1]??'Unresolved'):'Planned '+(childIds.length?'component branch':'function')+' · '+scope,kind:key==='site-root'?'site':children.length?'group':'leaf',status:errorCount?'error':warningCount?'warning':'ok',ownStatus:'ok',issues:[],issueCount:errorCount+warningCount,errorCount,warningCount,children,requirementIds,...(contract?{matrixContract:contract}:{})}
 }
 const root=project('site-root')
 if(seen.size!==rows.length)throw Error('Orphan Matrix seed records')
 return root
}
