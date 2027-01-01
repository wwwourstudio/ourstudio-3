import {gitHash,MAX_SYSTEM_SOURCE_FILES} from './protectedSystemProject.ts'
import type {DepNode} from './dependencyMap'
/** Immutable authored source modules are project leaves, not separately wired
 * endpoints. Module references describe dependencies, never grant execution. */
export type SourceFunctionLeaf={id:string;name:string;kind:string;start:number;end:number;sha256:string;parent:string|null;dependencies:string[]}
export type SourceCodeRegion={start:number;end:number;kind:string;sha256:string}
export type SourceModuleLeaf={path:string;blob:string;imports:string[];externalImports?:string[];unresolved:string[];functions:SourceFunctionLeaf[];sourceLength?:number;regions?:SourceCodeRegion[];syntax:'parsed'|'non-typescript'|'unavailable'}
// Atomic, contiguous source regions grow as code is modularized; retain a
// bounded full-inventory envelope while preserving every exact byte/range check.
// The next transport revision can page this inventory rather than truncate it.
export const MAX_SOURCE_GRAPH_REGIONS=200_000
/** Shared bounded public module inventory; read capacity is not write authority. */
export const MAX_SOURCE_GRAPH_FILES=MAX_SYSTEM_SOURCE_FILES
export type SourceModuleGraph={schema:'ourstudio.source-module-graph.v1';revision:string;tree:string;files:SourceModuleLeaf[];edgeCount:number;functionCount:number;regionCount?:number;complete:boolean;manifestFileCount?:number;inventory?:{path:string;blob:string;classification:'metadata-only'}[]}
/** Public tracked source inventory only. This read policy does not expand
 * the independent allowedSystemSource write scope or grant any credentials. */
export const sourceModulePath=(x:unknown):x is string=>typeof x==='string'&&x.length<=240&&/^(?:(?:src|tools|scripts|functions|voice|kits|public)\/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:tsx?|jsx?|mjs|css|rs|swift|py|html|toml)|(?:server(?:\.render-staging)?|vite\.config)\.ts|(?:website-[A-Za-z0-9_-]+|site-pair-registry|eslint\.config)\.mjs|index\.html|(?:functions\/)?package(?:-lock)?\.json|tsconfig\.json)$/.test(x)&&!x.split('/').some(k=>/^\.?env|^(?:private|secrets?|credentials?|private[-_]keys?)(?:\.|$)/i.test(k))
export const externalSourceSpecifier=(x:unknown):x is string=>typeof x==='string'&&x.length<=160&&/^(?:node:[A-Za-z0-9_/-]+|(?:@[A-Za-z0-9_.-]+\/)?[A-Za-z0-9_-][A-Za-z0-9_./-]*)$/.test(x)&&!x.split('/').some(k=>k==='.'||k==='..')

