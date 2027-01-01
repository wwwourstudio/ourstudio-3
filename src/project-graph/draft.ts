import {parseMatrixGraphCommand,type MatrixGraphCommand,type MatrixDraftRecord} from '../matrixGraphCommands'
import {SITE_BLUEPRINT_CARDS,siteBlueprintSpecs} from './blueprint'
import type {ProjectGraphCommand} from './blueprint-types'
import {sameProjectGraphIdentity,validProjectGraphIdentity,type ProjectGraphIdentity} from './identity'

export type ProjectGraphDraft={schema:'ourstudio.project-graph-draft.v1';identity:ProjectGraphIdentity;revision:number;records:MatrixDraftRecord[]}
type Spec={name:string;purpose?:string;inputs?:string[];outputs?:string[];checks?:string[];requires?:string[];children?:Spec[]}
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
const text=(x:unknown,max=160):x is string=>typeof x==='string'&&x.trim().length>0&&x.length<=max&&!/[\x00-\x1f\x7f]/.test(x)
const strings=(x:unknown,max=160):x is string[]=>Array.isArray(x)&&x.length<=32&&x.every(s=>text(s,max))&&new Set(x).size===x.length
const pathLimit=32,edgeLimit=128,maxRecords=8000,maxBytes=6000000
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/
const prefix=(scope:ProjectGraphIdentity)=>'project-node:'+scope.scopeDigest+':'
export const projectGraphNodeId=(scope:ProjectGraphIdentity,id=crypto.randomUUID())=>prefix(scope)+id
const validId=(id:unknown,scope:ProjectGraphIdentity):id is string=>typeof id==='string'&&id.startsWith(prefix(scope))&&uuid.test(id.slice(prefix(scope).length))
export function emptyProjectGraph(identity:ProjectGraphIdentity):ProjectGraphDraft{
 if(!validProjectGraphIdentity(identity))throw Error('Invalid project graph identity.')
 return {schema:'ourstudio.project-graph-draft.v1',identity:{...identity},revision:0,records:[]}
}
export function validateProjectGraphDraft(raw:unknown,identity:ProjectGraphIdentity):raw is ProjectGraphDraft{
 if(!object(raw)||Object.keys(raw).sort().join(',')!=='identity,records,revision,schema'||raw.schema!=='ourstudio.project-graph-draft.v1'||!validProjectGraphIdentity(raw.identity)||!sameProjectGraphIdentity(raw.identity,identity)||!Number.isSafeInteger(raw.revision)||Number(raw.revision)<0||!Array.isArray(raw.records)||raw.records.length>maxRecords)return false
 try{if(new TextEncoder().encode(JSON.stringify(raw)).length>maxBytes)return false}catch{return false}
 const draft=raw as ProjectGraphDraft,root=identity.rootId,ids=new Set([root]),names=new Map<string,Set<string>>(),by=new Map<string,MatrixDraftRecord>(),children=new Map<string,string[]>()
 for(const r of draft.records){
  if(!object(r)||Object.keys(r).sort().join(',')!=='checks,id,inputs,label,outputs,parent,purpose,requires'||!validId(r.id,identity)||ids.has(r.id)||!text(r.parent,128)||!text(r.label)||r.label!==r.label.trim()||!(r.purpose===''||text(r.purpose,1000))||!strings(r.inputs)||!strings(r.outputs)||!strings(r.checks)||!strings(r.requires,128))return false
  ids.add(r.id);by.set(r.id,r);const siblings=names.get(r.parent)??new Set<string>(),label=r.label.toLowerCase();if(siblings.has(label))return false;siblings.add(label);names.set(r.parent,siblings)
  const list=children.get(r.parent)??[];list.push(r.id);children.set(r.parent,list)
 }
 if(draft.records.some(r=>!ids.has(r.parent)||r.requires.some(id=>!ids.has(id)||id===r.id)))return false
 const seen=new Set<string>()
 function containment(id:string,depth:number):boolean{if(depth>pathLimit||seen.has(id))return false;seen.add(id);return (children.get(id)??[]).every(child=>containment(child,depth+1))}
 if(!containment(root,0)||seen.size!==ids.size)return false
 const active=new Set<string>(),done=new Set<string>()
 function acyclic(id:string,depth:number):boolean{if(depth>edgeLimit||active.has(id))return false;if(done.has(id))return true;active.add(id);const ok=[...(children.get(id)??[]),...(by.get(id)?.requires??[])].every(child=>acyclic(child,depth+1));active.delete(id);done.add(id);return ok}
 return [...ids].every(id=>acyclic(id,0))
}
function resolver(draft:ProjectGraphDraft){
 const root=draft.identity.rootId,by=new Map(draft.records.map(r=>[r.id,r])),children=new Map<string,MatrixDraftRecord[]>()
 for(const r of draft.records){const a=children.get(r.parent)??[];a.push(r);children.set(r.parent,a)}
 const names=new Map<string,string[]>(),paths=new Map<string,string[]>(),full=new Map<string,string>([[root,'Project graph']])
 const compact=(s:string)=>s.trim().toLowerCase().replace(/\s*(?:\/|→|>)\s*/g,' / ')
 function index(map:Map<string,string[]>,key:string,id:string){const k=compact(key),a=map.get(k)??[];a.push(id);map.set(k,a)}
 index(names,'Project graph',root);index(paths,'Project graph',root)
 function walk(id:string){for(const r of children.get(id)??[]){const path=full.get(id)+' / '+r.label;full.set(r.id,path);index(names,r.label,r.id);index(paths,path,r.id);walk(r.id)}}walk(root)
 return {resolve(query:string){if(query===root||by.has(query))return query;const q=compact(query),ids=[...new Set([...(names.get(q)??[]),...(paths.get(q)??[])])];return ids.length===1?ids[0]:null},add(record:MatrixDraftRecord){by.set(record.id,record);const path=full.get(record.parent)+' / '+record.label;full.set(record.id,path);index(names,record.label,record.id);index(paths,path,record.id)}}
}
export function resolveProjectGraphNode(draft:ProjectGraphDraft,identity:ProjectGraphIdentity,query:string){return validateProjectGraphDraft(draft,identity)?resolver(draft).resolve(query):null}
/** Existing Matrix command grammar, but never reuse its protected seed or root resolver. */
function checkedCommand(raw:MatrixGraphCommand):MatrixGraphCommand{
 if(!raw||typeof raw!=='object')throw Error('Invalid project graph command.')
 let prompt:string
 if(raw.kind==='create')prompt='Create graph: '+JSON.stringify({parent:raw.parent,graph:raw.spec})
 else if(raw.kind==='create-many')prompt='Create graphs: '+JSON.stringify({graphs:raw.graphs.map(g=>({parent:g.parent,graph:g.spec}))})
 else if(raw.kind==='edit')prompt='Edit node: '+JSON.stringify({target:raw.target,patch:raw.patch})
 else throw Error('Invalid project graph command.')
 if(new TextEncoder().encode(prompt).length>192100)throw Error('Project graph command exceeds input budget.')
 const parsed=parseMatrixGraphCommand(prompt)
 if(!parsed||parsed.kind==='invalid'||parsed.kind!==raw.kind)throw Error('Project graph command rejected.')
 return parsed
}
export function applyProjectGraphCommand(draft:ProjectGraphDraft,identity:ProjectGraphIdentity,raw:ProjectGraphCommand,makeId=()=>projectGraphNodeId(identity)):{draft:ProjectGraphDraft;id:string;created:number;rootIds?:string[]}{
 if(!validateProjectGraphDraft(draft,identity))throw Error('Project graph identity or current draft invalid.')
 if(raw.kind==='initialize-baseline'){
  if(draft.revision!==0||draft.records.length)throw Error('Site baseline already exists or an existing graph must be preserved.')
  const cards=siteBlueprintSpecs(raw,identity.rootId)
  // Validate through the existing exact parser. A temporary envelope permits
  // one atomic tree command; only the nine canonical card siblings are retained.
  const proposal=applyProjectGraphCommand(draft,identity,{kind:'create',parent:identity.rootId,spec:{name:'Site blueprint batch envelope',children:cards}},makeId)
  const envelope=proposal.id,records=proposal.draft.records.filter(r=>r.id!==envelope).map(r=>r.parent===envelope?{...r,parent:identity.rootId}:r)
  // Feature references are resolved under the envelope first and retain the same IDs.
  const next:ProjectGraphDraft={...proposal.draft,records},rootIds=records.filter(r=>r.parent===identity.rootId).map(r=>r.id)
  if(rootIds.length!==9||!validateProjectGraphDraft(next,identity))throw Error('Site baseline rejected. No graph changed.')
  return {draft:next,id:rootIds[0],created:records.length,rootIds}
 }
 const permanent=SITE_BLUEPRINT_CARDS.every(label=>draft.records.some(r=>r.parent===identity.rootId&&r.label===label))
 const command=checkedCommand(raw),next:ProjectGraphDraft={...draft,identity:{...identity},revision:draft.revision+1,records:structuredClone(draft.records)}
 let id='',created=0;const roots:string[]=[],r=resolver(draft)
 if(command.kind==='create'||command.kind==='create-many'){
  const groups=command.kind==='create'?[{parent:command.parent,spec:command.spec}]:command.graphs
  const parents=groups.map(g=>r.resolve(g.parent))
  if(parents.some(p=>!p||permanent&&p===identity.rootId)||new Set(parents).size!==parents.length)throw Error('Choose exact distinct parents in this active project only.')
  function add(parent:string,s:Spec):string{
   const id=makeId(),requires=(s.requires??[]).map(q=>{const k=r.resolve(q);if(!k)throw Error('Dependency reference is outside this project or ambiguous.');return k})
   const record={id,parent,label:s.name,purpose:s.purpose??'',inputs:s.inputs??[],outputs:s.outputs??[],checks:s.checks??[],requires}
   next.records.push(record);r.add(record);created++;(s.children??[]).forEach(child=>add(id,child));return id
  }
  groups.forEach((g,i)=>roots.push(add(parents[i]!,g.spec)));id=roots[0]
 }else if(command.kind==='edit'){
  const target=r.resolve(command.target),record=next.records.find(n=>n.id===target)
  if(!record)throw Error('Only existing project nodes are editable; the site root cannot change.')
  if(permanent&&record.parent===identity.rootId&&command.patch.label!==undefined&&command.patch.label!==record.label)throw Error('Permanent site card labels cannot change.')
  Object.assign(record,command.patch);id=record.id
 }
 if(!validateProjectGraphDraft(next,identity))throw Error('Project graph rejected: scope, duplicate names, missing references, cycles or capacity. No graph changed.')
 return {draft:next,id,created,...(command.kind==='create-many'?{rootIds:roots}:{})}
}
