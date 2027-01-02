import {sourceSizeIssueForText} from './sourceSizePolicy.mjs'
import {createHash} from 'node:crypto'
import {join,dirname} from 'node:path'
import {readFileSync,writeFileSync,lstatSync,realpathSync} from 'node:fs'
import {newModuleIdentity,validNewModuleCandidate,type NewModuleCandidate,type NewModuleReview,type NewModuleCompileReceipt} from '../sourceModuleCreation.ts'
import {materializeCanonicalSource,verifyExactLocalSource,parseSourceCompilerOutput,runLocalNoEmit,type ExactSourceManifest} from './localSourceDiagnostics.ts'
import {buildExactSourceModuleGraph} from './sourceModuleGraphReader.ts'
import {sourceFunctionById} from '../sourceModuleGraph.ts'
const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
const blob=(b:Buffer)=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const folded=(p:string)=>p.normalize('NFC').toLowerCase()
/** Caller must supply independently verified explicit review from a trusted owner
 * admission layer. Optional owner-local startup registration is default-off. */
export function createLocalSourceModuleCreationQualifier(deps:string,readManifest:()=>Promise<ExactSourceManifest|null>,readApprovedReview:()=>Promise<NewModuleReview|null>,materialize=materializeCanonicalSource){
 return async(raw:unknown,signal:AbortSignal):Promise<NewModuleCompileReceipt|null>=>{
  if(process.platform!=='darwin'||signal.aborted||!validNewModuleCandidate(raw))return null
  // Clone before async work. Caller cannot change candidate while it is reviewed.
  const c:NewModuleCandidate=structuredClone(raw),candidateDigest=sha(newModuleIdentity(c)),e=c.importer,f=c.creation
  const bound=(r:NewModuleReview|null)=>Boolean(r&&r.ownerScope===c.ownerScope&&r.revision===c.revision&&r.tree===c.tree&&r.path===f.path&&r.importerId===e.id&&r.candidateDigest===candidateDigest)
  const approved=await readApprovedReview().catch(()=>null),manifest=await readManifest().catch(()=>null)
  if(!bound(approved)||!manifest||manifest.revision!==c.revision||manifest.tree!==c.tree||signal.aborted)return null
  const path=folded(f.path),dir=dirname(f.path)
  if(manifest.files.some(row=>{const p=folded(row.path);return p===path||p.startsWith(path+'/')||path.startsWith(p+'/')||p.startsWith(folded(dir)+'/')&&!row.path.startsWith(dir+'/')}))return null
  const source=manifest.files.find(row=>row.path===e.path);if(!source||source.mode!=='100644'||source.sha!==e.blob)return null
  const newBytes=Buffer.from(f.content,'utf8')
  if(sha(f.content)!==f.sha256||blob(newBytes)!==f.blob)return null
  const baseManifestDigest=sha(JSON.stringify(manifest)),temp=await materialize(manifest,deps,signal).catch(()=>null);if(!temp)return null
  try{
   if(!verifyExactLocalSource(temp.root,manifest))return null
   for(const rel of ['src',dir]){const abs=join(temp.root,rel);if(realpathSync(abs)!==abs||!lstatSync(abs).isDirectory()||lstatSync(abs).isSymbolicLink())return null}
   const graph=buildExactSourceModuleGraph(temp.root,manifest,signal),exact=graph&&sourceFunctionById(graph,e.id)
   if(!exact||exact.path!==e.path||exact.blob!==e.blob||exact.start!==e.start||exact.end!==e.end||exact.sha256!==e.beforeSha256)return null
   const orig=readFileSync(join(temp.root,e.path)),text=orig.toString('utf8')
   if(blob(orig)!==e.blob||!Buffer.from(text).equals(orig)||e.end>text.length||sha(text.slice(e.start,e.end))!==e.beforeSha256||text.slice(e.start,e.end)===e.replacement)return null
   const patched=Buffer.from(text.slice(0,e.start)+e.replacement+text.slice(e.end)),importerBlob=blob(patched)
   if(patched.length>512000||sourceSizeIssueForText(f.path,null,f.content)||sourceSizeIssueForText(e.path,text,patched.toString('utf8')))return null
   const lock=readFileSync(join(temp.root,'package-lock.json'));if(!lock.equals(readFileSync(join(dirname(deps),'package-lock.json'))))return null
   const pkg=JSON.parse(lock.toString('utf8')),compiler=JSON.parse(readFileSync(join(deps,'typescript/package.json'),'utf8')),tsc=realpathSync(join(deps,'typescript/bin/tsc'))
   if(pkg.packages?.['node_modules/typescript']?.version!==compiler.version||compiler.bin?.tsc!=='./bin/tsc'||!tsc.startsWith(realpathSync(deps)+'/')||!lstatSync(tsc).isFile())return null
   writeFileSync(join(temp.root,f.path),newBytes,{flag:'wx',mode:0o644})
   writeFileSync(join(temp.root,e.path),patched)
   const files=[...manifest.files.map(row=>row.path===e.path?{...row,sha:importerBlob}:row),{path:f.path,sha:f.blob,mode:'100644' as const}].sort((a,b)=>a.path.localeCompare(b.path))
   const candidateManifest={...manifest,files}
   if(!verifyExactLocalSource(temp.root,candidateManifest)||signal.aborted)return null
   const afterGraph=buildExactSourceModuleGraph(temp.root,candidateManifest,signal),newModule=afterGraph?.files.find(row=>row.path===f.path),importer=afterGraph?.files.find(row=>row.path===e.path),beforeImporter=graph!.files.find(row=>row.path===e.path)
   // One self-contained module, one exact import edge; no new package dependencies.
   if(!newModule||newModule.syntax!=='parsed'||newModule.imports.length||newModule.externalImports?.length||newModule.unresolved.length||!importer||!beforeImporter||!importer.imports.includes(f.path)||importer.imports.some(p=>p!==f.path&&!beforeImporter.imports.includes(p))||importer.externalImports?.some(p=>!beforeImporter.externalImports?.includes(p))||importer.unresolved.some(p=>!beforeImporter.unresolved.includes(p)))return null
   const result=await runLocalNoEmit(temp.root,deps,tsc,signal)
   if(!result||signal.aborted||!verifyExactLocalSource(temp.root,candidateManifest))return null
   const parsed=parseSourceCompilerOutput(result.code,result.stdout,result.stderr),current=await readManifest(),reviewAgain=await readApprovedReview()
   if(!parsed||!current||current.revision!==manifest.revision||current.tree!==manifest.tree||sha(JSON.stringify(current))!==baseManifestDigest||!bound(reviewAgain)||signal.aborted)return null
   return {schema:'ourstudio.source-module-creation-compile.v1',revision:c.revision,tree:c.tree,candidateDigest,manifestDigest:sha(JSON.stringify(files)),createdPath:f.path,createdBlob:f.blob,importerPath:e.path,importerBlob,...parsed,outputDigest:sha(result.stdout+'\0'+result.stderr),sourceChanged:false,publishAuthorized:false}
  }catch{return null}finally{temp.close()}
 }
}