export function validSourceModuleGraph(g:unknown):g is SourceModuleGraph{
 if(!g||typeof g!=='object'||Array.isArray(g))return false
 const v=g as SourceModuleGraph
 if(v.schema!=='ourstudio.source-module-graph.v1'||!gitHash(v.revision)||!gitHash(v.tree)||!Array.isArray(v.files)||!v.files.length||v.files.length>MAX_SOURCE_GRAPH_FILES||typeof v.complete!=='boolean'||!Number.isSafeInteger(v.edgeCount)||v.edgeCount<0||v.edgeCount>25000||!Number.isSafeInteger(v.functionCount)||v.functionCount<0||v.functionCount>30000)return false
 if(v.files.some(f=>!f||typeof f!=='object'||!Array.isArray(f.functions)||f.functions.some(n=>!n||typeof n!=='object')||f.externalImports!==undefined&&(!Array.isArray(f.externalImports)||f.externalImports.length>400||!f.externalImports.every(externalSourceSpecifier))))return false
 // A region inventory is an exact, contiguous partition of the decoded source.
 // Older receipts remain readable but do not qualify complete region coverage.
 if(v.regionCount!==undefined){
  if(!Number.isSafeInteger(v.regionCount)||v.regionCount<0||v.regionCount>MAX_SOURCE_GRAPH_REGIONS)return false
  let total=0
  for(const f of v.files){
   if(!Number.isSafeInteger(f.sourceLength)||f.sourceLength!<0||f.sourceLength!>16_000_000||!Array.isArray(f.regions)||f.regions.length>20000)return false
   let offset=0
   for(const r of f.regions){if(!r||r.start!==offset||!Number.isSafeInteger(r.end)||r.end<=offset||r.end>f.sourceLength!||typeof r.kind!=='string'||!r.kind.length||r.kind.length>64||!(/^[a-f0-9]{64}$/).test(r.sha256))return false;offset=r.end}
   if(offset!==f.sourceLength)return false
   total+=f.regions.length
  }
  if(total!==v.regionCount)return false
 }
 if(v.inventory!==undefined||v.manifestFileCount!==undefined){if(!Array.isArray(v.inventory)||!Number.isSafeInteger(v.manifestFileCount)||v.manifestFileCount!<1||v.manifestFileCount!>3000||v.files.length+v.inventory.length!==v.manifestFileCount)return false;const seen=new Set(v.files.map(f=>f.path));for(const f of v.inventory){if(!f||typeof f.path!=='string'||f.path.length>512||!f.path.length||f.path.startsWith('/')||f.path.split('/').some(p=>!p||p==='.'||p==='..')||Array.from(f.path).some(c=>c.charCodeAt(0)<32)||!gitHash(f.blob)||f.classification!=='metadata-only'||sourceModulePath(f.path)||seen.has(f.path))return false;seen.add(f.path)}}
 const paths=new Set(v.files.map(f=>f.path));if(paths.size!==v.files.length)return false
 const fnIds=new Set(v.files.flatMap(f=>(Array.isArray(f.functions)?f.functions:[]).map(n=>n.id)));if(fnIds.size!==v.functionCount)return false
 return v.files.every(f=>sourceModulePath(f.path)&&gitHash(f.blob)&&['parsed','non-typescript','unavailable'].includes(f.syntax)&&Array.isArray(f.imports)&&f.imports.length<=400&&new Set(f.imports).size===f.imports.length&&f.imports.every(p=>sourceModulePath(p)&&paths.has(p))&&Array.isArray(f.functions)&&f.functions.length<=3000&&f.functions.every(n=>typeof n.name==='string'&&n.name.length>0&&n.name.length<=120&&typeof n.kind==='string'&&n.kind.length<=40&&Number.isSafeInteger(n.start)&&Number.isSafeInteger(n.end)&&n.start>=0&&n.end>n.start&&n.end<=16_000_000&&n.id==='source-function:'+f.path+':'+n.start&&/^[a-f0-9]{64}$/.test(n.sha256)&&(n.parent===null||fnIds.has(n.parent)&&n.parent.startsWith('source-function:'+f.path+':'))&&Array.isArray(n.dependencies)&&n.dependencies.length<=400&&n.dependencies.every(id=>fnIds.has(id)))&&Array.isArray(f.unresolved)&&f.unresolved.length<=100&&f.unresolved.every(p=>typeof p==='string'&&p.length<=240&&/^(?:\.\.?\/|@\/)[A-Za-z0-9_.@/-]+$/.test(p)))&&v.edgeCount===v.files.reduce((n,f)=>n+f.imports.length,0)
}
const moduleId=(path:string)=>'source-module:'+path
const externalId=(name:string)=>'source-external:'+name
const regionId=(path:string,start:number)=>'source-region:'+path+':'+start
export function sourceFunctionById(graph:SourceModuleGraph,id:string){for(const file of graph.files){const fn=file.functions.find(n=>n.id===id);if(fn)return {path:file.path,blob:file.blob,...fn};const r=file.regions?.find(n=>regionId(file.path,n.start)===id);if(r)return {path:file.path,blob:file.blob,id,name:r.kind+' @'+r.start,kind:r.kind,start:r.start,end:r.end,sha256:r.sha256,parent:null,dependencies:[]}}return null}
export const pathFromModuleId=(id:string)=>id.startsWith('source-module:')&&sourceModulePath(id.slice(14))?id.slice(14):null
/** Present the actual modules and directed import references with the same
 * ordinary dependency node contract. Each file is exactly one code leaf. */
