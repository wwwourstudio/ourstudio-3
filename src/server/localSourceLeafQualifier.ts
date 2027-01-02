import {proposeCandidateImportRepair} from './candidateImportRepairProposal.ts'
import {createHash} from 'node:crypto'
import {join,dirname} from 'node:path'
import {readFileSync,writeFileSync,realpathSync,lstatSync} from 'node:fs'
import {validLeafCandidate,leafCandidateIdentity,validLeafCompileReceipt,type LeafCandidate,type LeafCompileReceipt} from '../dojoSourceLeafPlan.ts'
import {materializeCanonicalSource,verifyExactLocalSource,parseSourceCompilerOutput,runLocalNoEmit,type ExactSourceManifest} from './localSourceDiagnostics.ts'
import {buildExactSourceModuleGraph} from './sourceModuleGraphReader.ts'
import {sourceFunctionById} from '../sourceModuleGraph.ts'
import {renderConfinedHome} from './confinedHomeSsr.ts'
import {renderConfinedHomeStylesheet} from './confinedHomeStylesheet.ts'
import {validCompiledHomeRequest,sealCompiledHomePreview,type CompiledHomePreviewRequest,type CompiledHomePreview} from '../compiledHomePreviewContract.ts'
import {sourceSizeIssueForText} from './sourceSizePolicy.mjs'
const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
const blob=(b:Buffer)=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
/** No live writes, Git pushes, command selection or candidate execution.
 * Compile the exact graph-edited candidate in the existing confined Mac compiler. */
