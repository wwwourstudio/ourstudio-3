import {SYSTEM_PROJECT_REPO,MAX_SYSTEM_SOURCE_BYTES,allowedSystemSource,gitHash,type SourceFile,type SystemFile} from './protectedSystemProject'
import {bindSourceLabelRequest,type SourceLabelRequest} from './dojoSourceLabelRequest'
import {runDisposableNeoWorker} from './neoWorkerPool'
import {MAX_SOURCE_GRAPH_FILES,sourceModulePath} from './sourceModuleGraph'

const API=`https://api.github.com/repos/${SYSTEM_PROJECT_REPO}`
const enc=new TextEncoder()
const HEX64=/^[a-f0-9]{64}$/
const MAX_TREE_RESPONSE=2_000_000
export type BrowserSourceSnapshot={revision:string;tree:string;files:SystemFile[]}
export type BrowserSourceCandidate={schema:'ourstudio.browser-source-candidate.v1';repository:typeof SYSTEM_PROJECT_REPO;revision:string;tree:string;path:string;blob:string;request:SourceLabelRequest;beforeSha256:string;candidateSha256:string;id:string;candidate:string;workerId:string;status:'candidate-verified-not-compiled'}
export type WorkerResult={candidate:string;beforeSha256:string;candidateSha256:string}
export const browserSourcePath=(path:unknown):path is string=>typeof path==='string'&&(allowedSystemSource(path)||sourceModulePath(path))&&!/(?:^|\/)(?:private|secrets?|credentials?|\.env)(?:[./]|$)/i.test(path)
export const digestSource=async(algorithm:'SHA-1'|'SHA-256',bytes:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest(algorithm,bytes))).map(x=>x.toString(16).padStart(2,'0')).join('')
export async function gitSourceBlob(text:string){const b=enc.encode(text),prefix=enc.encode(`blob ${b.byteLength}\0`),whole=new Uint8Array(prefix.length+b.length);whole.set(prefix);whole.set(b,prefix.length);return digestSource('SHA-1',whole)}
async function githubJson(path:string,signal:AbortSignal,limit:number,fetcher:typeof fetch){
 // Only anonymous reads of the explicitly public, fixed repository. Never forward Firebase credentials, source requests or private candidate bytes.
 const response=await fetcher(API+path,{signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',headers:{Accept:'application/vnd.github+json'}})
 if(!response.ok)throw Error(response.status===403||response.status===429?'Public GitHub read quota unavailable. Retry later.':'Public source could not be read.')
 if(!response.body)throw Error('Public source response unavailable.')
 const reader=response.body.getReader(),parts:Uint8Array[]=[];let size=0
 try{for(;;){const r=await reader.read();if(r.done)break;size+=r.value.byteLength;if(size>limit)throw Error('Public source response exceeds the bounded reader.');parts.push(r.value)}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 const all=new Uint8Array(size);let offset=0;for(const b of parts){all.set(b,offset);offset+=b.byteLength}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(all))
}
export async function readBrowserSourceSnapshot(signal:AbortSignal,fetcher:typeof fetch=fetch):Promise<BrowserSourceSnapshot>{
 const ref=await githubJson('/git/ref/heads/main',signal,16_384,fetcher)
 if(ref?.ref!=='refs/heads/main'||ref.object?.type!=='commit'||!gitHash(ref.object?.sha))throw Error('Canonical main reference invalid.')
 const revision=ref.object.sha
 const commit=await githubJson('/git/commits/'+revision,signal,128_000,fetcher)
 if(commit?.sha!==revision||!gitHash(commit.tree?.sha))throw Error('Immutable main commit readback invalid.')
 return readPinnedBrowserSourceTree(revision,commit.tree.sha,signal,fetcher)
}
/** Historical candidate diagnostics use their recorded immutable commit and tree,
 * never silently substitute the current main revision. */
export async function readBrowserSourceSnapshotAt(revision:string,tree:string,signal:AbortSignal,fetcher:typeof fetch=fetch):Promise<BrowserSourceSnapshot>{
 if(!gitHash(revision)||!gitHash(tree))throw Error('Candidate source revision or tree is invalid.')
 const commit=await githubJson('/git/commits/'+revision,signal,128_000,fetcher)
 if(commit?.sha!==revision||commit.tree?.sha!==tree)throw Error('Candidate source commit and tree do not match.')
 return readPinnedBrowserSourceTree(revision,tree,signal,fetcher)
}
async function readPinnedBrowserSourceTree(revision:string,tree:string,signal:AbortSignal,fetcher:typeof fetch):Promise<BrowserSourceSnapshot>{
 const raw=await githubJson('/git/trees/'+tree+'?recursive=1',signal,MAX_TREE_RESPONSE,fetcher)
 if(raw?.sha!==tree||raw.truncated!==false||!Array.isArray(raw.tree)||raw.tree.length>12_000)throw Error('Complete pinned source tree unavailable.')
 const files:SystemFile[]=raw.tree.filter((item:unknown)=>{const x=item as {type?:unknown;mode?:unknown;path?:unknown;sha?:unknown;size?:unknown};return x?.type==='blob'&&x.mode==='100644'&&browserSourcePath(x.path)&&gitHash(x.sha)&&typeof x.size==='number'&&Number.isSafeInteger(x.size)&&x.size>=0&&x.size<=MAX_SYSTEM_SOURCE_BYTES}).map((x:{path:string;sha:string})=>({path:x.path,blob:x.sha}))
 if(!files.length)throw Error('No allowed source files were found in the pinned tree.')
 if(new Set(files.map(f=>f.path)).size!==files.length)throw Error('Duplicate source paths make the pinned tree ambiguous.')
 if(files.length>MAX_SOURCE_GRAPH_FILES)throw Error('The pinned source inventory exceeds the bounded module limit. Use paged inventory or retry after updating the inventory adapter.')
 return {revision,tree,files:files.sort((a,b)=>a.path.localeCompare(b.path))}
}
export async function readBrowserSourceFile(snapshot:BrowserSourceSnapshot,path:string,signal:AbortSignal,fetcher:typeof fetch=fetch):Promise<SourceFile>{
 const file=snapshot.files.find(f=>f.path===path)
 if(!file||!browserSourcePath(path)||!gitHash(file.blob)||!gitHash(snapshot.revision)||!gitHash(snapshot.tree))throw Error('Source path is not in the pinned public component tree.')
 const raw=await githubJson('/git/blobs/'+file.blob,signal,Math.ceil(MAX_SYSTEM_SOURCE_BYTES*1.5)+32768,fetcher)
 if(raw?.sha!==file.blob||raw.encoding!=='base64'||typeof raw.content!=='string'||!Number.isSafeInteger(raw.size)||raw.size<0||raw.size>MAX_SYSTEM_SOURCE_BYTES)throw Error('Immutable source blob invalid.')
 const encoded=raw.content.replace(/\n/g,'');if(!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded))throw Error('Invalid public source encoding.')
 const binary=atob(encoded);if(binary.length!==raw.size||btoa(binary)!==encoded)throw Error('Public source byte count mismatch.')
 const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(Uint8Array.from(binary,c=>c.charCodeAt(0)))
 if(text.includes('\0')||await gitSourceBlob(text)!==file.blob)throw Error('Git blob digest mismatch.')
 return {schema:'ourstudio.protected-source-file.v1',revision:snapshot.revision,tree:snapshot.tree,path,blob:file.blob,text}
}
/** Independent main-thread admission and exact verification, separate from the worker implementation. */
export async function verifyBrowserSourceCandidate(file:SourceFile,request:SourceLabelRequest,result:unknown,workerId:string):Promise<BrowserSourceCandidate>{
 const r=result as Partial<WorkerResult>|null
 if(!r||typeof r.candidate!=='string'||!HEX64.test(r.beforeSha256??'')||!HEX64.test(r.candidateSha256??'')||!browserSourcePath(file.path)||file.path!==request.path||!gitHash(file.revision)||!gitHash(file.tree)||!gitHash(file.blob)||!/^neo-source-[a-f0-9-]{36}$/.test(workerId)||await gitSourceBlob(file.text)!==file.blob)throw Error('Neo source receipt invalid.')
 // Canonical admission rejects syntax injection, ambiguous labels and nonstatic values.
 const change=bindSourceLabelRequest(file,request)
 if(!change)throw Error('Exact static label did not match once.')
 const i=file.text.indexOf(change.before),expected=file.text.substring(0,i)+change.after+file.text.substring(i+change.before.length)
 const beforeSha256=await digestSource('SHA-256',enc.encode(file.text)),candidateSha256=await digestSource('SHA-256',enc.encode(expected))
 if(expected!==r.candidate||r.beforeSha256!==beforeSha256||r.candidateSha256!==candidateSha256||enc.encode(expected).byteLength>MAX_SYSTEM_SOURCE_BYTES)throw Error('Independent Neo candidate digest verification failed.')
 const id=await digestSource('SHA-256',enc.encode(JSON.stringify([SYSTEM_PROJECT_REPO,file.revision,file.tree,file.path,file.blob,request,beforeSha256,candidateSha256])))
 return {schema:'ourstudio.browser-source-candidate.v1',repository:SYSTEM_PROJECT_REPO,revision:file.revision,tree:file.tree,path:file.path,blob:file.blob,request,beforeSha256,candidateSha256,id,candidate:expected,workerId,status:'candidate-verified-not-compiled'}
}
export async function executeBrowserSourceCandidate(file:SourceFile,request:SourceLabelRequest,signal:AbortSignal){
 const workerId='neo-source-'+crypto.randomUUID()
 const result=await runDisposableNeoWorker<WorkerResult>({createWorker:()=>new Worker(new URL('./browserSystemSource.worker.ts',import.meta.url),{type:'module'}),requestId:workerId,payload:{requestId:workerId,file,request},deadlineMs:10_000,errorMessage:'Neo source worker unavailable.',signal,extractResult:data=>data.result as WorkerResult|undefined})
 if(signal.aborted)throw Error('Operation cancelled.')
 return verifyBrowserSourceCandidate(file,request,result,workerId)
}
