import {verifyMixedSourceProof} from '../mixedSourceAssemblyProof.ts'
import {createHash} from 'node:crypto'
import {join,dirname} from 'node:path'
import {readFileSync,writeFileSync,lstatSync,realpathSync} from 'node:fs'
import {type MixedSourceAssembly,type MixedSourceCompileReceipt,type MixedSourceScope,verifyMixedSourceAssembly,validMixedSourceCompileReceipt} from '../mixedSourceAssembly.ts'
import {type ExactSourceManifest,materializeCanonicalSource,parseSourceCompilerOutput,runLocalNoEmit,verifyExactLocalSource} from './localSourceDiagnostics.ts'
import {buildExactSourceModuleGraph} from './sourceModuleGraphReader.ts'
import {sourceSizeIssueForText} from './sourceSizePolicy.mjs'
import {sourceFunctionById} from '../sourceModuleGraph.ts'
const sha=(v:string)=>createHash('sha256').update(v).digest('hex')
const blob=(b:Buffer)=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const fold=(p:string)=>p.normalize('NFC').toLowerCase()
const cmp=(a:{path:string},b:{path:string})=>a.path<b.path?-1:a.path>b.path?1:0
/** Source-only trusted owner adapter; no arbitrary HTTP/CLI command, no publish.
 * Explicit current private Matrix review is supplied by its authorized controller. */