function createExactLeafQualification(deps:string,readManifest:()=>Promise<ExactSourceManifest|null>,materialize=materializeCanonicalSource){
 return async(candidate:LeafCandidate,signal:AbortSignal,preview?:CompiledHomePreviewRequest):Promise<{receipt:LeafCompileReceipt;preview?:CompiledHomePreview}|null>=>{
  if(process.platform!=='darwin'||!validLeafCandidate(candidate)||signal.aborted)return null
  const manifest=await readManifest();if(!manifest||manifest.revision!==candidate.revision||manifest.tree!==candidate.tree||signal.aborted)return null
  // The normal owner runner lives in an immutable checkout named by its
  // exact Git revision. Use its independently byte-verified local snapshot
  // for a disposable compile; no GitHub fetch or live source write needed.
  const installed=realpathSync(process.cwd())
  let temp:Awaited<ReturnType<typeof materializeCanonicalSource>>=null
  if(materialize===materializeCanonicalSource&&installed.split('/').at(-1)===manifest.revision){
   const fs=await import('node:fs'),os=await import('node:os');let folder:string|undefined
   try{
    if(!verifyExactLocalSource(installed,manifest)||realpathSync(join(installed,'node_modules'))!==realpathSync(deps)||signal.aborted)return null
    folder=realpathSync(fs.mkdtempSync(join(os.tmpdir(),'ourstudio-compiler-local-')))
    const next=join(folder,manifest.revision);fs.mkdirSync(next,{mode:0o700})
    for(const f of manifest.files){if(signal.aborted)throw Error('Exact compile cancelled.');const dest=join(next,f.path);fs.mkdirSync(dirname(dest),{recursive:true,mode:0o700});fs.copyFileSync(join(installed,f.path),dest,fs.constants.COPYFILE_EXCL);fs.chmodSync(dest,f.mode==='100755'?0o755:0o644)}
    fs.symlinkSync(realpathSync(deps),join(next,'node_modules'),'dir')
    if(signal.aborted||!verifyExactLocalSource(next,manifest)||!verifyExactLocalSource(installed,manifest))throw Error('Exact local snapshot changed.')
    const owned=folder;temp={root:next,close:()=>fs.rmSync(owned,{recursive:true,force:true})};folder=undefined
   }catch{if(folder)fs.rmSync(folder,{recursive:true,force:true});return null}
  }else temp=await materialize(manifest,deps,signal)
  if(!temp)return null
  try{
   if(!verifyExactLocalSource(temp.root,manifest))return null
   // Full snapshot hashes remain verified, and whole-project noEmit remains mandatory. Only parse the exact edited files for range admission. The partial graph is never published as the full source inventory.
   const graph=buildExactSourceModuleGraph(temp.root,manifest,signal,[...new Set(candidate.edits.map(e=>e.path))]);if(!graph)return null
   for(const edit of candidate.edits){const exact=sourceFunctionById(graph,edit.id);if(!exact||exact.path!==edit.path||exact.blob!==edit.blob||exact.start!==edit.start||exact.end!==edit.end||exact.sha256!==edit.beforeSha256)return null}
   const lock=readFileSync(join(temp.root,'package-lock.json'));if(!lock.equals(readFileSync(join(dirname(deps),'package-lock.json'))))return null
   const pkg=JSON.parse(lock.toString('utf8')),compiler=JSON.parse(readFileSync(join(deps,'typescript/package.json'),'utf8')),tsc=realpathSync(join(deps,'typescript/bin/tsc'))
   if(pkg.packages?.['node_modules/typescript']?.version!==compiler.version||compiler.bin?.tsc!=='./bin/tsc'||!tsc.startsWith(realpathSync(deps)+'/')||!lstatSync(tsc).isFile())return null
   const baseline=preview?await renderConfinedHome(temp.root,deps,signal):null,baselineStyles=baseline?await renderConfinedHomeStylesheet(temp.root,deps,baseline.markup,signal):null;if(preview&&(!baseline||!baselineStyles||signal.aborted||!verifyExactLocalSource(temp.root,manifest)))return null
   const changed=new Map<string,string>()
   for(const path of new Set(candidate.edits.map(e=>e.path))){
    const source=manifest.files.find(f=>f.path===path);if(!source)return null
    const bytes=readFileSync(join(temp.root,path)),text=bytes.toString('utf8');if(blob(bytes)!==source.sha||!Buffer.from(text).equals(bytes))return null
    let out=text
    for(const edit of candidate.edits.filter(e=>e.path===path).sort((a,b)=>b.start-a.start)){if(edit.blob!==source.sha||edit.end>text.length||sha(text.slice(edit.start,edit.end))!==edit.beforeSha256||text.slice(edit.start,edit.end)===edit.replacement)return null;out=out.slice(0,edit.start)+edit.replacement+out.slice(edit.end)}
    const sizeIssue=sourceSizeIssueForText(path,text,out);if(sizeIssue){console.warn('SOURCE SIZE ERROR '+sizeIssue);return null}
    const after=Buffer.from(out);if(after.length>512000)return null
    writeFileSync(join(temp.root,path),after);changed.set(path,blob(after))
   }
   const candidateManifest={...manifest,files:manifest.files.map(f=>changed.has(f.path)?{...f,sha:changed.get(f.path)!}:f)}
   if(!verifyExactLocalSource(temp.root,candidateManifest)||signal.aborted)return null
   const result=await runLocalNoEmit(temp.root,deps,tsc,signal);if(!result||signal.aborted||!verifyExactLocalSource(temp.root,candidateManifest))return null
   const parsed=parseSourceCompilerOutput(result.code,result.stdout,result.stderr),current=await readManifest();if(!parsed||!current||current.revision!==manifest.revision||current.tree!==manifest.tree||signal.aborted)return null
   const receipt:LeafCompileReceipt={schema:'ourstudio.source-leaf-compile.v1',revision:manifest.revision,tree:manifest.tree,candidateDigest:sha(leafCandidateIdentity(candidate)),...parsed,outputDigest:sha(result.stdout+'\0'+result.stderr),sourceChanged:false}
   if(!validLeafCompileReceipt(receipt))return null
   if(!preview){
    let output=receipt
    if(receipt.status==='clean'){
     const build=await import('./isolatedSourceChecks.ts').then(m=>m.runConfinedCandidateBuild(temp!.root,deps,candidateManifest,candidate,receipt,signal)),latest=await readManifest()
     if(signal.aborted||!latest||latest.revision!==manifest.revision||latest.tree!==manifest.tree||!verifyExactLocalSource(temp.root,candidateManifest))return null
     if(build)output={...receipt,productionBuild:build}
    }
    if(receipt.total===1&&receipt.diagnostics[0]?.repair==='relative-import'){
     const repair=await proposeCandidateImportRepair(temp.root,candidateManifest,candidate,receipt,signal),afterRepair=await readManifest()
     if(signal.aborted||!afterRepair||afterRepair.revision!==manifest.revision||afterRepair.tree!==manifest.tree||!verifyExactLocalSource(temp.root,candidateManifest))return null
     if(repair)output={...receipt,candidateRepair:repair}
    }else if(receipt.total===1&&receipt.diagnostics[0]?.code===2304){
     const proposal=await import('./candidateImportRepairProposal.ts').then(m=>m.proposeCandidateMissingIdentifier(temp!.root,deps,candidateManifest,candidate,receipt,signal)),latest=await readManifest();if(signal.aborted||!latest||latest.revision!==manifest.revision||latest.tree!==manifest.tree||!verifyExactLocalSource(temp.root,candidateManifest))return null
     if(proposal)output={...receipt,candidateMissingIdentifier:proposal}
    }
    return validLeafCompileReceipt(output)?{receipt:output}:null
   }
   if(!baseline||!baselineStyles||receipt.status!=='clean'||receipt.outputDigest!==preview.receipt.outputDigest||receipt.candidateDigest!==preview.receipt.candidateDigest)return null
   const rendered=await renderConfinedHome(temp.root,deps,signal);if(!rendered||rendered.bundler!==baseline.bundler||signal.aborted||!verifyExactLocalSource(temp.root,candidateManifest))return null
   const styles=await renderConfinedHomeStylesheet(temp.root,deps,rendered.markup,signal);if(!styles||styles.inputDigest!==baselineStyles.inputDigest||styles.tailwindVersion!==baselineStyles.tailwindVersion||styles.scannerVersion!==baselineStyles.scannerVersion||signal.aborted||!verifyExactLocalSource(temp.root,candidateManifest))return null
   const latest=await readManifest();if(!latest||latest.revision!==manifest.revision||latest.tree!==manifest.tree||signal.aborted)return null
   return {receipt,preview:await sealCompiledHomePreview(preview,rendered.markup,sha(baseline.markup),rendered.bundler,styles,sha(baselineStyles.css))}
  }catch{return null}finally{temp.close()}
 }
}

/** Same existing confined qualification; no rendering for ordinary compile requests. */
export function createLocalSourceLeafQualifier(deps:string,readManifest:()=>Promise<ExactSourceManifest|null>,materialize=materializeCanonicalSource){const qualify=createExactLeafQualification(deps,readManifest,materialize);return async(candidate:LeafCandidate,signal:AbortSignal)=>(await qualify(candidate,signal))?.receipt??null}
/** Explicit graph-bound clean candidate only, with exact baseline comparison. */
export function createLocalCompiledHomePreview(deps:string,readManifest:()=>Promise<ExactSourceManifest|null>,materialize=materializeCanonicalSource){const qualify=createExactLeafQualification(deps,readManifest,materialize);return async(owner:string,request:CompiledHomePreviewRequest,signal:AbortSignal)=>!signal.aborted&&await validCompiledHomeRequest(owner,request)?(await qualify(request.candidate,signal,request))?.preview??null:null}
