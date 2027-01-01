import {basename} from 'node:path'
import {verifyExactLocalSource,materializeCanonicalSource,type ExactSourceManifest} from './localSourceDiagnostics.ts'
import {createLocalSourceInventoryPager} from './localSourceInventoryPager.ts'
import type {SourceInventoryIndex,SourceInventoryPin,SourceInventoryPage,SourceInventoryPageRequest} from '../sourceInventoryPageContract.ts'
export type OwnerSourceInventoryEnvelope={schema:'ourstudio.owner-source-inventory-index.v1';index:SourceInventoryIndex;pin:SourceInventoryPin;expiresAt:number}
export type OwnerLocalSourceInventoryPort={index:(signal:AbortSignal)=>Promise<OwnerSourceInventoryEnvelope|null>;page:(request:SourceInventoryPageRequest,signal:AbortSignal)=>Promise<SourceInventoryPage|null>;close:()=>void}
const TTL=120_000,MAX_INDEX_BYTES=12_000_000
/** Deliberately one pinned owner-local snapshot in memory. Each page is historical to its explicit pin, never an assertion about a newer main. */
export function createOwnerLocalSourceInventoryPort(root:string,deps:string,readManifest:()=>Promise<ExactSourceManifest|null>,refresh=materializeCanonicalSource):OwnerLocalSourceInventoryPort{
 type Pager=NonNullable<Awaited<ReturnType<typeof createLocalSourceInventoryPager>>>;let saved:{pager:Pager;expiresAt:number}|undefined,timer:ReturnType<typeof setTimeout>|undefined,busy=false,closed=false
 const discard=()=>{if(timer)clearTimeout(timer);timer=undefined;saved?.pager.close();saved=undefined}
 async function index(signal:AbortSignal){if(closed||busy||signal.aborted)return null;busy=true;let temporary:{root:string;close:()=>void}|null=null,pendingPager:Pager|undefined;try{const manifest=await readManifest();if(!manifest||signal.aborted)return null;if(saved&&saved.expiresAt>Date.now()&&saved.pager.pin.revision===manifest.revision&&saved.pager.pin.tree===manifest.tree)return {schema:'ourstudio.owner-source-inventory-index.v1' as const,index:saved.pager.index,pin:saved.pager.pin,expiresAt:saved.expiresAt};discard();let source=root
   if(basename(root)!==manifest.revision||!verifyExactLocalSource(root,manifest)){temporary=await refresh(manifest,deps,signal);if(!temporary)return null;source=temporary.root}
   const pager=await createLocalSourceInventoryPager(source,manifest,signal);if(!pager)return null;pendingPager=pager;const after=await readManifest();if(signal.aborted||closed||!after||after.revision!==manifest.revision||after.tree!==manifest.tree||Buffer.byteLength(JSON.stringify(pager.index))>MAX_INDEX_BYTES){pager.close();return null}
   const expiresAt=Date.now()+TTL;saved={pager,expiresAt};pendingPager=undefined;timer=setTimeout(discard,TTL);timer.unref?.();return {schema:'ourstudio.owner-source-inventory-index.v1' as const,index:pager.index,pin:pager.pin,expiresAt}
  }catch{return null}finally{pendingPager?.close();temporary?.close();busy=false}}
 async function page(request:SourceInventoryPageRequest,signal:AbortSignal){const snapshot=saved;if(closed||!snapshot||snapshot.expiresAt<=Date.now()||signal.aborted)return null;try{const p=await snapshot.pager.loadPage(request,signal);return !signal.aborted&&saved===snapshot&&snapshot.expiresAt>Date.now()?p:null}catch{return null}}
 return {index,page,close(){closed=true;discard()}}
}
