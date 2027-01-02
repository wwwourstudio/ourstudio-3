import {readBrowserSourceSnapshot,readBrowserSourceFile,gitSourceBlob} from './browserSystemSource'
import {sha256} from './releaseProtocol'
import type {LeafCandidate} from './dojoSourceLeafPlan'
import type {AssemblyFileEvidence} from './sourceAssemblyReceipt'
export type AssemblyPorts={snapshot:typeof readBrowserSourceSnapshot;file:typeof readBrowserSourceFile}
/** Build whole-file deterministic bytes from independent original ranges, descending offsets only. */
export async function readSourceAssemblyFiles(candidate:LeafCandidate,before:Record<string,string>,signal:AbortSignal,ports:AssemblyPorts={snapshot:readBrowserSourceSnapshot,file:readBrowserSourceFile}):Promise<AssemblyFileEvidence[]>{
 const snap=await ports.snapshot(signal);if(signal.aborted||snap.revision!==candidate.revision||snap.tree!==candidate.tree)throw Error('Pinned source tree changed. Re-audit assembly.')
 const evidence:AssemblyFileEvidence[]=[]
 for(const path of [...new Set(candidate.edits.map(e=>e.path))]){const listed=snap.files.filter(f=>f.path.toLowerCase()===path.toLowerCase());if(listed.length!==1||listed[0].path!==path)throw Error('Original tracked file path is absent or case ambiguous.')
  const f=await ports.file(snap,path,signal);if(f.path!==path||f.revision!==snap.revision||f.tree!==snap.tree||f.blob!==listed[0].blob||await gitSourceBlob(f.text)!==f.blob)throw Error('Immutable source file differs from the selected source tree.');let text=f.text
  for(const e of candidate.edits.filter(e=>e.path===path).sort((a,b)=>b.start-a.start)){if(e.blob!==f.blob||e.end>f.text.length||f.text.slice(e.start,e.end)!==before[e.id]||await sha256(before[e.id])!==e.beforeSha256)throw Error('Exact source leaf range changed.');text=text.slice(0,e.start)+e.replacement+text.slice(e.end)}
  if(new TextEncoder().encode(text).length>512000||text===f.text)throw Error('Assembled file exceeds source compiler limit or has no change.');evidence.push({path,beforeBlob:f.blob,afterBlob:await gitSourceBlob(text),afterSha256:await sha256(text)})
 }
 if(signal.aborted)throw Error('Assembly cancelled.');return evidence
}

/** Curated public data asset proposal: deliberately separate from source replacement,
 * component creation, and compiler/release authority. Exact pinned JSON only. */
