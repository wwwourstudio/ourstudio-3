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

/** Fixed curated data+loader candidate: actual independently reviewed data receipt,
 * four verified Neo source artifacts, full current source/owner Matrix and explicit
 * new-loader review. No route is implicitly configured; no publication. */
export function createLocalCuratedGlslLoaderCompiler(deps:string,readManifest:()=>Promise<ExactSourceManifest|null>,readTrustedMatrixPin:()=>Promise<{ownerScope:string;matrixRevision:number;matrixDigest:string}|null>,readDataReview:NonNullable<import('../sourceAssemblyFiles.ts').CuratedGlslMetadataContext['readApprovedReview']>,readTrustedDataReceipt:(digest:string)=>Promise<unknown>,readLoaderReview:NonNullable<import('../mixedSourceAssemblyProof.ts').GlslLoaderContext['readApprovedLoaderReview']>,materialize=materializeCanonicalSource){
 return async(raw:import('../mixedSourceAssemblyProof.ts').GlslLoaderCandidate,workers:import('../runDojoModuleCreation.ts').GlslLoaderWorkerReceipt[],signal:AbortSignal):Promise<import('../mixedSourceAssemblyProof.ts').GlslLoaderCompileReceipt|null>=>{
  if(process.platform!=='darwin'||signal.aborted||!raw||Buffer.byteLength(JSON.stringify(raw))>512000)return null
  const c=structuredClone(raw),workerRows=structuredClone(workers),manifest=await readManifest();if(!manifest||manifest.revision!==c.data?.sourceRevision||manifest.tree!==c.data?.sourceTree)return null
  const {verifyReviewedCuratedGlslLoader,validCuratedGlslLoaderCompileReceipt}=await import('../mixedSourceAssemblyProof.ts'),{verifyCuratedGlslLoaderWorkers}=await import('../runDojoModuleCreation.ts')
  if(!await verifyCuratedGlslLoaderWorkers(c,workerRows))return null
  const temp=await materialize(manifest,deps,signal);if(!temp)return null
  try{
   if(!verifyExactLocalSource(temp.root,manifest)||signal.aborted)return null
   const graph=buildExactSourceModuleGraph(temp.root,manifest,signal);if(!graph)return null
   const sourcePorts:MixedSourceScope['sourcePorts']={snapshot:async()=>({revision:manifest.revision,tree:manifest.tree,files:manifest.files.map(f=>({path:f.path,blob:f.sha}))}),file:async(s,p)=>{const f=manifest.files.find(v=>v.path===p);if(!f||s.revision!==manifest.revision||s.tree!==manifest.tree)throw Error('Exact loader source missing.');const b=readFileSync(join(temp.root,p)),text=b.toString('utf8');if(blob(b)!==f.sha||!Buffer.from(text).equals(b))throw Error('Exact source bytes changed.');return {schema:'ourstudio.protected-source-file.v1',path:p,revision:s.revision,tree:s.tree,blob:f.sha,text}}}
   const readFullSourceState=async()=>{const [m,p]=await Promise.all([readManifest(),readTrustedMatrixPin()]);if(!m||!p||signal.aborted)throw Error('Current native owner Matrix unavailable.');return {...p,sourceRevision:m.revision,sourceTree:m.tree,files:m.files}}
   const ctx={current:()=>!signal.aborted,signal,readFullSourceState,readApprovedReview:readDataReview,readTrustedDataReceipt,readApprovedLoaderReview:readLoaderReview,graph,sourcePorts}
   if(!await verifyReviewedCuratedGlslLoader(c,ctx))return null
   const src=join(temp.root,'src'),dir=join(src,'glslStudyData'),{mkdirSync}=await import('node:fs');if(realpathSync(src)!==src||!lstatSync(src).isDirectory()||lstatSync(src).isSymbolicLink())return null
   const lock=readFileSync(join(temp.root,'package-lock.json'));if(!lock.equals(readFileSync(join(dirname(deps),'package-lock.json'))))return null
   const pkg=JSON.parse(lock.toString('utf8')),compiler=JSON.parse(readFileSync(join(deps,'typescript/package.json'),'utf8')),tsc=realpathSync(join(deps,'typescript/bin/tsc'))
   if(pkg.packages?.['node_modules/typescript']?.version!==compiler.version||compiler.bin?.tsc!=='./bin/tsc'||!tsc.startsWith(realpathSync(deps)+'/')||!lstatSync(tsc).isFile())return null
   const frozenState=sha(JSON.stringify(await readFullSourceState())),changed=new Map<string,string>();mkdirSync(dir,{mode:0o700});if(realpathSync(dir)!==dir||lstatSync(dir).isSymbolicLink())return null
   for(const f of [...c.data.files,...c.modules]){const data=f.path.startsWith('src/glslStudyData/'),absolute=join(temp.root,f.path),bytes=Buffer.from(f.content);if(signal.aborted||dirname(absolute)!==(data?dir:src)||sha(f.content)!==f.sha256||blob(bytes)!==f.blob||!data&&sourceSizeIssueForText(f.path,null,f.content))return null;writeFileSync(absolute,bytes,{flag:'wx',mode:0o644})}
   for(const e of c.importers.edits){const ev=c.files.find(f=>f.path===e.path),text=readFileSync(join(temp.root,e.path),'utf8'),candidate=text.slice(0,e.start)+e.replacement+text.slice(e.end);if(!ev||sha(text.slice(e.start,e.end))!==e.beforeSha256||sha(candidate)!==ev.afterSha256||blob(Buffer.from(candidate))!==ev.afterBlob||sourceSizeIssueForText(e.path,text,candidate))return null;writeFileSync(join(temp.root,e.path),candidate);changed.set(e.path,ev.afterBlob)}
   const files=[...manifest.files.map(f=>changed.has(f.path)?{...f,sha:changed.get(f.path)!}:f),...[...c.data.files,...c.modules].map(f=>({path:f.path,sha:f.blob,mode:f.mode}))].sort(cmp),candidateManifest={...manifest,files}
   if(!verifyExactLocalSource(temp.root,candidateManifest)||signal.aborted)return null
   const after=buildExactSourceModuleGraph(temp.root,candidateManifest,signal);if(!after)return null
   const core=after.files.find(f=>f.path==='src/glslStudyIndex.ts'),page=after.files.find(f=>f.path==='src/glslStudyPageReader.ts')
   if(!core||!page||core.syntax!=='parsed'||page.syntax!=='parsed'||core.unresolved.length||page.unresolved.length||core.externalImports?.length||page.externalImports?.length||core.imports.some(p=>p!=='src/axiomSiteInstance.ts')||page.imports.join()!=='src/glslStudyIndex.ts')return null
   for(const e of c.importers.edits){const old=graph.files.find(f=>f.path===e.path),now=after.files.find(f=>f.path===e.path),allow=e.path==='src/components/NeoSkillLibraryPanel.tsx'?['src/glslStudyPageReader.ts','src/glslStudyIndex.ts']:['src/glslStudyIndex.ts','src/glslStudyPageReader.ts','src/firebaseOwnerAdminGraph.ts','src/matrixGraphDraftStore.ts','src/axiomSiteInstance.ts'];if(!old||!now||now.syntax!=='parsed'||!now.imports.includes('src/glslStudyPageReader.ts')||now.imports.some(p=>!old.imports.includes(p)&&!allow.includes(p))||now.externalImports?.some(p=>!old.externalImports?.includes(p))||now.unresolved.some(p=>!old.unresolved.includes(p)))return null}
   const result=await runLocalNoEmit(temp.root,deps,tsc,signal);if(!result||signal.aborted||!verifyExactLocalSource(temp.root,candidateManifest))return null
   const parsed=parseSourceCompilerOutput(result.code,result.stdout,result.stderr);if(!parsed)return null
   const receipt:import('../mixedSourceAssemblyProof.ts').GlslLoaderCompileReceipt={schema:'ourstudio.curated-glsl-loader-compile.v1',candidateDigest:c.digest,dataCandidateDigest:c.data.candidateDigest,ownerScope:c.data.ownerScope,matrixRevision:c.data.matrixRevision,matrixDigest:c.data.matrixDigest,sourceRevision:manifest.revision,sourceTree:manifest.tree,manifestDigest:sha(JSON.stringify(files)),workerDigest:sha(JSON.stringify(workerRows)),createdFiles:83,...parsed,outputDigest:sha(result.stdout+'\0'+result.stderr),sourceChanged:false,indexReachable:false,publishAuthorized:false}
   if(!await validCuratedGlslLoaderCompileReceipt(receipt,c))return null
   const build=receipt.status==='clean'?await import('./isolatedSourceChecks.ts').then(m=>m.runConfinedCandidateBuild(temp.root,deps,candidateManifest,c,receipt,signal)):null
   const review=await readLoaderReview(),dataReview=await readDataReview(),dataReceipt=await readTrustedDataReceipt(c.data.candidateDigest)
   if(signal.aborted||sha(JSON.stringify(await readFullSourceState()))!==frozenState||!verifyExactLocalSource(temp.root,candidateManifest)||review?.candidateDigest!==c.digest||review.ownerScope!==c.data.ownerScope||review.matrixDigest!==c.data.matrixDigest||review.sourceRevision!==manifest.revision||review.sourceTree!==manifest.tree||dataReview?.candidateDigest!==c.data.candidateDigest||dataReview.ownerScope!==c.data.ownerScope||dataReview.matrixDigest!==c.data.matrixDigest||dataReview.sourceRevision!==manifest.revision||dataReview.sourceTree!==manifest.tree||JSON.stringify(dataReceipt)!==JSON.stringify(c.dataReceipt))return null
   const output={...receipt,...(build?{productionBuild:build}:{})}
   return await validCuratedGlslLoaderCompileReceipt(output,c)?output:null
  }catch{return null}finally{temp.close()}
 }
}


