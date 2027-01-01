/** Scope-neutral data and command grammar; no graph seed or protected runtime. */
export type MatrixDraftRecord={id:string;parent:string;label:string;purpose:string;inputs:string[];outputs:string[];checks:string[];requires:string[]}
export type MatrixDraftOverride={id:string;label:string;purpose:string;inputs:string[];outputs:string[];checks:string[]}
export type MatrixDraft={schema:'ourstudio.matrix-draft.v1';revision:number;records:MatrixDraftRecord[];overrides:MatrixDraftOverride[]}
export const EMPTY_MATRIX_DRAFT:MatrixDraft={schema:'ourstudio.matrix-draft.v1',revision:0,records:[],overrides:[]}
export type Spec={name:string;purpose?:string;inputs?:string[];outputs?:string[];checks?:string[];requires?:string[];children?:Spec[]}
export const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
export const text=(x:unknown,max=160):x is string=>typeof x==='string'&&x.trim().length>0&&x.length<=max&&!/[\x00-\x1f\x7f]/.test(x)
export const strings=(x:unknown,max=160):x is string[]=>Array.isArray(x)&&x.length<=32&&x.every(s=>text(s,max))&&new Set(x).size===x.length

function isSpec(raw:unknown,depth=0,budget={count:0}):raw is Spec{
 if(depth>12||++budget.count>200||!object(raw)||!Object.keys(raw).every(k=>['name','purpose','inputs','outputs','checks','requires','children'].includes(k))||!text(raw.name)||raw.name!==raw.name.trim()||raw.purpose!==undefined&&!text(raw.purpose,1000))return false
 for(const k of ['inputs','outputs','checks','requires'])if(raw[k]!==undefined&&!strings(raw[k],k==='requires'?128:160))return false
 return raw.children===undefined||Array.isArray(raw.children)&&raw.children.every(c=>isSpec(c,depth+1,budget))
}
type MatrixCreateGroup={parent:string;spec:Spec}
export const validCreateGroups=(groups:unknown,bulk=false):groups is MatrixCreateGroup[]=>{const budget={count:0};return Array.isArray(groups)&&groups.length>=1&&groups.length<=50&&groups.every(g=>object(g)&&Object.keys(g).sort().join(',')==='parent,spec'&&text(g.parent,400)&&isSpec(g.spec,0,budget))&&new Set(groups.map(g=>g.parent)).size===groups.length&&(!bulk||new TextEncoder().encode(JSON.stringify(groups)).length<=192000)}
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