export function createLocalMixedSourceAssemblyCompiler(deps:string,readManifest:()=>Promise<ExactSourceManifest|null>,readApprovedReview:()=>Promise<{digest:string;ownerScope:string}|null>,readScope:()=>Promise<Pick<MixedSourceScope,'owner'|'site'|'readDraft'|'current'>>,materialize=materializeCanonicalSource,browserReviewed=false){
 return async(raw:MixedSourceAssembly,signal:AbortSignal):Promise<MixedSourceCompileReceipt|null>=>{
  if(process.platform!=='darwin'||signal.aborted||!raw||!raw.digest||Buffer.byteLength(JSON.stringify(raw))>400000)return null
  const assembly=structuredClone(raw),manifest=await readManifest(),approved=await readApprovedReview(),scope=await readScope()
  const exactReview=(r:typeof approved)=>r?.digest===assembly.digest&&r.ownerScope===assembly.ownerScope&&assembly.ownerScope===sha(scope.owner)&&scope.current()&&!signal.aborted
  if(!exactReview(approved)||!manifest||manifest.revision!==assembly.sourceRevision||manifest.tree!==assembly.sourceTree)return null
  const temp=await materialize(manifest,deps,signal);if(!temp)return null
  try{
   if(!verifyExactLocalSource(temp.root,manifest))return null
   const graph=buildExactSourceModuleGraph(temp.root,manifest,signal);if(!graph)return null
   const ports:MixedSourceScope['sourcePorts']={snapshot:async()=>({revision:manifest.revision,tree:manifest.tree,files:manifest.files.map(f=>({path:f.path,blob:f.sha}))}),file:async(s,p)=>{const f=manifest.files.find(v=>v.path===p);if(!f||s.revision!==manifest.revision||s.tree!==manifest.tree)throw Error('Exact source missing.');const b=readFileSync(join(temp.root,p)),text=b.toString('utf8');if(blob(b)!==f.sha||!Buffer.from(text).equals(b))throw Error('Exact bytes changed.');return {schema:'ourstudio.protected-source-file.v1',path:p,revision:s.revision,tree:s.tree,blob:f.sha,text}}}
   if(browserReviewed?!await verifyMixedSourceProof(scope.owner,assembly,graph,ports,signal):!await verifyMixedSourceAssembly(assembly,{...scope,graph,signal,sourcePorts:ports}))return null
   const m=assembly.input.module.candidate,creation=m.creation,edits=[m.importer,assembly.input.source.candidate.edits[0]],target=fold(creation.path),dir=dirname(creation.path)
   if(manifest.files.some(f=>{const p=fold(f.path);return p===target||p.startsWith(target+'/')||target.startsWith(p+'/')||p.startsWith(fold(dir)+'/')&&!f.path.startsWith(dir+'/')}))return null
   for(const rel of ['src',dir]){const abs=join(temp.root,rel),stat=lstatSync(abs);if(realpathSync(abs)!==abs||!stat.isDirectory()||stat.isSymbolicLink())return null}
   const lock=readFileSync(join(temp.root,'package-lock.json'));if(!lock.equals(readFileSync(join(dirname(deps),'package-lock.json'))))return null
   const pkg=JSON.parse(lock.toString('utf8')),compiler=JSON.parse(readFileSync(join(deps,'typescript/package.json'),'utf8')),tsc=realpathSync(join(deps,'typescript/bin/tsc'))
   if(pkg.packages?.['node_modules/typescript']?.version!==compiler.version||compiler.bin?.tsc!=='./bin/tsc'||!tsc.startsWith(realpathSync(deps)+'/')||!lstatSync(tsc).isFile())return null
   const changed=new Map<string,string>()
   for(const e of edits){const f=manifest.files.find(f=>f.path===e.path),exact=sourceFunctionById(graph,e.id),ev=assembly.files.find(x=>x.path===e.path);if(!f||f.mode!=='100644'||!exact||exact.path!==e.path||exact.blob!==e.blob||exact.start!==e.start||exact.end!==e.end||exact.sha256!==e.beforeSha256||!ev||ev.beforeBlob!==e.blob)return null
    const text=readFileSync(join(temp.root,e.path),'utf8');if(sha(text.slice(e.start,e.end))!==e.beforeSha256)return null
    const out=text.slice(0,e.start)+e.replacement+text.slice(e.end),bytes=Buffer.from(out);if(bytes.length>512000||blob(bytes)!==ev.afterBlob||sha(out)!==ev.afterSha256||sourceSizeIssueForText(e.path,text,out))return null
    writeFileSync(join(temp.root,e.path),bytes);changed.set(e.path,ev.afterBlob)
   }
   if(sha(creation.content)!==creation.sha256||blob(Buffer.from(creation.content))!==creation.blob||sourceSizeIssueForText(creation.path,null,creation.content))return null
   writeFileSync(join(temp.root,creation.path),creation.content,{flag:'wx',mode:0o644})
   const files=[...manifest.files.map(f=>changed.has(f.path)?{...f,sha:changed.get(f.path)!}:f),{path:creation.path,sha:creation.blob,mode:'100644' as const}].sort(cmp),candidate={...manifest,files}
   if(!verifyExactLocalSource(temp.root,candidate))return null
   const after=buildExactSourceModuleGraph(temp.root,candidate,signal),created=after?.files.find(f=>f.path===creation.path)
   if(!created||created.syntax!=='parsed'||created.imports.length||created.externalImports?.length||created.unresolved.length)return null
   for(const e of edits){const before=graph.files.find(f=>f.path===e.path),out=after?.files.find(f=>f.path===e.path),allowed=e.path===m.importer.path?[creation.path]:[];if(!before||!out||out.syntax!=='parsed'||allowed.some(x=>!out.imports.includes(x))||out.imports.some(x=>!allowed.includes(x)&&!before.imports.includes(x))||out.externalImports?.some(x=>!before.externalImports?.includes(x))||out.unresolved.some(x=>!before.unresolved.includes(x)))return null}
   const result=await runLocalNoEmit(temp.root,deps,tsc,signal);if(!result||!verifyExactLocalSource(temp.root,candidate))return null
   const parsed=parseSourceCompilerOutput(result.code,result.stdout,result.stderr),latest=await readManifest(),draft=browserReviewed?null:await scope.readDraft()
   if(!parsed||!latest||JSON.stringify(latest)!==JSON.stringify(manifest)||!browserReviewed&&(!draft||draft.revision!==assembly.matrixRevision||sha(JSON.stringify(draft))!==assembly.matrixDigest)||!exactReview(await readApprovedReview()))return null
   const receipt:MixedSourceCompileReceipt={schema:'ourstudio.mixed-source-assembly-compile.v1',assemblyDigest:assembly.digest,sourceRevision:manifest.revision,sourceTree:manifest.tree,manifestDigest:sha(JSON.stringify(files)),...parsed,outputDigest:sha(result.stdout+'\0'+result.stderr),sourceChanged:false,publishAuthorized:false}
   return validMixedSourceCompileReceipt(receipt,assembly)?receipt:null
  }catch{return null}finally{temp.close()}
 }
}

/** Separate native lane. Current private Matrix and site remain verified by the
 * authorized browser; only child receipts cross the owner loopback boundary. */
export function createLocalBrowserReviewedMixedCompiler(deps:string,readManifest:()=>Promise<ExactSourceManifest|null>,materialize=materializeCanonicalSource){return async(owner:string,assembly:MixedSourceAssembly,signal:AbortSignal,current:()=>boolean)=>{const approve=async()=>current()&&!signal.aborted?{digest:assembly.digest,ownerScope:sha(owner)}:null;const scope=async()=>({owner,site:null as never,readDraft:async()=>{throw Error('Private Matrix remains in browser.')},current});return createLocalMixedSourceAssemblyCompiler(deps,readManifest,approve,scope,materialize,true)(assembly,signal)}}
