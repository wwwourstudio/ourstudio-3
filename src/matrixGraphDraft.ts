import {canonicalMatrixContract} from './graphs/autonomous-planner-v1'
import {MATRIX_SEED,type MatrixSeedRow} from './matrixGraphSeed'
export type MatrixDraftRecord={id:string;parent:string;label:string;purpose:string;inputs:string[];outputs:string[];checks:string[];requires:string[]}
export type MatrixDraftOverride={id:string;label:string;purpose:string;inputs:string[];outputs:string[];checks:string[]}
export type MatrixDraft={schema:'ourstudio.matrix-draft.v1';revision:number;records:MatrixDraftRecord[];overrides:MatrixDraftOverride[]}
export const EMPTY_MATRIX_DRAFT:MatrixDraft={schema:'ourstudio.matrix-draft.v1',revision:0,records:[],overrides:[]}
type Spec={name:string;purpose?:string;inputs?:string[];outputs?:string[];checks?:string[];requires?:string[];children?:Spec[]}
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
const text=(x:unknown,max=160):x is string=>typeof x==='string'&&x.trim().length>0&&x.length<=max&&!/[\x00-\x1f\x7f]/.test(x)
const strings=(x:unknown,max=160):x is string[]=>Array.isArray(x)&&x.length<=32&&x.every(s=>text(s,max))&&new Set(x).size===x.length
const draftId=(x:unknown):x is string=>typeof x==='string'&&/^matrix-draft-[a-f0-9-]{36}$/.test(x)
const seed=new Map(MATRIX_SEED.map(r=>[r[0],r]))
const parentSeed=new Map(MATRIX_SEED.flatMap(r=>r[3].map(id=>[id,r[0]] as const)))
type MatrixScope='protected'|'site-scoped'|null
/** Operation-local scope index; root classification and cycle handling match the original walk. */
function makeMatrixScope(draft:MatrixDraft){
 const by=new Map(draft.records.map(r=>[r.id,r.parent])),resolved=new Map<string,MatrixScope>()
 return (id:string):MatrixScope=>{
  const visited=new Set<string>();let scope:MatrixScope=null
  for(let n:string|undefined=id;n&&!visited.has(n);n=by.get(n)??parentSeed.get(n)){
   if(n==='design-1'){scope='protected';break}if(n==='design-v2-10266'){scope='site-scoped';break}
   if(resolved.has(n)){scope=resolved.get(n)!;break}
   visited.add(n)
  }
  for(const n of visited)resolved.set(n,scope)
  return scope
 }
}
export function matrixScope(id:string,draft:MatrixDraft):MatrixScope{return makeMatrixScope(draft)(id)}
export function matrixDraftRows(draft:MatrixDraft):MatrixSeedRow[]{
 const scope=makeMatrixScope(draft),overrides=new Map(draft.overrides.map(r=>[r.id,r]));const by=new Map<string,string[]>();for(const r of draft.records){const children=by.get(r.parent)??[];children.push(r.id);by.set(r.parent,children)}
 return [...MATRIX_SEED.map(r=>[r[0],overrides.get(r[0])?.label??r[1],r[2],[...r[3],...(by.get(r[0])??[])],r[4],r[5]] as MatrixSeedRow),...draft.records.map(r=>[r.id,r.label,scope(r.id)??'unresolved',by.get(r.id)??[],null,r.requires] as MatrixSeedRow)]
}
export function validateMatrixDraft(raw:unknown):raw is MatrixDraft{
 if(!object(raw)||Object.keys(raw).sort().join(',')!=='overrides,records,revision,schema'||raw.schema!=='ourstudio.matrix-draft.v1'||!Number.isInteger(raw.revision)||Number(raw.revision)<0||!Array.isArray(raw.records)||!Array.isArray(raw.overrides)||raw.overrides.length>1000||raw.records.length>8000||JSON.stringify(raw).length>6000000)return false
 const draft=raw as unknown as MatrixDraft;const overrides=new Map<string,MatrixDraftOverride>();for(const r of draft.overrides){if(!object(r)||Object.keys(r).sort().join(',')!=='checks,id,inputs,label,outputs,purpose'||!seed.has(r.id)||['site-root','design-1','design-9','design-179','design-12','design-23'].includes(r.id)||overrides.has(r.id)||!text(r.label)||r.label!==r.label.trim()||!(r.purpose===''||text(r.purpose,1000))||!strings(r.inputs)||!strings(r.outputs)||!strings(r.checks))return false;overrides.set(r.id,r)}const ids=new Set<string>(seed.keys()),labels=new Map<string,Set<string>>()
 for(const row of MATRIX_SEED){const names=row[3].map(id=>(overrides.get(id)?.label??seed.get(id)?.[1]??'').toLocaleLowerCase());if(new Set(names).size!==names.length)return false;labels.set(row[0],new Set(names))}
 for(const r of draft.records){if(!object(r)||Object.keys(r).sort().join(',')!=='checks,id,inputs,label,outputs,parent,purpose,requires'||!draftId(r.id)||ids.has(r.id)||!text(r.parent,128)||!text(r.label)||r.label!==r.label.trim()||!(r.purpose===''||text(r.purpose,1000))||!strings(r.inputs)||!strings(r.outputs)||!strings(r.checks)||!strings(r.requires,128))return false;ids.add(r.id);const set=labels.get(r.parent)??new Set<string>();if(set.has(r.label.toLocaleLowerCase()))return false;set.add(r.label.toLocaleLowerCase());labels.set(r.parent,set)}
 const scope=makeMatrixScope(draft)
 for(const r of draft.records){const owner=scope(r.id);if(!ids.has(r.parent)||!owner||seed.get(r.parent)?.[4]||r.requires.some(id=>!ids.has(id)||id===r.id||scope(id)!==owner))return false}
 const rows=matrixDraftRows(draft),by=new Map(rows.map(r=>[r[0],r]));const seen=new Set<string>();function containment(id:string,depth:number):boolean{if(depth>32||seen.has(id)||!by.has(id))return false;seen.add(id);return by.get(id)![3].every(c=>containment(c,depth+1))}if(!containment('site-root',0)||seen.size!==rows.length)return false
 const active=new Set<string>(),done=new Set<string>();function cycles(id:string,depth:number):boolean{if(depth>128||active.has(id)||!by.has(id))return false;if(done.has(id))return true;active.add(id);const row=by.get(id)!;const ok=[...row[3],...row[5],...(row[4]?[row[4]]:[])].every(c=>cycles(c,depth+1));active.delete(id);done.add(id);return ok}
 return rows.every(r=>cycles(r[0],0))
}
const compactMatrixQuery=(s:string)=>s.toLowerCase().trim().replace(/\s*(?:\/|→|>)\s*/g,' / ')
/** Only validated drafts use this incremental resolver; exact IDs take precedence. */
function makeMatrixResolver(draft:MatrixDraft){
 const rows=matrixDraftRows(draft),keys=new Map(rows.map(r=>[r[0],r])),paths=new Map<string,string>(),matches=new Map<string,Set<string>>()
 function record(id:string,label:string,path:string){
  paths.set(id,path)
  for(const key of [compactMatrixQuery(label),compactMatrixQuery(path)]){
   const ids=matches.get(key)??new Set<string>();ids.add(id);matches.set(key,ids)
  }
 }
 function walk(id:string,path:string){const r=keys.get(id)!;const name=path?path+' / '+r[1]:r[1];record(id,r[1],name);r[3].forEach(c=>walk(c,name))}
 walk('site-root','')
 return {
  resolve(query:string):string|null{if(paths.has(query))return query;const ids=matches.get(compactMatrixQuery(query));return ids?.size===1?ids.values().next().value!:null},
  add(id:string,parent:string,label:string){if(paths.has(id)||!paths.has(parent))throw Error('Graph rejected: invalid scope, duplicate name, missing reference, cycle, invalid fields or capacity. No graph changed.');record(id,label,paths.get(parent)!+' / '+label)}
 }
}
export function resolveMatrixNode(draft:MatrixDraft,query:string):string|null{
 // Preserve the standalone resolver's exact-ID precedence even on unresolved drafts.
 if(seed.has(query)||draft.records.some(r=>r.id===query))return query
 return makeMatrixResolver(draft).resolve(query)
}
function isSpec(raw:unknown,depth=0,budget={count:0}):raw is Spec{
 if(depth>12||++budget.count>200||!object(raw)||!Object.keys(raw).every(k=>['name','purpose','inputs','outputs','checks','requires','children'].includes(k))||!text(raw.name)||raw.name!==raw.name.trim()||raw.purpose!==undefined&&!text(raw.purpose,1000))return false
 for(const k of ['inputs','outputs','checks','requires'])if(raw[k]!==undefined&&!strings(raw[k],k==='requires'?128:160))return false
 return raw.children===undefined||Array.isArray(raw.children)&&raw.children.every(c=>isSpec(c,depth+1,budget))
}
type MatrixCreateGroup={parent:string;spec:Spec}
const validCreateGroups=(groups:unknown,bulk=false):groups is MatrixCreateGroup[]=>{const budget={count:0};return Array.isArray(groups)&&groups.length>=1&&groups.length<=50&&groups.every(g=>object(g)&&Object.keys(g).sort().join(',')==='parent,spec'&&text(g.parent,400)&&isSpec(g.spec,0,budget))&&new Set(groups.map(g=>g.parent)).size===groups.length&&(!bulk||new TextEncoder().encode(JSON.stringify(groups)).length<=192000)}
export type MatrixGraphCommand={kind:'create';parent:string;spec:Spec}|{kind:'create-many';graphs:MatrixCreateGroup[]}|{kind:'edit';target:string;patch:Partial<Omit<MatrixDraftRecord,'id'|'parent'|'requires'>>}|{kind:'invalid';reason:string}
export function parseMatrixGraphCommand(prompt:string):MatrixGraphCommand|null{
 const q=prompt.trim().replace(/^(?:hey )?dojo[,!: ]+/i,'')
 const many=q.match(/^create (?:matrix |dependency )?graphs\s*:\s*([\s\S]+)$/i)
 if(many){try{if(new TextEncoder().encode(many[1]).length>192000)throw Error();const v=JSON.parse(many[1]);if(!object(v)||Object.keys(v).join()!=='graphs'||!Array.isArray(v.graphs)||!v.graphs.every(g=>object(g)&&Object.keys(g).sort().join(',')==='graph,parent'))throw Error();const graphs=v.graphs.map(g=>({parent:g.parent,spec:g.graph}));if(!validCreateGroups(graphs,true))throw Error();return {kind:'create-many',graphs}}catch{return {kind:'invalid',reason:'Provide Create graphs: {"graphs":[{"parent":"exact existing branch ID","graph":{"name":"Name","children":[]}}]}. Up to 50 distinct existing parents and 200 total records; no partial changes.'}}}
 const create=q.match(/^create (?:matrix |dependency )?graph\s*:\s*([\s\S]+)$/i)
 if(create){try{const v=JSON.parse(create[1]);if(!object(v)||!text(v.parent,400)||!isSpec(v.graph))throw Error();return {kind:'create',parent:v.parent,spec:v.graph}}catch{return {kind:'invalid',reason:'Provide Create graph: {"parent":"unique branch ID or full path","graph":{"name":"Name","children":[{"name":"Function","purpose":"...","inputs":["..."],"outputs":["..."],"checks":["..."]}]}}.'}}}
 const add=q.match(/^add (?:a |new )?(?:branch|leaf|function)\s+["“]?(.+?)["”]?\s+under\s+(.+?)\.?$/i)
 if(add&&text(add[1])&&text(add[2],400))return {kind:'create',parent:add[2],spec:{name:add[1]}}
 const edit=q.match(/^edit (?:matrix |dependency )?(?:node|leaf|branch)\s*:\s*([\s\S]+)$/i)
 if(edit){try{const v=JSON.parse(edit[1]);if(!object(v)||!text(v.target,400)||!object(v.patch)||!Object.keys(v.patch).length||!Object.keys(v.patch).every(k=>['label','purpose','inputs','outputs','checks'].includes(k)))throw Error();return {kind:'edit',target:v.target,patch:v.patch}}catch{return {kind:'invalid',reason:'Provide Edit node: {"target":"draft node ID","patch":{"label":"Name","purpose":"...","inputs":[],"outputs":[],"checks":[]}}.'}}}
 return null
}
/** Graph manifests are inert local data until the owner explicitly requests import. */
export const MATRIX_GRAPH_MANIFEST_LIMIT=192000
export const MATRIX_GRAPH_MANIFEST_ACCEPT='application/json,.json'
export const isMatrixGraphManifestFile=(file:Pick<File,'name'>)=>/\.json$/i.test(file.name)
export function validMatrixGraphManifestFile(file:Pick<File,'name'|'type'|'size'>){
 if(!isMatrixGraphManifestFile(file)||!['','application/json','text/json','text/plain','application/octet-stream'].includes(file.type))return 'Choose a local .json graph manifest.'
 if(!Number.isSafeInteger(file.size)||file.size<=0||file.size>MATRIX_GRAPH_MANIFEST_LIMIT)return 'Choose a nonempty graph manifest up to 192,000 bytes.'
 return null
}
export const wantsMatrixGraphManifestImport=(text:string)=>/^(?:import dependency graph manifest|import graph manifest)$/i.test(text.trim().replace(/^\[Dot\]\s+/i,''))
export function parseMatrixGraphManifest(bytes:ArrayBuffer):Extract<MatrixGraphCommand,{kind:'create-many'}>{
 if(bytes.byteLength<1||bytes.byteLength>MATRIX_GRAPH_MANIFEST_LIMIT)throw Error('Choose a nonempty graph manifest up to 192,000 bytes.')
 let body:unknown
 try{body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{throw Error('The graph manifest must be valid UTF-8 JSON.')}
 const command=parseMatrixGraphCommand('Create graphs: '+JSON.stringify(Array.isArray(body)?{graphs:body}:body))
 if(command?.kind!=='create-many')throw Error(command?.kind==='invalid'?command.reason:'Choose a valid bulk graph manifest.')
 return command
}

export function applyMatrixCommand(draft:MatrixDraft,command:MatrixGraphCommand,makeId=()=>('matrix-draft-'+crypto.randomUUID())):{draft:MatrixDraft;id:string;created:number;rootIds?:string[]}{
 if(!validateMatrixDraft(draft))throw Error('Current Matrix draft is invalid.')
 if(command.kind==='invalid')throw Error(command.reason)
 const next:MatrixDraft={schema:draft.schema,revision:draft.revision+1,records:structuredClone(draft.records),overrides:structuredClone(draft.overrides)};let id='',created=0;const rootIds:string[]=[]
 if(command.kind==='create'||command.kind==='create-many'){const groups=command.kind==='create'?[{parent:command.parent,spec:command.spec}]:command.graphs;if(!validCreateGroups(groups,command.kind==='create-many'))throw Error('Invalid or oversized nested graph specification.')
  const resolver=makeMatrixResolver(draft),scope=makeMatrixScope(draft)
  const parents=groups.map(g=>resolver.resolve(g.parent));if(parents.some(p=>!p||!scope(p))||new Set(parents).size!==parents.length)throw Error('Choose distinct exact existing parents inside Super Admin or the OurStudio Admin project.')
  function add(parent:string,s:Spec):string{const id=makeId();const requires=(s.requires??[]).map(q=>resolver.resolve(q)??q);next.records.push({id,parent,label:s.name,purpose:s.purpose??'',inputs:s.inputs??[],outputs:s.outputs??[],checks:s.checks??[],requires});resolver.add(id,parent,s.name);created++;(s.children??[]).forEach(c=>add(id,c));return id}
  groups.forEach((g,i)=>rootIds.push(add(parents[i]!,g.spec)));id=rootIds[0]
 }else{const target=resolveMatrixNode(draft,command.target);if(!target||!matrixScope(target,draft)||['site-root','design-1','design-9','design-179','design-12','design-23'].includes(target))throw Error('Choose an editable scoped component; protected root identities cannot change.');let r:MatrixDraftRecord|MatrixDraftOverride|undefined=next.records.find(c=>c.id===target)??next.overrides.find(c=>c.id===target);if(!r){const row=seed.get(target);if(!row)throw Error('Exact node is unavailable.');r={id:target,label:row[1],...(canonicalMatrixContract(target)??{purpose:'',inputs:[],outputs:[],checks:[]})};next.overrides.push(r)}Object.assign(r,command.patch);id=r.id}
 if(!validateMatrixDraft(next))throw Error('Graph rejected: invalid scope, duplicate name, missing reference, cycle, invalid fields or capacity. No graph changed.')
 return {draft:next,id,created,...(command.kind==='create-many'?{rootIds}:{})}
}


export function inspectMatrixDraftGraph(draft:MatrixDraft,target:string){if(!validateMatrixDraft(draft))throw Error('Matrix graph record validation failed.');const id=resolveMatrixNode(draft,target);if(!id)throw Error('Choose an exact graph ID or full unique path.');const by=new Map(matrixDraftRows(draft).map(r=>[r[0],r])),seen=new Set<string>();let branches=0,leaves=0;const missing:string[]=[];function walk(key:string){if(seen.has(key))return;seen.add(key);const row=by.get(key)!;if(row[3].length)branches++;else{leaves++;if(missing.length<12)missing.push(row[1])}for(const child of row[3])walk(child);for(const required of row[5])walk(required);if(row[4])walk(row[4])}walk(id);return {id,label:by.get(id)![1],branches,leaves,missing,revision:draft.revision}}
