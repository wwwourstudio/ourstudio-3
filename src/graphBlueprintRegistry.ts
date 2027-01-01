import {GRAPH_BLUEPRINT_INDEX,type BlueprintDescriptor} from './graphs/graphBlueprintIndex'
import {canonicalJson,sha256} from './releaseProtocol'
import {parseMatrixGraphManifest,matrixScope,validateMatrixDraft,matrixDraftRows,resolveMatrixNode,type MatrixDraft,type MatrixGraphCommand} from './matrixGraphDraft'
export type BlueprintRequest={kind:'blueprint-list';filter?:string;page?:number}|{kind:'blueprint-show';query:string}
export const parseBlueprintRequest=(text:string):BlueprintRequest|null=>{
 const t=text.trim().replace(/^(?:hey )?dojo[,!: ]+/i,'')
 const list=/^show graph blueprints(?:\s+(.+))?$/i.exec(t)
 if(list){let filter=list[1]?.trim(),page:number|undefined
  if(filter){const pagination=/\s+page\s+([0-9]+)$/i.exec(filter);if(pagination){page=Number(pagination[1]);filter=filter.slice(0,pagination.index).trim()}if(!filter||filter.length>160||page!==undefined&&(!Number.isSafeInteger(page)||page<1||page>1000))return {kind:'blueprint-list'}}
  return {kind:'blueprint-list',...(filter?{filter}:{}),...(page?{page}:{})}
 }
 const m=/^show graph blueprint\s+(.+)$/i.exec(t);return m&&m[1].trim().length<=160?{kind:'blueprint-show',query:m[1].trim()}:null
}
const fold=(s:string)=>s.normalize('NFKC').trim().toLowerCase()
/** Only descriptors for the caller's authorized scope. No site access is inferred.
 * Generic canonical source is not private owner data; browser chunks are not ACLs. */
export function graphBlueprintDescriptors(scope:'protected'|'site-scoped'):BlueprintDescriptor[]{
 return GRAPH_BLUEPRINT_INDEX.filter(e=>e.scope===scope).map(({load:_,...d})=>({...d}))
}
type Create=Extract<MatrixGraphCommand,{kind:'create'}>
export type BlueprintCommand=Extract<MatrixGraphCommand,{kind:'create'|'create-many'}>
function stats(node:Create['spec'],d=1):{records:number;depth:number}{
 const children=(node.children??[]).map(c=>stats(c,d+1));return {records:1+children.reduce((n,c)=>n+c.records,0),depth:Math.max(d,...children.map(c=>c.depth))}
}
export async function loadGraphBlueprint(query:string,draft:MatrixDraft,scope:'protected'|'site-scoped',current:()=>boolean):Promise<{descriptor:BlueprintDescriptor;command:BlueprintCommand;parents:string[]}>{
 if(!current()||!validateMatrixDraft(draft))throw Error('Current graph authority unavailable.')
 const hits=GRAPH_BLUEPRINT_INDEX.filter(e=>e.scope===scope&&(fold(e.id)===fold(query)||fold(e.name)===fold(query)))
 if(hits.length!==1)throw Error('Choose one exact authorized blueprint name or ID from Show graph blueprints.')
 const {load,...descriptor}=hits[0]
 if(!load)throw Error('This blueprint is listed as a reusable descriptor but its authorized instantiation adapter is not available.')
 const data=await load()
 if(!current()||await sha256(canonicalJson(data))!==descriptor.digest)throw Error('Blueprint integrity or scope changed. No graph changed.')
 const bytes=new TextEncoder().encode(JSON.stringify(data)),parsed=parseMatrixGraphManifest(bytes.buffer)
 const rootCount=descriptor.rootCount??1,groups=parsed.graphs
 if(groups.length!==rootCount||groups[0]?.parent!==descriptor.parent)throw Error('Blueprint root metadata failed validation.')
 const parents=groups.map(g=>resolveMatrixNode(draft,g.parent))
 if(parents.some(id=>!id||matrixScope(id,draft)!==scope)||new Set(parents).size!==parents.length)throw Error('One or more exact blueprint parents are unavailable in this authorized draft. Follow catalog order and validate dependencies first.')
 const measured=groups.map(g=>stats(g.spec))
 if(measured.reduce((n,g)=>n+g.records,0)!==descriptor.records||Math.max(...measured.map(g=>g.depth))!==descriptor.depth)throw Error('Blueprint record or depth metadata failed validation.')
 if(rootCount===1?groups[0].spec.name!==descriptor.name:await sha256(canonicalJson(groups.map(g=>[g.parent,g.spec.name])))!==descriptor.rootsDigest)throw Error('Blueprint root identities failed validation.')
 if(!current())throw Error('Graph scope changed.')
 const command:BlueprintCommand=rootCount===1?{kind:'create',parent:parents[0]!,spec:groups[0].spec}:{kind:'create-many',graphs:groups.map((g,i)=>({parent:parents[i]!,spec:g.spec}))}
 return {descriptor:{...descriptor},command,parents:parents as string[]}
}
export function blueprintParentPath(draft:MatrixDraft,id:string){
 const rows=matrixDraftRows(draft),by=new Map(rows.map(r=>[r[0],r])),parent=new Map(rows.flatMap(r=>r[3].map(c=>[c,r[0]] as const))),labels:string[]=[]
 for(let cursor:string|undefined=id;cursor;cursor=parent.get(cursor)){const row=by.get(cursor);if(!row)break;labels.unshift(row[1])}
 return labels.join(' / ')
}
