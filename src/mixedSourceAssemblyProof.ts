import {canonicalJson,sha256} from './releaseProtocol'
import {verifySourceLeafGraphBinding,sourceLeafOperationIntent} from './sourceLeafGraphOperationReceipt'
import {verifyGraphOperationReceipt} from './graphOperationReceipt'
import {verifyComponentModelEvidence} from './runNeoComponentModel'
import {newModuleIdentity,validNewModuleCandidate} from './sourceModuleCreation'
import {gitSourceBlob} from './browserSystemSource'
import {admitGraphExecutionClosure} from './graphExecutionAdmission'
import {EMPTY_MATRIX_DRAFT} from './matrixGraphDraft'
import {readSourceAssemblyFiles} from './sourceAssemblyFiles'
import {sourceFunctionById,type SourceModuleGraph} from './sourceModuleGraph'
import {componentModelPathOccupied} from './componentModelSynthesis'
import type {MixedSourceAssembly,MixedSourceScope} from './mixedSourceAssembly'
/** The authorized browser independently verifies the current private Matrix and
 * site scope. Native receives only exact approved child artifact receipts, not
 * private draft contents. Reconstruct canonical atomic contracts and bytes. */
export async function verifyMixedSourceProof(owner:string,assembly:MixedSourceAssembly,graph:SourceModuleGraph,ports:MixedSourceScope['sourcePorts'],signal:AbortSignal){
 try{
 const {digest,...body}=assembly,s=assembly.input.source,m=assembly.input.module,b=s.binding,mb=m.binding,c=m.candidate,synthesis=m.synthesis,ownerScope=await sha256(owner)
 if(!owner||signal.aborted||Object.keys(assembly).sort().join(',')!=='compileAuthorized,created,digest,files,input,matrixDigest,matrixRevision,ownerScope,publishAuthorized,schema,sourceRevision,sourceTree,status'||assembly.schema!=='ourstudio.mixed-source-assembly.v1'||Object.keys(assembly.input).sort().join(',')!=='module,schema,source'||Object.keys(s).sort().join(',')!=='before,binding,candidate'||Object.keys(m).sort().join(',')!=='before,binding,candidate,candidateDigest,synthesis,workers'||assembly.input.schema!=='ourstudio.mixed-source-assembly-input.v1'||assembly.status!=='candidate-verified-not-compiled'||assembly.compileAuthorized!==false||assembly.publishAuthorized!==false||digest!==await sha256(canonicalJson(body))||ownerScope!==assembly.ownerScope||!b||s.repairBinding||s.candidateRepairLink||s.assemblyBinding||!mb||!synthesis||!validNewModuleCandidate(c)||c.ownerScope!==ownerScope||m.candidateDigest!==await sha256(newModuleIdentity(c))||!await verifySourceLeafGraphBinding(owner,s,b)||!await verifyGraphOperationReceipt(m,mb)||!await verifyComponentModelEvidence(c,m.candidateDigest,synthesis,m.workers.map(w=>w.id),m.before))return false
 const workerIds=[b.worker.executionId,synthesis.workerId,...m.workers.map(w=>w.id)],e=s.candidate.edits[0],create=m.workers[0],importer=m.workers[1]
 if(m.workers.length!==2||new Set(workerIds).size!==4||create.digest!==await sha256(JSON.stringify([create.id,'create:'+c.creation.path,await sha256(''),c.creation.sha256]))||importer.digest!==await sha256(JSON.stringify([importer.id,c.importer.id,c.importer.beforeSha256,await sha256(c.importer.replacement)]))||await sha256(c.creation.content)!==c.creation.sha256||await gitSourceBlob(c.creation.content)!==c.creation.blob||s.candidate.edits.length!==1||new Set([e.path,c.importer.path,c.creation.path].map(x=>x.toLowerCase())).size!==3)return false
 if(!Number.isSafeInteger(assembly.matrixRevision)||assembly.matrixRevision<0||!/^[a-f0-9]{64}$/.test(assembly.matrixDigest)||[b,mb].some(x=>x.ownerScope!==ownerScope||x.matrixRevision!==assembly.matrixRevision||x.matrixDigest!==assembly.matrixDigest||x.sourceRevision!==assembly.sourceRevision||x.sourceTree!==assembly.sourceTree)||graph.revision!==assembly.sourceRevision||graph.tree!==assembly.sourceTree)return false
 for(const [leaf,input] of [[b.leaf,sourceLeafOperationIntent(s.candidate)],[mb.leaf,{goal:synthesis.goal,importerId:c.importer.id}]] as const){const a=admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,leaf,new Map([[leaf,input]]));if(!a.admitted||a.requiredIds.length!==1||a.operations.length!==1||a.operations[0].leaf!==leaf)return false}
 for(const edit of [e,c.importer]){const exact=sourceFunctionById(graph,edit.id);if(!exact||exact.path!==edit.path||exact.blob!==edit.blob||exact.start!==edit.start||exact.end!==edit.end||exact.sha256!==edit.beforeSha256)return false}
 const snap=await ports.snapshot(signal);if(snap.revision!==graph.revision||snap.tree!==graph.tree||componentModelPathOccupied(c.creation.path,p=>snap.files.some(f=>f.path.toLowerCase()===p)))return false
 const edits=[e,c.importer].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0),files=await readSourceAssemblyFiles({schema:'ourstudio.source-leaf-candidate.v2',repository:c.repository,ownerScope,revision:c.revision,tree:c.tree,edits},{...s.before,[c.importer.id]:m.before},signal,ports)
 const creation={path:c.creation.path,blob:c.creation.blob,sha256:c.creation.sha256,mode:'100644'}
 return !signal.aborted&&canonicalJson(files)===canonicalJson(assembly.files)&&canonicalJson(creation)===canonicalJson(assembly.created)
 }catch{return false}
}