/** Current approved artifact package compiler, distinct from fixed loader83.
 * Candidate never modifies live source, controls GPU, or publishes. */
export function createLocalReviewedArtifactModuleCompiler(deps:string,readManifest:()=>Promise<ExactSourceManifest|null>,readTrustedMatrixPin:()=>Promise<{ownerScope:string;matrixRevision:number;matrixDigest:string}|null>,readReview:NonNullable<import('../mixedSourceAssemblyProof.ts').ReviewedArtifactModuleContext['readApprovedArtifactReview']>,materialize=materializeCanonicalSource){
 return async(raw:import('../mixedSourceAssemblyProof.ts').ReviewedArtifactModuleCandidate,workers:import('../runDojoModuleCreation.ts').GlslLoaderWorkerReceipt[],signal:AbortSignal):Promise<import('../mixedSourceAssemblyProof.ts').ReviewedArtifactModuleCompileReceipt|null>=>{
  if(process.platform!=='darwin'||signal.aborted||!raw||Buffer.byteLength(JSON.stringify(raw))>192000)return null
  const c=structuredClone(raw),workerRows=structuredClone(workers),manifest=await readManifest();if(!manifest||manifest.revision!==c.sourceRevision||manifest.tree!==c.sourceTree)return null
  const {REVIEWED_INK_ARTIFACT_MODULE_MANIFEST:registry,verifyReviewedArtifactModulePackage,validReviewedArtifactModuleCompileReceipt,REVIEWED_ARTIFACT_CONTROLLER_IMPORTS}=await import('../mixedSourceAssemblyProof.ts'),{verifyReviewedArtifactPackageWorkers}=await import('../runDojoModuleCreation.ts')
  if(!await verifyReviewedArtifactPackageWorkers(c,workerRows))return null
  const temp=await materialize(manifest,deps,signal);if(!temp)return null
  try{
   if(!verifyExactLocalSource(temp.root,manifest)||signal.aborted)return null
   const graph=buildExactSourceModuleGraph(temp.root,manifest,signal);if(!graph?.complete)return null
   const sourcePorts:MixedSourceScope['sourcePorts']={snapshot:async()=>({revision:manifest.revision,tree:manifest.tree,files:manifest.files.map(f=>({path:f.path,blob:f.sha}))}),file:async(s,p)=>{const f=manifest.files.find(v=>v.path===p);if(!f||s.revision!==manifest.revision||s.tree!==manifest.tree)throw Error('Exact reviewed controller source missing.');const b=readFileSync(join(temp.root,p)),text=b.toString('utf8');if(blob(b)!==f.sha||!Buffer.from(text).equals(b))throw Error('Exact source bytes changed.');return {schema:'ourstudio.protected-source-file.v1',path:p,revision:s.revision,tree:s.tree,blob:f.sha,text}}}
   const readFullSourceState=async()=>{const [m,p]=await Promise.all([readManifest(),readTrustedMatrixPin()]);if(!m||!p||signal.aborted)throw Error('Current native owner Matrix unavailable.');return {...p,sourceRevision:m.revision,sourceTree:m.tree,files:m.files}}
   const ctx={current:()=>!signal.aborted,signal,readFullSourceState,readApprovedArtifactReview:readReview,graph,sourcePorts}
   if(!await verifyReviewedArtifactModulePackage(c,ctx))return null
   const src=join(temp.root,'src');if(realpathSync(src)!==src||!lstatSync(src).isDirectory()||lstatSync(src).isSymbolicLink())return null
   const lock=readFileSync(join(temp.root,'package-lock.json'));if(!lock.equals(readFileSync(join(dirname(deps),'package-lock.json'))))return null
   const pkg=JSON.parse(lock.toString('utf8')),compiler=JSON.parse(readFileSync(join(deps,'typescript/package.json'),'utf8')),tsc=realpathSync(join(deps,'typescript/bin/tsc'))
   if(pkg.packages?.['node_modules/typescript']?.version!==compiler.version||compiler.bin?.tsc!=='./bin/tsc'||!tsc.startsWith(realpathSync(deps)+'/')||!lstatSync(tsc).isFile())return null
   for(const f of registry.existingDependencies){const b=readFileSync(join(temp.root,f.path));if(b.length!==f.bytes||blob(b)!==f.blob||sha(b.toString('utf8'))!==f.sha256)return null}
   const frozenState=sha(JSON.stringify(await readFullSourceState())),changed=new Map<string,string>()
   for(const f of c.modules){const path=join(temp.root,f.path),bytes=Buffer.from(f.content);if(signal.aborted||dirname(path)!==src||sha(f.content)!==f.sha256||blob(bytes)!==f.blob||sourceSizeIssueForText(f.path,null,f.content))return null;writeFileSync(path,bytes,{flag:'wx',mode:0o644})}
   for(const path of new Set(c.importers.edits.map(e=>e.path))){
    const absolute=join(temp.root,path),stat=lstatSync(absolute),before=readFileSync(absolute,'utf8'),ev=c.files.find(f=>f.path===path)
    if(!stat.isFile()||stat.isSymbolicLink()||realpathSync(absolute)!==absolute||!ev||blob(Buffer.from(before))!==ev.beforeBlob)return null
    let candidate=before
    for(const e of c.importers.edits.filter(e=>e.path===path).sort((a,b)=>b.start-a.start)){if(sha(before.slice(e.start,e.end))!==e.beforeSha256)return null;candidate=candidate.slice(0,e.start)+e.replacement+candidate.slice(e.end)}
    if(sha(candidate)!==ev.afterSha256||blob(Buffer.from(candidate))!==ev.afterBlob||sourceSizeIssueForText(path,before,candidate))return null
    writeFileSync(absolute,candidate);changed.set(path,ev.afterBlob)
   }
   const files=[...manifest.files.map(f=>changed.has(f.path)?{...f,sha:changed.get(f.path)!}:f),...c.modules.map(f=>({path:f.path,sha:f.blob,mode:f.mode}))].sort(cmp),candidateManifest={...manifest,files}
   if(!verifyExactLocalSource(temp.root,candidateManifest)||signal.aborted)return null
   const after=buildExactSourceModuleGraph(temp.root,candidateManifest,signal);if(!after?.complete)return null
   for(const f of registry.modules){
    const row=after.files.find(x=>x.path===f.path),source=readFileSync(join(temp.root,f.path),'utf8')
    const rawImports=[...source.matchAll(/import\(\s*['"]\.\/([^'"]+\.json)\?raw['"]\s*\)/g)].map(m=>'src/'+m[1]).sort()
    const literalImports=[...new Set([...source.matchAll(/(?:from\s+|import\(\s*)['"]\.\/([^'"?]+)['"]/g)].map(m=>'src/'+m[1]+'.ts'))].sort()
    // Native inventory records runtime dependencies; type-only/ordinary static
    // literals can be absent from its graph. Exact source pin plus full explicit
    // literal allowlist separately retains those references.
    if(!row||row.syntax!=='parsed'||row.unresolved.length||row.externalImports?.length||row.imports.some(p=>!f.sourceImports.includes(p as never))||JSON.stringify(literalImports)!==JSON.stringify([...f.sourceImports].sort())||JSON.stringify(rawImports)!==JSON.stringify([...f.rawImports].sort()))return null
   }
   for(const path of changed.keys()){
    const old=graph.files.find(f=>f.path===path),now=after.files.find(f=>f.path===path),allowed=REVIEWED_ARTIFACT_CONTROLLER_IMPORTS.find(f=>f.path===path)
    if(!old||!now||now.syntax!=='parsed'||now.imports.some(p=>!old.imports.includes(p)&&!allowed?.added.includes(p))||allowed?.added.some(p=>!now.imports.includes(p))||now.externalImports?.some(p=>!old.externalImports?.includes(p))||now.unresolved.some(p=>!old.unresolved.includes(p)))return null
   }
   const addedIncoming=after.files.filter(f=>!registry.modules.some(m=>m.path===f.path)&&f.imports.some(p=>registry.modules.some(m=>m.path===p))).map(f=>f.path).sort()
   if(JSON.stringify(addedIncoming)!==JSON.stringify([...registry.allowedIncomingFrom].sort()))return null
   const result=await runLocalNoEmit(temp.root,deps,tsc,signal);if(!result||signal.aborted||!verifyExactLocalSource(temp.root,candidateManifest))return null
   const parsed=parseSourceCompilerOutput(result.code,result.stdout,result.stderr);if(!parsed)return null
   const receipt:import('../mixedSourceAssemblyProof.ts').ReviewedArtifactModuleCompileReceipt={schema:'ourstudio.reviewed-artifact-module-compile.v1',candidateDigest:c.digest,packageManifestDigest:c.packageManifestDigest,ownerScope:c.ownerScope,matrixRevision:c.matrixRevision,matrixDigest:c.matrixDigest,sourceRevision:c.sourceRevision,sourceTree:c.sourceTree,manifestDigest:sha(JSON.stringify(files)),workerDigest:sha(JSON.stringify(workerRows)),createdFiles:3,...parsed,outputDigest:sha(result.stdout+'\0'+result.stderr),sourceChanged:false,executionAuthorized:false,publishAuthorized:false}
   if(!await validReviewedArtifactModuleCompileReceipt(receipt,c))return null
   const build=receipt.status==='clean'?await import('./isolatedSourceChecks.ts').then(m=>m.runConfinedCandidateBuild(temp.root,deps,candidateManifest,c,receipt,signal)):null
   const approval=await readReview()
   if(signal.aborted||sha(JSON.stringify(await readFullSourceState()))!==frozenState||!verifyExactLocalSource(temp.root,candidateManifest)||approval?.candidateDigest!==c.digest||approval.ownerScope!==c.ownerScope||approval.matrixDigest!==c.matrixDigest||approval.sourceRevision!==c.sourceRevision||approval.sourceTree!==c.sourceTree||approval.packageManifestDigest!==c.packageManifestDigest)return null
   const output={...receipt,...(build?{productionBuild:build}:{})}
   return await validReviewedArtifactModuleCompileReceipt(output,c)?output:null
  }catch{return null}finally{temp.close()}
 }
}