export function sourceModulesAsDependencyTree(graph:SourceModuleGraph):DepNode|null{
 if(!validSourceModuleGraph(graph))return null
 const dirs=new Map<string,DepNode>()
 const group=(p:string):DepNode=>{const prior=dirs.get(p);if(prior)return prior;const n:DepNode={id:'source-dir:'+p,label:p==='.'?'Code components':p.split('/').at(-1)??p,sublabel:p==='.'?'Tracked component, service and module source':p,kind:'group',status:'ok',ownStatus:'ok',issues:[],issueCount:0,errorCount:0,warningCount:0,children:[]};dirs.set(p,n);if(p!=='.'){const parent=p.includes('/')?p.slice(0,p.lastIndexOf('/')):'.';group(parent).children.push(n)}return n}
 const root=group('.')
 const externals=[...new Set(graph.files.flatMap(f=>f.externalImports??[]))].sort()
 if(externals.length){const children:DepNode[]=externals.map(name=>({id:externalId(name),label:name,sublabel:'Observed external import · requires installed package/runtime',kind:'leaf',status:'ok',ownStatus:'ok',issues:[],issueCount:0,errorCount:0,warningCount:0,children:[]}));root.children.push({id:'source-external-imports',label:'External dependencies',sublabel:'Observed import specifiers, not an installation or proof',kind:'group',status:'ok',ownStatus:'ok',issues:[],issueCount:0,errorCount:0,warningCount:0,children})}
 for(const f of graph.files){const parent=f.path.includes('/')?f.path.slice(0,f.path.lastIndexOf('/')):'.',issues=f.unresolved.map((spec,i)=>({id:moduleId(f.path)+':import:'+i,severity:'warning' as const,code:'SOURCE_IMPORT_UNRESOLVED',message:'Static import dependency not uniquely resolved in this source manifest: '+spec,fixLabel:'Inspect source'}));if(f.syntax==='unavailable')issues.push({id:moduleId(f.path)+':syntax',severity:'warning',code:'SOURCE_GRAPH_PARSE_UNAVAILABLE',message:'Module source dependency parse unavailable; no proof inferred.',fixLabel:'Inspect source'})
  const functions=new Map<string,DepNode>(f.functions.map(n=>[n.id,{id:n.id,label:n.name,sublabel:f.path+' · '+n.kind+' · source '+n.start+'–'+n.end+' · '+n.sha256.slice(0,12)+' · observed call references',kind:'leaf',elementId:n.id,requirementIds:n.dependencies,status:'ok',ownStatus:'ok',issues:[],issueCount:0,errorCount:0,warningCount:0,children:[]}]))
  const roots:DepNode[]=[];for(const fn of f.functions){const node=functions.get(fn.id)!;const parent=fn.parent?functions.get(fn.parent):undefined;if(parent)parent.children.push(node);else roots.push(node)}
  if(f.regions?.length){
   // Range leaves never overlap; functions remain semantic navigation groups.
   // Chunk groups keep navigation responsive for large modules.
   const chunks:DepNode[]=[]
   for(let i=0;i<f.regions.length;i+=100){const children:DepNode[]=f.regions.slice(i,i+100).map(r=>({id:regionId(f.path,r.start),label:r.kind+' @'+r.start,sublabel:'Exact code range '+r.start+'–'+r.end+' · '+r.sha256.slice(0,12),kind:'leaf',elementId:regionId(f.path,r.start),status:'ok',ownStatus:'ok',issues:[],issueCount:0,errorCount:0,warningCount:0,children:[]}));chunks.push({id:'source-region-group:'+f.path+':'+i,label:'Regions '+(i+1)+'–'+(i+children.length),sublabel:f.path,kind:'group',status:'ok',ownStatus:'ok',issues:[],issueCount:0,errorCount:0,warningCount:0,children})}
   roots.push({id:'source-regions:'+f.path,label:'Exact source regions ('+f.regions.length+')',sublabel:'Contiguous source partition · '+f.sourceLength+' UTF-16 units',kind:'group',status:'ok',ownStatus:'ok',issues:[],issueCount:0,errorCount:0,warningCount:0,children:chunks})
  }
  group(parent).children.push({id:moduleId(f.path),label:f.path.split('/').at(-1)??f.path,sublabel:f.path+' · '+f.blob.slice(0,12)+' · '+f.functions.length+' functions',kind:'leaf',elementId:moduleId(f.path),requirementIds:[...f.imports.map(moduleId),...(f.externalImports??[]).map(externalId)],status:issues.length?'warning':'ok',ownStatus:issues.length?'warning':'ok',issues,issueCount:issues.length,errorCount:0,warningCount:issues.length,children:roots})
 }
 if(graph.inventory){const buckets=new Map<string,DepNode[]>();for(const f of graph.inventory){const label=f.path.startsWith('tests/')?'Tests and verification':f.path.startsWith('.github/')?'CI and release workflows':(f.path.toLowerCase().includes('firebase')||f.path.toLowerCase().includes('firestore')||f.path.toLowerCase().startsWith('config/'))?'Infrastructure and configuration':f.path.startsWith('public/')?'Assets and public resources':f.path.startsWith('docs/')?'Documentation and provenance':'Other tracked artifacts';const children=buckets.get(label)??[];children.push({id:'source-inventory:'+f.path,label:f.path.split('/').at(-1)??f.path,sublabel:f.path+' · tracked metadata only · '+f.blob.slice(0,12),kind:'leaf',status:'warning',ownStatus:'warning',issues:[{id:'source-inventory:'+f.path+':pending',severity:'warning',code:'SOURCE_ARTIFACT_METADATA_ONLY',message:'Tracked artifact is represented, but its dependency and execution qualification are pending. Contents and write authority are not exposed.',fixLabel:'Inspect metadata'}],issueCount:1,errorCount:0,warningCount:1,children:[]});buckets.set(label,children)}const children:DepNode[]=[...buckets].map(([label,items])=>({id:'source-inventory-group:'+label,label,sublabel:'Manifest metadata · no source access granted',kind:'group',status:'warning',ownStatus:'ok',issues:[],issueCount:items.length,errorCount:0,warningCount:items.length,children:items}));root.children.push({id:'source-inventory-metadata',label:'All tracked artifacts — metadata-only coverage',sublabel:graph.files.length+' parsed source inventory + '+graph.inventory.length+' metadata records = '+graph.manifestFileCount+' tracked files. Qualification separate.',kind:'group',status:children.length?'warning':'ok',ownStatus:'ok',issues:[],issueCount:graph.inventory.length,errorCount:0,warningCount:graph.inventory.length,children})}
 function count(n:DepNode){for(const c of n.children)count(c);n.warningCount=n.issues.length+n.children.reduce((s,c)=>s+c.warningCount,0);n.issueCount=n.warningCount;n.status=n.warningCount?'warning':'ok';n.children.sort((a,b)=>a.kind===b.kind?a.label.localeCompare(b.label):a.kind==='group'?-1:1)}count(root);return root
}
/** Dojo plans dependency closures from real import edges; cycles are grouped
 * so parents are never admitted before their qualified prerequisites. This is
 * a plan, not a native worker or source-write receipt. */