const GLSL_DATA_ROOT='src/glslStudyData/'
const GLSL_ROOT_PIN='863bba0dfd46c45d9eb53238b1ee9403b1a5fdb044dba3ec8100602eb7d8c520'
const GLSL_SUPPORT_PIN='284129ab7195c3069020baa25697a82111010cf1866789ad1cea55f0266df39b'
const GLSL_REPO='gokayfem/glsl-studies',GLSL_REV='7de1e268d0eafcf161465ae3f73ac4f68b3f028d',GLSL_TREE='2425352c539595286d30e9683622beb2743fe31f'
type CuratedAssetInput={path:string;content:string}
type CuratedSourceState={ownerScope:string;matrixRevision:number;matrixDigest:string;sourceRevision:string;sourceTree:string;files:{path:string;sha:string;mode:string}[]}
export type CuratedGlslMetadataContext={current:()=>boolean;signal:AbortSignal;readFullSourceState:()=>Promise<CuratedSourceState>;readApprovedReview?:()=>Promise<{ownerScope:string;candidateDigest:string;matrixDigest:string;sourceRevision:string;sourceTree:string}|null>}
export type CuratedGlslMetadataCandidate={schema:'ourstudio.curated-glsl-metadata-candidate.v1';repository:'wwwourstudio/ourstudio-3';ownerScope:string;matrixRevision:number;matrixDigest:string;sourceRevision:string;sourceTree:string;baseManifestDigest:string;externalRepo:string;externalRevision:string;externalTree:string;indexSha256:string;supportSha256:string;files:{path:string;content:string;sha256:string;blob:string;mode:'100644';expected:'absent'}[];status:'candidate-verified-not-compiled';sourceChanged:false;compileAuthorized:false;publishAuthorized:false;candidateDigest:string}
const curatedPlain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const curatedKeys=(v:Record<string,unknown>,keys:string)=>Object.keys(v).sort().join(',')===keys
const curatedHex=(v:unknown,n:number):v is string=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v)
const curatedPath=(p:unknown):p is string=>typeof p==='string'&&/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(p)&&p.length<256&&p.split('/').every(v=>v!=='.'&&v!=='..'&&v!=='node_modules')
const curatedAssetPath=(p:unknown):p is string=>typeof p==='string'&&p.startsWith(GLSL_DATA_ROOT)&&/^(?:index|support-inventory|(?:original|showcase)-[a-z0-9_]+-page-[1-9][0-9]*)\.json$/.test(p.slice(GLSL_DATA_ROOT.length))
const curatedCmp=(a:string,b:string)=>a<b?-1:a>b?1:0
const curatedSha=(s:string)=>new TextEncoder().encode(s).byteLength
function curatedStatePin(s:CuratedSourceState){
 if(!curatedHex(s.ownerScope,64)||!Number.isSafeInteger(s.matrixRevision)||s.matrixRevision<0||!curatedHex(s.matrixDigest,64)||!curatedHex(s.sourceRevision,40)||!curatedHex(s.sourceTree,40)||!Array.isArray(s.files)||!s.files.length||s.files.length>2919||s.files.some(f=>!curatedPath(f.path)||!curatedHex(f.sha,40)||!['100644','100755'].includes(f.mode))||new Set(s.files.map(f=>f.path.normalize('NFC').toLowerCase())).size!==s.files.length)throw Error('Complete exact regular-file source manifest required.')
 if(s.files.some(f=>{const p=f.path.normalize('NFC').toLowerCase(),r=GLSL_DATA_ROOT.toLowerCase();return p===r.slice(0,-1)||p.startsWith(r)||r.startsWith(p+'/')}))throw Error('Curated data namespace is occupied or collides with an ancestor; overwrites are not admitted.')
 return {ownerScope:s.ownerScope,matrixRevision:s.matrixRevision,matrixDigest:s.matrixDigest,sourceRevision:s.sourceRevision,sourceTree:s.sourceTree,files:structuredClone(s.files).sort((a,b)=>curatedCmp(a.path,b.path))}
}
function curatedBlobRow(v:unknown):v is Record<string,unknown>&{path:string;blob:string;size:number}{
 return curatedPlain(v)&&typeof v.path==='string'&&curatedPath(v.path)&&v.path.endsWith('.glsl')&&curatedHex(v.blob,40)&&Number.isSafeInteger(v.size)&&Number(v.size)>0&&Number(v.size)<=512000
}
/** Read-only exact candidate assembly, not a filesystem write. The full source
 * manifest port must be independently owner-authenticated (not filtered browser
 * source inventory). The trusted reviewer is separate from untrusted input. */