/** Fixed reviewed GLSL loader lane. Separate from generic component synthesis:
 * only the reviewed two new modules and two exact existing importer leaves. */
const GLSL_LOADER_MODULES={
 'src/glslStudyIndex.ts':'8301b1114602a271993fecf3db850bd29051e87a8978d869a4a58ea59a0eb85a',
 'src/glslStudyPageReader.ts':'546f459e545b97365cf7ca60549a611758f02013e59ff4ffee368d343cdef26a'
} as const
const GLSL_LOADER_IMPORTERS={
 'src/components/NeoSkillLibraryPanel.tsx':{before:'d4e279aa4280d9626e307faa90fae78e6cd183c85fceab6047550ed3ad5b3a3c',after:'272a936beb9f1ad67e63983af43045ff1c703615979923a9774e29bcce4784c8'},
 'src/admin-dojo/planDispatch.ts':{before:'77285a0b7169ed0669736305888daffd0932697da40bf96e031415fad34f3f31',after:'c7ddef480292cda0961da698b19ca9ddf4f3b9c22e626584924c481469c912a1'}
} as const
type GlslDataCandidate=import('./sourceAssemblyFiles').CuratedGlslMetadataCandidate
type GlslDataReceipt=import('./sourceAssemblyFiles').CuratedGlslMetadataCompileReceipt
type GlslLoaderInput={data:GlslDataCandidate;modules:{path:string;content:string}[];importers:import('./dojoSourceLeafPlan').LeafCandidate;before:Record<string,string>}
export type GlslLoaderContext=import('./sourceAssemblyFiles').CuratedGlslMetadataContext&{graph:SourceModuleGraph;sourcePorts:MixedSourceScope['sourcePorts'];readTrustedDataReceipt:(digest:string)=>Promise<unknown>;readApprovedLoaderReview?:()=>Promise<{ownerScope:string;candidateDigest:string;matrixDigest:string;sourceRevision:string;sourceTree:string}|null>}
export type GlslLoaderCandidate={schema:'ourstudio.curated-glsl-loader-candidate.v1';data:GlslDataCandidate;dataReceipt:GlslDataReceipt;modules:{path:string;content:string;sha256:string;blob:string;mode:'100644';expected:'absent'}[];importers:GlslLoaderInput['importers'];before:Record<string,string>;files:import('./sourceAssemblyReceipt').AssemblyFileEvidence[];status:'candidate-verified-not-compiled';sourceChanged:false;indexReachable:false;publishAuthorized:false;digest:string}
const glslLoaderSize=(x:unknown)=>new TextEncoder().encode(JSON.stringify(x)).length
const glslLoaderCompare=(a:string,b:string)=>a<b?-1:a>b?1:0
export async function prepareCuratedGlslLoader(raw:GlslLoaderInput,ctx:GlslLoaderContext):Promise<GlslLoaderCandidate>{
 const check=()=>{if(ctx.signal.aborted||!ctx.current())throw Error('Current owner GLSL loader scope changed.')};check()
 if(!raw||Object.keys(raw).sort().join(',')!=='before,data,importers,modules'||!Array.isArray(raw.modules)||raw.modules.length!==2||glslLoaderSize(raw)>512000)throw Error('Exact bounded two-module GLSL loader proposal required.')
 const input=structuredClone(raw),{data,importers,before}=input,{verifyReviewedCuratedGlslMetadataAssets,validCuratedGlslMetadataCompileReceipt}=await import('./sourceAssemblyFiles'),{validLeafCandidate}=await import('./dojoSourceLeafPlan')
 if(!await verifyReviewedCuratedGlslMetadataAssets(data,ctx))throw Error('Current exact approved GLSL metadata bundle unavailable.')
 const receipt=await ctx.readTrustedDataReceipt(data.candidateDigest),state=await ctx.readFullSourceState();check()
 const manifest=[...state.files,...data.files.map(f=>({path:f.path,sha:f.blob,mode:f.mode}))].sort((a,b)=>glslLoaderCompare(a.path,b.path))
 if(!await validCuratedGlslMetadataCompileReceipt(receipt,data)||!(receipt as GlslDataReceipt).status|| (receipt as GlslDataReceipt).status!=='clean'||(receipt as GlslDataReceipt).manifestDigest!==await sha256(JSON.stringify(manifest)))throw Error('Exact independently compiled data candidate receipt required.')
 if(!validLeafCandidate(importers)||importers.schema!=='ourstudio.source-leaf-candidate.v2'||importers.edits.length!==2||importers.ownerScope!==data.ownerScope||importers.revision!==data.sourceRevision||importers.tree!==data.sourceTree||ctx.graph.revision!==data.sourceRevision||ctx.graph.tree!==data.sourceTree||!before||Object.keys(before).length!==2)throw Error('Exact protected loader importer source scope changed.')
 const modules:GlslLoaderCandidate['modules']=[]
 for(const f of input.modules){if(!f||Object.keys(f).sort().join(',')!=='content,path'||!Object.prototype.hasOwnProperty.call(GLSL_LOADER_MODULES,f.path)||typeof f.content!=='string'||!f.content.trim()||new TextEncoder().encode(f.content).byteLength>16000||f.content.includes('\0')||await sha256(f.content)!==GLSL_LOADER_MODULES[f.path as keyof typeof GLSL_LOADER_MODULES]||state.files.some(v=>{const a=v.path.toLowerCase(),b=f.path.toLowerCase();return a===b||a.startsWith(b+'/')||b.startsWith(a+'/')}))throw Error('Unreviewed or occupied GLSL loader module.')
  modules.push({...f,sha256:await sha256(f.content),blob:await gitSourceBlob(f.content),expected:'absent',mode:'100644'})
 }
 if(new Set(modules.map(f=>f.path)).size!==2)throw Error('Duplicate GLSL loader module.')
 for(const e of importers.edits){const pin=GLSL_LOADER_IMPORTERS[e.path as keyof typeof GLSL_LOADER_IMPORTERS],exact=sourceFunctionById(ctx.graph,e.id)
  if(!pin||!exact||exact.path!==e.path||exact.blob!==e.blob||exact.start!==e.start||exact.end!==e.end||exact.sha256!==e.beforeSha256||e.beforeSha256!==pin.before||await sha256(e.replacement)!==pin.after||typeof before[e.id]!=='string'||await sha256(before[e.id])!==pin.before)throw Error('Unreviewed exact loader importer leaf.')
 }
 if(new Set(importers.edits.map(e=>e.path)).size!==2)throw Error('Both distinct loader importers required.')
 const files=await readSourceAssemblyFiles(importers,before,ctx.signal,ctx.sourcePorts)
 check();if(!await verifyReviewedCuratedGlslMetadataAssets(data,ctx)||JSON.stringify(await ctx.readTrustedDataReceipt(data.candidateDigest))!==JSON.stringify(receipt))throw Error('GLSL metadata or source review changed.')
 const body:Omit<GlslLoaderCandidate,'digest'>={schema:'ourstudio.curated-glsl-loader-candidate.v1',data,dataReceipt:receipt as GlslDataReceipt,modules:modules.sort((a,b)=>glslLoaderCompare(a.path,b.path)),importers,before,files,status:'candidate-verified-not-compiled',sourceChanged:false,indexReachable:false,publishAuthorized:false}
 if(glslLoaderSize(body)>512000)throw Error('Exact loader candidate exceeds bounded transport.')
 return {...body,digest:await sha256(canonicalJson(body))}
}
export async function verifyReviewedCuratedGlslLoader(candidate:GlslLoaderCandidate,ctx:GlslLoaderContext){
 try{if(!ctx.readApprovedLoaderReview)return false;const exact=await prepareCuratedGlslLoader({data:candidate.data,modules:candidate.modules.map(m=>({path:m.path,content:m.content})),importers:candidate.importers,before:candidate.before},ctx);if(canonicalJson(exact)!==canonicalJson(candidate))return false;const review=await ctx.readApprovedLoaderReview();return ctx.current()&&!ctx.signal.aborted&&!!review&&review.ownerScope===candidate.data.ownerScope&&review.candidateDigest===candidate.digest&&review.matrixDigest===candidate.data.matrixDigest&&review.sourceRevision===candidate.data.sourceRevision&&review.sourceTree===candidate.data.sourceTree}catch{return false}
}
export type GlslLoaderCompileReceipt={schema:'ourstudio.curated-glsl-loader-compile.v1';candidateDigest:string;dataCandidateDigest:string;ownerScope:string;matrixRevision:number;matrixDigest:string;sourceRevision:string;sourceTree:string;manifestDigest:string;workerDigest:string;createdFiles:83;status:'clean'|'diagnostics';total:number;diagnostics:import('./dojoSourceLeafPlan').LeafCompileReceipt['diagnostics'];outputDigest:string;sourceChanged:false;indexReachable:false;publishAuthorized:false;productionBuild?:import('./dojoSourceLeafPlan').CandidateProductionBuild}
export async function validCuratedGlslLoaderCompileReceipt(raw:unknown,c:GlslLoaderCandidate){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;const r=raw as GlslLoaderCompileReceipt,{validCandidateProductionBuild}=await import('./dojoSourceLeafPlan'),hex=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
 return Object.keys(r).sort().join(',')===(r.productionBuild?'candidateDigest,createdFiles,dataCandidateDigest,diagnostics,indexReachable,manifestDigest,matrixDigest,matrixRevision,outputDigest,ownerScope,productionBuild,publishAuthorized,schema,sourceChanged,sourceRevision,sourceTree,status,total,workerDigest':'candidateDigest,createdFiles,dataCandidateDigest,diagnostics,indexReachable,manifestDigest,matrixDigest,matrixRevision,outputDigest,ownerScope,publishAuthorized,schema,sourceChanged,sourceRevision,sourceTree,status,total,workerDigest')&&r.schema==='ourstudio.curated-glsl-loader-compile.v1'&&r.candidateDigest===c.digest&&r.dataCandidateDigest===c.data.candidateDigest&&r.ownerScope===c.data.ownerScope&&r.matrixRevision===c.data.matrixRevision&&r.matrixDigest===c.data.matrixDigest&&r.sourceRevision===c.data.sourceRevision&&r.sourceTree===c.data.sourceTree&&[r.manifestDigest,r.workerDigest,r.outputDigest].every(hex)&&r.createdFiles===83&&r.sourceChanged===false&&r.indexReachable===false&&r.publishAuthorized===false&&Number.isSafeInteger(r.total)&&r.total>=0&&r.total<=10000&&r.status===(r.total===0?'clean':'diagnostics')&&Array.isArray(r.diagnostics)&&r.diagnostics.length===Math.min(r.total,12)&&r.diagnostics.every(d=>d&&typeof d.path==='string'&&Number.isSafeInteger(d.line)&&Number.isSafeInteger(d.column)&&Number.isSafeInteger(d.code))&&(!r.productionBuild||validCandidateProductionBuild(r.productionBuild,r))
}

