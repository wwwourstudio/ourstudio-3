import {canonicalJson,sha256} from './releaseProtocol'
import {gitHash} from './protectedSystemProject'
import {MAX_SOURCE_GRAPH_REGIONS,sourceModulePath,validSourceModuleGraph,type SourceModuleGraph,type SourceModuleLeaf,type SourceCodeRegion} from './sourceModuleGraph'
export const SOURCE_INVENTORY_PAGE_SIZE=100
export const SOURCE_INVENTORY_INDEX_SCHEMA='ourstudio.source-inventory-index.v1' as const
export const SOURCE_INVENTORY_PAGE_SCHEMA='ourstudio.source-inventory-region-page.v1' as const
export const inventoryDigest=(value:unknown)=>sha256(canonicalJson(value))
const hex=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const integer=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max
const keys=(v:unknown,list:string):boolean=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===list
export type SourceInventoryPageReceipt={ordinal:number;firstRegion:number;count:number;start:number;end:number;digest:string}
export type SourceInventoryFile=Omit<SourceModuleLeaf,'regions'|'sourceLength'>&{sourceLength:number;regionCount:number;pages:SourceInventoryPageReceipt[]}
export type SourceInventoryIndex={schema:typeof SOURCE_INVENTORY_INDEX_SCHEMA;revision:string;tree:string;sourceGraphDigest:string;sourceManifestDigest:string;sourceParseComplete:boolean;manifestFileCount:number;inventory:NonNullable<SourceModuleGraph['inventory']>;edgeCount:number;functionCount:number;regionCount:number;pageCount:number;pageSize:typeof SOURCE_INVENTORY_PAGE_SIZE;files:SourceInventoryFile[];status:'indexed-not-hydrated';indexDigest:string}
export type SourceInventoryPin={revision:string;tree:string;sourceGraphDigest:string;indexDigest:string}
export type SourceInventoryPageRequest=SourceInventoryPin&{path:string;ordinal:number}
export type SourceInventoryPage={schema:typeof SOURCE_INVENTORY_PAGE_SCHEMA;revision:string;tree:string;sourceGraphDigest:string;path:string;blob:string;ordinal:number;firstRegion:number;records:SourceCodeRegion[];digest:string}
export const sourceInventoryPin=(x:SourceInventoryIndex):SourceInventoryPin=>({revision:x.revision,tree:x.tree,sourceGraphDigest:x.sourceGraphDigest,indexDigest:x.indexDigest})
export const sourceInventoryManifestDigest=(files:ReadonlyArray<{path:string;blob:string}>,inventory:ReadonlyArray<{path:string;blob:string}>)=>inventoryDigest([...files.map(f=>[f.path,f.blob,'source']),...inventory.map(f=>[f.path,f.blob,'metadata-only'])].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0))
export function exactRegionRecords(records:unknown,start:number,end:number,count:number):records is SourceCodeRegion[]{if(!Array.isArray(records)||records.length!==count)return false;let cursor=start;for(const r of records){if(!keys(r,'end,kind,sha256,start')||!integer(r.start,0,16_000_000)||r.start!==cursor||!integer(r.end,cursor+1,end)||typeof r.kind!=='string'||!r.kind.length||r.kind.length>64||!hex(r.sha256))return false;cursor=r.end}return cursor===end}
/** An index is not a v1 source graph. Full source partition/metadata coverage is represented by receipts, not by synthetic empty ranges. */
export async function verifySourceInventoryIndex(raw:unknown,expected:SourceInventoryPin):Promise<SourceInventoryIndex|null>{
 try{if(!keys(raw,'edgeCount,files,functionCount,indexDigest,inventory,manifestFileCount,pageCount,pageSize,regionCount,revision,schema,sourceGraphDigest,sourceManifestDigest,sourceParseComplete,status,tree'))return null;const x=raw as SourceInventoryIndex
  if(x.schema!==SOURCE_INVENTORY_INDEX_SCHEMA||x.status!=='indexed-not-hydrated'||!gitHash(x.revision)||!gitHash(x.tree)||!hex(x.sourceGraphDigest)||!hex(x.indexDigest)||!hex(x.sourceManifestDigest)||typeof x.sourceParseComplete!=='boolean'||x.revision!==expected.revision||x.tree!==expected.tree||x.sourceGraphDigest!==expected.sourceGraphDigest||x.indexDigest!==expected.indexDigest||x.pageSize!==SOURCE_INVENTORY_PAGE_SIZE||!integer(x.regionCount,0,MAX_SOURCE_GRAPH_REGIONS)||!integer(x.pageCount,0,Math.ceil(MAX_SOURCE_GRAPH_REGIONS/SOURCE_INVENTORY_PAGE_SIZE)+1500)||!Array.isArray(x.files)||!x.files.length||x.files.length>1500||!Array.isArray(x.inventory))return null
  let total=0,pageCount=0
  for(const f of x.files){if(!keys(f,'blob,'+(f.externalImports===undefined?'':'externalImports,')+'functions,imports,pages,path,regionCount,sourceLength,syntax,unresolved')||!sourceModulePath(f.path)||!gitHash(f.blob)||!integer(f.sourceLength,0,16_000_000)||!integer(f.regionCount,0,20_000)||!Array.isArray(f.functions)||f.functions.some(fn=>!keys(fn,'dependencies,end,id,kind,name,parent,sha256,start'))||!Array.isArray(f.pages)||f.pages.length!==Math.ceil(f.regionCount/SOURCE_INVENTORY_PAGE_SIZE))return null
   let offset=0,regions=0;for(let i=0;i<f.pages.length;i++){const p=f.pages[i],count=Math.min(SOURCE_INVENTORY_PAGE_SIZE,f.regionCount-regions);if(!keys(p,'count,digest,end,firstRegion,ordinal,start')||p.ordinal!==i||p.firstRegion!==regions||p.count!==count||p.start!==offset||!integer(p.end,offset+1,f.sourceLength)||!hex(p.digest))return null;offset=p.end;regions+=p.count}
   if(regions!==f.regionCount||offset!==f.sourceLength)return null;total+=regions;pageCount+=f.pages.length
  }
  if(total!==x.regionCount||pageCount!==x.pageCount||x.inventory.some(f=>!keys(f,'blob,classification,path')))return null
  // Independently validate exact all-file function/import and metadata graph, without passing incomplete ranges as a complete graph.
  const metadata:SourceModuleGraph={schema:'ourstudio.source-module-graph.v1',revision:x.revision,tree:x.tree,files:x.files.map(({regionCount:_n,pages:_p,...f})=>f),edgeCount:x.edgeCount,functionCount:x.functionCount,complete:false,manifestFileCount:x.manifestFileCount,inventory:x.inventory}
  if(!validSourceModuleGraph(metadata)||await sourceInventoryManifestDigest(x.files,x.inventory)!==x.sourceManifestDigest)return null
  const {indexDigest:actual,...body}=x;if(await inventoryDigest(body)!==actual)return null;return structuredClone(x)
 }catch{return null}
}
export function sourceInventoryPageForStart(index:SourceInventoryIndex,path:string,start:number){const f=index.files.find(f=>f.path===path);if(!f||!integer(start,0,Math.max(0,f.sourceLength-1)))return null;let lo=0,hi=f.pages.length;while(lo<hi){const m=(lo+hi)>>>1;if(f.pages[m].end<=start)lo=m+1;else hi=m}const p=f.pages[lo];return p&&start>=p.start&&start<p.end?p:null}
export async function verifySourceInventoryPage(index:SourceInventoryIndex,request:SourceInventoryPageRequest,raw:unknown):Promise<SourceInventoryPage|null>{
 try{if(request.revision!==index.revision||request.tree!==index.tree||request.sourceGraphDigest!==index.sourceGraphDigest||request.indexDigest!==index.indexDigest||!keys(raw,'blob,digest,firstRegion,ordinal,path,records,revision,schema,sourceGraphDigest,tree'))return null
  const p=raw as SourceInventoryPage,f=index.files.find(f=>f.path===request.path),a=f?.pages[request.ordinal];if(!f||!a||p.schema!==SOURCE_INVENTORY_PAGE_SCHEMA||p.revision!==index.revision||p.tree!==index.tree||p.sourceGraphDigest!==index.sourceGraphDigest||p.path!==f.path||p.blob!==f.blob||p.ordinal!==request.ordinal||p.firstRegion!==a.firstRegion||p.digest!==a.digest||!exactRegionRecords(p.records,a.start,a.end,a.count))return null
  const {digest,...body}=p;if(!hex(digest)||await inventoryDigest(body)!==digest)return null;return structuredClone(p)
 }catch{return null}
}