export async function prepareCuratedGlslMetadataAssets(raw:unknown,ctx:CuratedGlslMetadataContext):Promise<CuratedGlslMetadataCandidate>{
 const current=()=>{if(!ctx.current()||ctx.signal.aborted)throw Error('Curated metadata owner or source scope changed.')};current()
 if(!Array.isArray(raw)||raw.length!==81)throw Error('One complete curated index, 79 exact pages and support inventory required.')
 const input:CuratedAssetInput[]=structuredClone(raw)
 if(input.some(v=>!curatedPlain(v)||!curatedKeys(v,'content,path')||!curatedAssetPath(v.path)||typeof v.content!=='string'||v.content.includes('\0')||curatedSha(v.content)>20000)||new Set(input.map(v=>v.path.toLowerCase())).size!==81||curatedSha(JSON.stringify(input))>512000)throw Error('Exact bounded JSON-only curated asset bundle required.')
 const initial=curatedStatePin(await ctx.readFullSourceState());current()
 const files=new Map(input.map(v=>[v.path.slice(GLSL_DATA_ROOT.length),v.content])),root=files.get('index.json'),support=files.get('support-inventory.json')
 if(!root||!support||await sha256(root)!==GLSL_ROOT_PIN||await sha256(support)!==GLSL_SUPPORT_PIN)throw Error('Curated index or support inventory integrity mismatch.')
 const index:unknown=JSON.parse(root),extra:unknown=JSON.parse(support)
 if(!curatedPlain(index)||index.schema!=='ourstudio.glsl-study-index.v1'||index.repository!==GLSL_REPO||index.revision!==GLSL_REV||index.tree!==GLSL_TREE||index.sourceCount!==1000||index.originalCount!==653||index.showcaseCount!==347||index.sourceRead!==false||index.executable!==false||!Array.isArray(index.pages)||index.pages.length!==79||!curatedPlain(extra)||extra.schema!=='ourstudio.glsl-support-inventory.v1'||extra.repository!==GLSL_REPO||extra.revision!==GLSL_REV||extra.tree!==GLSL_TREE||!Array.isArray(extra.rows)||extra.rows.length!==123||!extra.rows.every(curatedBlobRow))throw Error('Curated catalog scope or counts changed.')
 const paths=new Set<string>(),ids=new Set<string>(),blobs=new Set<string>(),pagePaths=new Set<string>(),collections=new Set<string>();let originals=0,showcases=0
 for(const p of index.pages){
  if(!curatedPlain(p)||typeof p.path!=='string'||!curatedAssetPath(GLSL_DATA_ROOT+p.path)||pagePaths.has(p.path)||!curatedHex(p.sha256,64)||typeof p.group!=='string'||!/^(original|showcase):[a-z0-9_]+$/.test(p.group)||!Number.isSafeInteger(p.offset)||Number(p.offset)<0||Number(p.offset)%25!==0||!Number.isSafeInteger(p.count)||Number(p.count)<1||Number(p.count)>25)throw Error('Curated page descriptor invalid.')
  const text=files.get(p.path);if(!text||curatedSha(text)!==p.bytes||await sha256(text)!==p.sha256)throw Error('Missing or altered curated metadata page.')
  const page:unknown=JSON.parse(text);if(!curatedPlain(page)||page.schema!=='ourstudio.glsl-study-page.v1'||page.repository!==GLSL_REPO||page.revision!==GLSL_REV||page.tree!==GLSL_TREE||page.group!==p.group||page.offset!==p.offset||!Array.isArray(page.rows)||page.rows.length!==p.count)throw Error('Curated page source scope changed.')
  pagePaths.add(p.path);collections.add(p.group);const [kind,collection]=p.group.split(':')
  for(const r of page.rows){
   if(!curatedPlain(r)||!curatedBlobRow(r)||typeof r.id!=='string'||r.kind!==kind||r.collection!==collection||r.id!=='glsl-study:'+p.group+':'+r.path.split('/').at(-1)!.slice(0,-5)||r.license!=='MIT'||r.rights!=='review-required'||typeof r.title!=='string'||!Array.isArray(r.dependencies)||!r.dependencies.every(curatedBlobRow)||ids.has(r.id)||paths.has(r.path)||blobs.has(r.blob))throw Error('Duplicate or invalid exact shader identity.')
   ids.add(r.id);paths.add(r.path);blobs.add(r.blob);if(kind==='original')originals++;else showcases++
  }
 }
 if(pagePaths.size!==79||collections.size!==72||ids.size!==1000||originals!==653||showcases!==347||extra.rows.some(r=>paths.has(r.path))||new Set(extra.rows.map(r=>r.path)).size!==123)throw Error('Curated data closure failed: studies, collections or variants differ.')
 const creations=await Promise.all(input.sort((a,b)=>curatedCmp(a.path,b.path)).map(async f=>({...f,sha256:await sha256(f.content),blob:await gitSourceBlob(f.content),mode:'100644' as const,expected:'absent' as const})));current()
 const final=curatedStatePin(await ctx.readFullSourceState());current();if(JSON.stringify(initial)!==JSON.stringify(final))throw Error('Owner, Matrix or full source manifest changed during review.')
 const {files:sourceFiles,...scope}=initial,body:Omit<CuratedGlslMetadataCandidate,'candidateDigest'>={schema:'ourstudio.curated-glsl-metadata-candidate.v1',repository:'wwwourstudio/ourstudio-3',...scope,baseManifestDigest:await sha256(JSON.stringify(sourceFiles)),externalRepo:GLSL_REPO,externalRevision:GLSL_REV,externalTree:GLSL_TREE,indexSha256:GLSL_ROOT_PIN,supportSha256:GLSL_SUPPORT_PIN,files:creations,status:'candidate-verified-not-compiled',sourceChanged:false,compileAuthorized:false,publishAuthorized:false}
 return {...body,candidateDigest:await sha256(JSON.stringify(body))}
}
export async function verifyReviewedCuratedGlslMetadataAssets(candidate:CuratedGlslMetadataCandidate,ctx:CuratedGlslMetadataContext){
 if(!candidate||!Array.isArray(candidate.files)||!ctx.readApprovedReview)return false
 try{const exact=await prepareCuratedGlslMetadataAssets(candidate.files.map(f=>({path:f.path,content:f.content})),ctx);if(JSON.stringify(exact)!==JSON.stringify(candidate))return false;const approved=await ctx.readApprovedReview();return ctx.current()&&!ctx.signal.aborted&&!!approved&&approved.ownerScope===exact.ownerScope&&approved.candidateDigest===exact.candidateDigest&&approved.matrixDigest===exact.matrixDigest&&approved.sourceRevision===exact.sourceRevision&&approved.sourceTree===exact.sourceTree}catch{return false}
}