export function planSourceModuleClosure(graph:SourceModuleGraph,targets:string[]){
 if(!validSourceModuleGraph(graph)||!targets.length||targets.length>graph.files.length)return null
 const files=new Map(graph.files.map(f=>[f.path,f])),scope=new Set<string>()
 function visit(p:string){if(scope.has(p))return;const f=files.get(p);if(!f)return;scope.add(p);f.imports.forEach(visit)}
 if(targets.some(p=>!files.has(p)))return null;targets.forEach(visit)
 let index=0;const indices=new Map<string,number>(),low=new Map<string,number>(),stack:string[]=[],onStack=new Set<string>(),groups:string[][]=[]
 function strong(p:string){indices.set(p,index);low.set(p,index++);stack.push(p);onStack.add(p);for(const d of files.get(p)!.imports){if(!scope.has(d))continue;if(!indices.has(d)){strong(d);low.set(p,Math.min(low.get(p)!,low.get(d)!))}else if(onStack.has(d))low.set(p,Math.min(low.get(p)!,indices.get(d)!))}if(low.get(p)===indices.get(p)){const g:string[]=[];let q:string;do{q=stack.pop()!;onStack.delete(q);g.push(q)}while(q!==p);groups.push(g.sort())}}
 for(const p of [...scope].sort())if(!indices.has(p))strong(p)
 const membership=new Map(groups.flatMap((g,i)=>g.map(p=>[p,i] as const)))
 const nodes=groups.map((g,i)=>({id:'source-component-'+i,files:g,deps:[...new Set(g.flatMap(p=>files.get(p)!.imports.map(d=>membership.get(d)).filter((j):j is number=>j!==undefined&&j!==i)))].sort((a,b)=>a-b).map(j=>'source-component-'+j),status:'planned-not-executed' as const}))
 return {revision:graph.revision,tree:graph.tree,targets,modules:scope.size,nodes,unresolved:[...scope].filter(p=>files.get(p)!.unresolved.length>0),workerObserved:false as const}
}