import {REVIEWED_INK_ARTIFACT_MODULE_MANIFEST,REVIEWED_ARTIFACT_CONTROLLER_PINS,REVIEWED_ARTIFACT_CONTROLLER_IMPORTS} from "./sourceAssemblyFiles"
export {REVIEWED_INK_ARTIFACT_MODULE_MANIFEST,REVIEWED_ARTIFACT_CONTROLLER_IMPORTS}


/** Explicit reviewed module package creation follows the same exact-source
 * approval boundary as the curated loader, but is not its fixed 83-file lane. */
type ArtifactPackageInput={modules:{path:string;content:string}[];importers:import('./dojoSourceLeafPlan').LeafCandidate;before:Record<string,string>}
type ArtifactSourceState={ownerScope:string;matrixRevision:number;matrixDigest:string;sourceRevision:string;sourceTree:string;files:{path:string;sha:string;mode:string}[]}
type ArtifactControllerPin={id:string;path:string;beforeSha256:string;afterSha256:string}
export type ReviewedArtifactModuleContext={current:()=>boolean;signal:AbortSignal;readFullSourceState:()=>Promise<ArtifactSourceState>;graph:SourceModuleGraph;sourcePorts:MixedSourceScope['sourcePorts'];readApprovedArtifactReview?:()=>Promise<{ownerScope:string;candidateDigest:string;matrixDigest:string;sourceRevision:string;sourceTree:string;packageManifestDigest:string}|null>}
export type ReviewedArtifactModuleCandidate={schema:'ourstudio.reviewed-artifact-module-candidate.v1';packageId:string;packageManifestDigest:string;ownerScope:string;matrixRevision:number;matrixDigest:string;sourceRevision:string;sourceTree:string;baseManifestDigest:string;modules:{path:string;content:string;sha256:string;blob:string;mode:'100644';expected:'absent'}[];importers:ArtifactPackageInput['importers'];before:Record<string,string>;files:import('./sourceAssemblyReceipt').AssemblyFileEvidence[];status:'candidate-verified-not-compiled';sourceChanged:false;executionAuthorized:false;compileAuthorized:false;publishAuthorized:false;digest:string}
const artifactHex=(x:unknown,n:number)=>typeof x==='string'&&x.length===n&&/^[a-f0-9]+$/.test(x)
const artifactSize=(x:unknown)=>new TextEncoder().encode(JSON.stringify(x)).length
const artifactFold=(p:string)=>p.normalize('NFC').toLowerCase()
const artifactSame=(a:unknown,b:unknown)=>canonicalJson(a)===canonicalJson(b)
const artifactPath=(p:string)=>typeof p==='string'&&p.length<256&&/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(p)&&p.split('/').every(x=>x!=='.'&&x!=='..'&&x!=='node_modules')
const artifactSort=<T extends {path:string}>(rows:T[])=>rows.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)
function artifactState(s:ArtifactSourceState){
 if(!artifactHex(s.ownerScope,64)||!Number.isSafeInteger(s.matrixRevision)||s.matrixRevision<0||!artifactHex(s.matrixDigest,64)||!artifactHex(s.sourceRevision,40)||!artifactHex(s.sourceTree,40)||!Array.isArray(s.files)||!s.files.length||s.files.length>2919||s.files.some(f=>!artifactPath(f.path)||!artifactHex(f.sha,40)||!['100644','100755'].includes(f.mode))||new Set(s.files.map(f=>artifactFold(f.path))).size!==s.files.length)throw Error('Exact complete current owner/source manifest required.')
 return {...structuredClone(s),files:artifactSort(structuredClone(s.files))}
}
export async function prepareReviewedArtifactModulePackage(raw:ArtifactPackageInput,ctx:ReviewedArtifactModuleContext):Promise<ReviewedArtifactModuleCandidate>{
 const check=()=>{if(ctx.signal.aborted||!ctx.current())throw Error('Artifact owner/Matrix approval scope changed.')};check()
 if(!raw||Object.keys(raw).sort().join(',')!=='before,importers,modules'||!Array.isArray(raw.modules)||raw.modules.length!==3||artifactSize(raw)>192000)throw Error('Exact bounded three-module reviewed package required.')
 const registry=REVIEWED_INK_ARTIFACT_MODULE_MANIFEST,{manifestDigest,...registryBody}=registry
 if(await sha256(canonicalJson(registryBody))!==manifestDigest)throw Error('Reviewed artifact registry integrity changed.')
 const input=structuredClone(raw),initial=artifactState(await ctx.readFullSourceState()),{importers,before}=input,{validLeafCandidate}=await import('./dojoSourceLeafPlan');check()
 if(!ctx.graph.complete||ctx.graph.revision!==initial.sourceRevision||ctx.graph.tree!==initial.sourceTree||ctx.graph.manifestFileCount!==initial.files.length||!validLeafCandidate(importers)||importers.schema!=='ourstudio.source-leaf-candidate.v2'||importers.ownerScope!==initial.ownerScope||importers.revision!==initial.sourceRevision||importers.tree!==initial.sourceTree||!before||Object.keys(before).length!==importers.edits.length||importers.edits.length!==REVIEWED_ARTIFACT_CONTROLLER_PINS.length)throw Error('Exact current source graph and reviewed controller source leaves required.')
 for(const dep of registry.existingDependencies){const row=initial.files.find(f=>f.path===dep.path);if(!row||row.sha!==dep.blob||row.mode!==dep.mode)throw Error('Reviewed artifact source dependency changed: '+dep.path)}
 const modules:ReviewedArtifactModuleCandidate['modules']=[]
 for(const m of input.modules){
  const known=registry.modules.find(x=>x.path===m?.path)
  if(!m||Object.keys(m).sort().join(',')!=='content,path'||!known||typeof m.content!=='string'||!m.content.trim()||m.content.includes('\0')||new TextEncoder().encode(m.content).length!==known.bytes||known.bytes>16000||await sha256(m.content)!==known.sha256||await gitSourceBlob(m.content)!==known.blob||initial.files.some(f=>{const a=artifactFold(f.path),b=artifactFold(m.path);return a===b||a.startsWith(b+'/')||b.startsWith(a+'/')}))throw Error('Unreviewed or occupied artifact module.')
  modules.push({...m,sha256:known.sha256,blob:known.blob,mode:'100644',expected:'absent'})
 }
 if(new Set(modules.map(m=>m.path)).size!==3)throw Error('Exact three distinct artifact modules required.')
 for(const e of importers.edits){
  const pin:ArtifactControllerPin|undefined=REVIEWED_ARTIFACT_CONTROLLER_PINS.find(p=>p.id===e.id),exact=sourceFunctionById(ctx.graph,e.id)
  if(!pin||!exact||exact.path!==e.path||exact.blob!==e.blob||exact.start!==e.start||exact.end!==e.end||exact.sha256!==e.beforeSha256||pin.path!==e.path||pin.beforeSha256!==e.beforeSha256||await sha256(e.replacement)!==pin.afterSha256||typeof before[e.id]!=='string'||await sha256(before[e.id])!==e.beforeSha256)throw Error('Exact reviewed controller leaf differs.')
 }
 const files=await readSourceAssemblyFiles(importers,before,ctx.signal,ctx.sourcePorts);check()
 if(!artifactSame(initial,artifactState(await ctx.readFullSourceState())))throw Error('Owner, Matrix, or source changed during artifact package review.')
 const {files:baseFiles,...scope}=initial,body:Omit<ReviewedArtifactModuleCandidate,'digest'>={schema:'ourstudio.reviewed-artifact-module-candidate.v1',packageId:registry.packageId,packageManifestDigest:manifestDigest,...scope,baseManifestDigest:await sha256(JSON.stringify(baseFiles)),modules:artifactSort(modules),importers,before,files:artifactSort(files),status:'candidate-verified-not-compiled',sourceChanged:false,executionAuthorized:false,compileAuthorized:false,publishAuthorized:false}
 if(artifactSize(body)>192000)throw Error('Bounded reviewed artifact package transport exceeded.')
 return {...body,digest:await sha256(canonicalJson(body))}
}
export async function verifyReviewedArtifactModulePackage(c:ReviewedArtifactModuleCandidate,ctx:ReviewedArtifactModuleContext){
 try{
  if(!ctx.readApprovedArtifactReview)return false
  const exact=await prepareReviewedArtifactModulePackage({modules:c.modules.map(m=>({path:m.path,content:m.content})),importers:c.importers,before:c.before},ctx)
  if(!artifactSame(exact,c))return false
  const review=await ctx.readApprovedArtifactReview()
  return ctx.current()&&!ctx.signal.aborted&&!!review&&review.ownerScope===c.ownerScope&&review.candidateDigest===c.digest&&review.matrixDigest===c.matrixDigest&&review.sourceRevision===c.sourceRevision&&review.sourceTree===c.sourceTree&&review.packageManifestDigest===c.packageManifestDigest
 }catch{return false}
}
export type ReviewedArtifactModuleCompileReceipt={schema:'ourstudio.reviewed-artifact-module-compile.v1';candidateDigest:string;packageManifestDigest:string;ownerScope:string;matrixRevision:number;matrixDigest:string;sourceRevision:string;sourceTree:string;manifestDigest:string;workerDigest:string;createdFiles:3;status:'clean'|'diagnostics';total:number;diagnostics:import('./dojoSourceLeafPlan').LeafCompileReceipt['diagnostics'];outputDigest:string;sourceChanged:false;executionAuthorized:false;publishAuthorized:false;productionBuild?:import('./dojoSourceLeafPlan').CandidateProductionBuild}
export async function validReviewedArtifactModuleCompileReceipt(raw:unknown,c:ReviewedArtifactModuleCandidate){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return false
 const r=raw as ReviewedArtifactModuleCompileReceipt,{validCandidateProductionBuild}=await import('./dojoSourceLeafPlan')
 const keys='candidateDigest,createdFiles,diagnostics,executionAuthorized,manifestDigest,matrixDigest,matrixRevision,outputDigest,ownerScope,packageManifestDigest,publishAuthorized,schema,sourceChanged,sourceRevision,sourceTree,status,total,workerDigest'
 return Object.keys(r).sort().join(',')===(r.productionBuild?(keys+',productionBuild').split(',').sort().join(','):keys)&&r.schema==='ourstudio.reviewed-artifact-module-compile.v1'&&r.candidateDigest===c.digest&&r.packageManifestDigest===c.packageManifestDigest&&r.ownerScope===c.ownerScope&&r.matrixRevision===c.matrixRevision&&r.matrixDigest===c.matrixDigest&&r.sourceRevision===c.sourceRevision&&r.sourceTree===c.sourceTree&&[r.manifestDigest,r.workerDigest,r.outputDigest].every(x=>artifactHex(x,64))&&r.createdFiles===3&&r.sourceChanged===false&&r.executionAuthorized===false&&r.publishAuthorized===false&&Number.isSafeInteger(r.total)&&r.total>=0&&r.total<=10000&&r.status===(r.total===0?'clean':'diagnostics')&&Array.isArray(r.diagnostics)&&r.diagnostics.length===Math.min(r.total,12)&&r.diagnostics.every(d=>d&&typeof d.path==='string'&&Number.isSafeInteger(d.line)&&Number.isSafeInteger(d.column)&&Number.isSafeInteger(d.code))&&(!r.productionBuild||validCandidateProductionBuild(r.productionBuild,r))
}