export type CuratedGlslMetadataCompileReceipt={schema:'ourstudio.curated-glsl-metadata-compile.v1';ownerScope:string;candidateDigest:string;matrixRevision:number;matrixDigest:string;sourceRevision:string;sourceTree:string;baseManifestDigest:string;manifestDigest:string;createdManifestDigest:string;createdFiles:81;status:'clean'|'diagnostics';total:number;diagnostics:{path:string;line:number;column:number;code:number;repair:'relative-import'|'review'}[];outputDigest:string;sourceChanged:false;indexReachable:false;publishAuthorized:false}
export async function validCuratedGlslMetadataCompileReceipt(raw:unknown,c:CuratedGlslMetadataCandidate){
 if(!curatedPlain(raw)||!curatedKeys(raw,'baseManifestDigest,candidateDigest,createdFiles,createdManifestDigest,diagnostics,indexReachable,manifestDigest,matrixDigest,matrixRevision,outputDigest,ownerScope,publishAuthorized,schema,sourceChanged,sourceRevision,sourceTree,status,total'))return false
 return raw.schema==='ourstudio.curated-glsl-metadata-compile.v1'&&raw.ownerScope===c.ownerScope&&raw.candidateDigest===c.candidateDigest&&raw.matrixRevision===c.matrixRevision&&raw.matrixDigest===c.matrixDigest&&raw.sourceRevision===c.sourceRevision&&raw.sourceTree===c.sourceTree&&raw.baseManifestDigest===c.baseManifestDigest&&curatedHex(raw.manifestDigest,64)&&raw.createdManifestDigest===await sha256(JSON.stringify(c.files.map(f=>[f.path,f.blob,f.sha256,f.mode])))&&raw.createdFiles===81&&raw.sourceChanged===false&&raw.indexReachable===false&&raw.publishAuthorized===false&&curatedHex(raw.outputDigest,64)&&Number.isSafeInteger(raw.total)&&Number(raw.total)>=0&&Number(raw.total)<=10000&&raw.status===(raw.total===0?'clean':'diagnostics')&&Array.isArray(raw.diagnostics)&&raw.diagnostics.length===Math.min(Number(raw.total),12)&&raw.diagnostics.every(d=>curatedPlain(d)&&curatedPath(d.path)&&Number.isSafeInteger(d.line)&&Number.isSafeInteger(d.column)&&Number.isSafeInteger(d.code)&&['relative-import','review'].includes(String(d.repair)))
}