/** Separate data-only compiler lane. Requires a real authenticated full native
 * manifest, current owner/Matrix pin and separately approved review port. No route
 * or startup opt-in is implicit; no source or production write authority. */
export function createLocalCuratedGlslMetadataQualifier(deps:string,readManifest:()=>Promise<ExactSourceManifest|null>,readTrustedMatrixPin:()=>Promise<{ownerScope:string;matrixRevision:number;matrixDigest:string}|null>,readApprovedReview:NonNullable<import('../sourceAssemblyFiles.ts').CuratedGlslMetadataContext['readApprovedReview']>,materialize=materializeCanonicalSource){
 return async(raw:unknown,signal:AbortSignal):Promise<import('../sourceAssemblyFiles.ts').CuratedGlslMetadataCompileReceipt|null>=>{
  if(process.platform!=='darwin'||signal.aborted||!raw||typeof raw!=='object'||!Array.isArray((raw as {files?:unknown}).files))return null
  const {prepareCuratedGlslMetadataAssets,verifyReviewedCuratedGlslMetadataAssets,validCuratedGlslMetadataCompileReceipt}=await import('../sourceAssemblyFiles.ts')
  const c=structuredClone(raw) as import('../sourceAssemblyFiles.ts').CuratedGlslMetadataCandidate
  const readState=async()=>{const [m,pin]=await Promise.all([readManifest(),readTrustedMatrixPin()]);if(!m||!pin||signal.aborted)throw Error('Authenticated native source or owner Matrix pin unavailable.');return {...pin,sourceRevision:m.revision,sourceTree:m.tree,files:m.files}}
  const ctx={current:()=>!signal.aborted,signal,readFullSourceState:readState,readApprovedReview}
  try{
   if(!await verifyReviewedCuratedGlslMetadataAssets(c,ctx))return null
   const manifest=await readManifest();if(!manifest||manifest.revision!==c.sourceRevision||manifest.tree!==c.sourceTree||signal.aborted||sha(JSON.stringify([...manifest.files].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)))!==c.baseManifestDigest)return null
   const temp=await materialize(manifest,deps,signal);if(!temp)return null
   try{
    if(!verifyExactLocalSource(temp.root,manifest)||signal.aborted)return null
    const src=join(temp.root,'src'),dir=join(src,'glslStudyData'),{mkdirSync}=await import('node:fs');if(realpathSync(src)!==src||!lstatSync(src).isDirectory()||lstatSync(src).isSymbolicLink())return null
    mkdirSync(dir,{mode:0o700})
    if(realpathSync(dir)!==dir||!lstatSync(dir).isDirectory()||lstatSync(dir).isSymbolicLink())return null
    for(const f of c.files){if(signal.aborted||!f.path.startsWith('src/glslStudyData/')||dirname(join(temp.root,f.path))!==dir)return null;const bytes=Buffer.from(f.content,'utf8');if(sha(f.content)!==f.sha256||blob(bytes)!==f.blob)return null;writeFileSync(join(temp.root,f.path),bytes,{flag:'wx',mode:0o644})}
    const files=[...manifest.files,...c.files.map(f=>({path:f.path,sha:f.blob,mode:f.mode}))].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0),candidateManifest={...manifest,files}
    if(!verifyExactLocalSource(temp.root,candidateManifest)||signal.aborted)return null
    const lock=readFileSync(join(temp.root,'package-lock.json'));if(!lock.equals(readFileSync(join(dirname(deps),'package-lock.json'))))return null
    const pkg=JSON.parse(lock.toString('utf8')),compiler=JSON.parse(readFileSync(join(deps,'typescript/package.json'),'utf8')),tsc=realpathSync(join(deps,'typescript/bin/tsc'))
    if(pkg.packages?.['node_modules/typescript']?.version!==compiler.version||compiler.bin?.tsc!=='./bin/tsc'||!tsc.startsWith(realpathSync(deps)+'/')||!lstatSync(tsc).isFile())return null
    const result=await runLocalNoEmit(temp.root,deps,tsc,signal);if(!result||signal.aborted||!verifyExactLocalSource(temp.root,candidateManifest))return null
    if(!await verifyReviewedCuratedGlslMetadataAssets(c,ctx))return null
    const parsed=parseSourceCompilerOutput(result.code,result.stdout,result.stderr);if(!parsed)return null
    const receipt:import('../sourceAssemblyFiles.ts').CuratedGlslMetadataCompileReceipt={schema:'ourstudio.curated-glsl-metadata-compile.v1',ownerScope:c.ownerScope,candidateDigest:c.candidateDigest,matrixRevision:c.matrixRevision,matrixDigest:c.matrixDigest,sourceRevision:c.sourceRevision,sourceTree:c.sourceTree,baseManifestDigest:c.baseManifestDigest,manifestDigest:sha(JSON.stringify(files)),createdManifestDigest:sha(JSON.stringify(c.files.map(f=>[f.path,f.blob,f.sha256,f.mode]))),createdFiles:81,...parsed,outputDigest:sha(result.stdout+'\0'+result.stderr),sourceChanged:false,indexReachable:false,publishAuthorized:false}
    return await validCuratedGlslMetadataCompileReceipt(receipt,c)?receipt:null
   }finally{temp.close()}
  }catch{return null}
 }
}
