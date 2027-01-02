import {withLocalMatrixLease} from './localMatrixPolicy'
import {runDisposableNeoWorker} from './neoWorkerPool'
import {verifyTutorialReference,type TutorialReferenceReceipt} from './neoTutorialReference'
import {sha256,canonicalJson} from './releaseProtocol'
import {loadSkillStudyQueue,saveSkillStudyQueue,addSkillReference,retainTutorialReference,tutorialStudyGraph} from './neoSkillStudyQueue'
import {discoverDojoSkill} from './neoSkillClient'
import {composeNeoTechnique,renderNeoTechnique,validNeoTechnique} from './neoTechnique'
import {assets,documentFor,type Site} from './builderData'
import {buildDependencyMap} from './dependencyMap'
import {buildReusableRecipe,recipeApplicationRef} from './neoReusableRecipe'
export const techniqueScope=(owner:string|null,project:string)=>sha256(JSON.stringify([owner?'private:'+owner:'guest',project]))
export function parseTutorialSkillCommand(text:string){
 const m=/^(?:study|learn|add|research) (?:this )?(?:tutorial|skill|reference)(?: from)?\s+(https:\/\/\S+)$/i.exec(text.trim())
 if(m)return {kind:'reference' as const,url:m[1]}
 if(/^(?:add|apply|use) (?:the )?(?:verified )?(?:ghost[ -]trails?(?: technique)?|hero trace)(?: to (?:the )?hero)?[.!]?$/i.test(text.trim()))return {kind:'apply' as const}
 return null
}
export async function intakeTutorialReference(scope:string,raw:string,signal?:AbortSignal){
 const url=new URL(raw)
 if(url.protocol!=='https:'||url.username||url.password||url.port||url.search||url.hash)throw Error('Enter a public HTTPS reference without credentials.')
 let q=await loadSkillStudyQueue(scope,localStorage)
 let jobId:string
 if(url.hostname==='github.com'&&url.pathname.split('/').filter(Boolean).length===2){
  const note=await discoverDojoSkill(url.pathname.replace(/^\/|\/$/g,''),signal);q=await addSkillReference(q,note);jobId='repo:'+note.repository.toLowerCase()+'@'+note.commit
 }else if(url.hostname==='tympanus.net'&&url.pathname.startsWith('/codrops/')){
  const note=await withLocalMatrixLease(async()=>{
   const requestId=crypto.randomUUID()
   const n=await runDisposableNeoWorker<TutorialReferenceReceipt>({createWorker:()=>new Worker(new URL('./neoTutorialReference.worker.ts',import.meta.url),{type:'module',name:'Neo tutorial reference identity'}),requestId,payload:{requestId,url:url.href},deadlineMs:5000,signal,errorMessage:'Tutorial reference identity unavailable.',extractResult:x=>x.result as TutorialReferenceReceipt|undefined})
   if(!await verifyTutorialReference(url.href,n))throw Error('Tutorial reference receipt mismatch.')
   return n
  })
  q=await retainTutorialReference(q,note);jobId=q.jobs.find(j=>j.reference===note.url)!.id
 }else throw Error('Unsupported reference. Use a Codrops tutorial link or a public GitHub repository.')
 if(signal?.aborted)throw Error('Reference intake stopped.')
 saveSkillStudyQueue(q,localStorage)
 const job=q.jobs.find(j=>j.id===jobId)!
 return {job,graph:tutorialStudyGraph(job),sourceRead:false,rightsVerified:false,fullTutorialVerified:false}
}
export async function applyVerifiedHeroTrace(site:Site,pageId:string,scope:string,signal?:AbortSignal){
 const {recipe,reused}=await buildReusableRecipe('ghost-trails',localStorage,signal)
 if(signal?.aborted)throw Error('Original recipe application stopped.')
 const reference=recipeApplicationRef(recipe,scope,reused)
 const candidate=await composeNeoTechnique(site,pageId,recipe.receipt,recipe.result,reference)
 if(!validNeoTechnique(candidate.neoTechnique))throw Error('Technique receipt failed.')
 const previous=buildDependencyMap(site),next=buildDependencyMap(candidate)
 if(next.errorCount>previous.errorCount||next.warningCount>previous.warningCount||next.nodeMap['leaf-neo-hero-trace']?.issues.length!==0)throw Error('Technique graph compile gate failed.')
 const locallyRendered=documentFor({...candidate,activePageId:pageId},assets)
 const beforeRendered=documentFor({...site,activePageId:pageId},assets)
 const expected=renderNeoTechnique(candidate,pageId)
 if(!expected||!locallyRendered.includes(expected)||locallyRendered.split(expected).length!==2)throw Error('Technique renderer gate failed.')
 // Ensure the sole markup change is the original isolated technique. Style
 // declarations are static in both versions. Existing prior trace may be replaced.
 const old=renderNeoTechnique(site,pageId)
 if(locallyRendered.replace(expected,'')!==(old?beforeRendered.replace(old,''):beforeRendered))throw Error('Unrelated renderer changed.')
 return {site:candidate,jobId:await sha256(scope+':recipe:'+recipe.recipeDigest),receipt:recipe.receipt,graph:candidate.neoTechnique.graph,rendererVerified:true as const,reused,recipeDigest:recipe.recipeDigest}
}

export function requestedHeroTraceInBrief(text:string){return /\b(?:with|using|include|add)\s+(?:the\s+)?(?:verified\s+)?(?:ghost[ -]trails?|hero trace)\b/i.test(text)&&!/\b(?:no|without|exclude)\s+(?:ghost[ -]trails?|hero trace)\b/i.test(text)}

/** Read-only handoff for dedicated shader component intent, not a renderer or a
 * general static component leaf. Ports are provided by authenticated trusted
 * controller, never by chat JSON. Prior verifier must replay actual qualified
 * evidence before returning it; a receipt checksum alone is not authority. */
export type ShaderIntentScope={ownerId:string;projectId:string;revision:number}
type ReviewedShaderPin={dependencies:[];renderPasses:1;repository:string;revision:string;path:string;referenceBlob:string;referenceSha256:string;license:'MIT';licenseSha256:string;reviewReceiptDigest:string;normalizedSha256:string}
type ShaderWitness={width:number;height:number;time:number;pixelDigest:string;opaquePixels:number}
export type ShaderQualification={schema:'ourstudio.shader-visual-qualification.v1';scope:ShaderIntentScope;siteDigest:string;sourcePin:ReviewedShaderPin;normalizedSha256:string;controls:number[];witnesses:ShaderWitness[];verifierWitnessDigest:string;receiptDigest:string;localPreviewOnly:true;sourceChanged:false;publishAuthorized:false}
type ShaderSelection={studyId:string;repository:string;revision:string;tree:string;path:string;blob:string;size:number;referenceSha256:string;licenseSha256:string;reviewReceiptDigest:string;normalizedSha256:string;rights:'approved';dependencies:[];renderPasses:1;dependenciesDigest:string}
type ShaderSiteSelection={scope:ShaderIntentScope;siteDigest:string;graphDigest:string;pageId:string;permission:'local-preview';approvedDeviceCompute:true}
export type ShaderIntentRequest={schema:'ourstudio.reviewed-shader-component-request.v1';studyId:string;qualificationDigest:string;componentName:string}
export type TrustedShaderIntentPorts={
 readCurrent:()=>Promise<ShaderSiteSelection|null>
 readReviewedSelection:(studyId:string,site:ShaderSiteSelection,signal:AbortSignal)=>Promise<ShaderSelection|null>
 readVerifiedQualification:(receiptDigest:string,scope:ShaderIntentScope,signal:AbortSignal)=>Promise<ShaderQualification|null>
}
const shaderSha=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const shaderGitSha=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x)
const shaderExact=(x:unknown,keys:string)=>Boolean(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===keys.split(',').sort().join(','))
const shaderSame=(a:unknown,b:unknown)=>canonicalJson(a)===canonicalJson(b)
function validShaderSiteSelection(x:ShaderSiteSelection|null):x is ShaderSiteSelection{
 return !!x&&shaderExact(x,'scope,siteDigest,graphDigest,pageId,permission,approvedDeviceCompute')&&shaderExact(x.scope,'ownerId,projectId,revision')&&/^[A-Za-z0-9_-]{1,128}$/.test(x.scope.ownerId)&&/^[A-Za-z0-9_-]{1,128}$/.test(x.scope.projectId)&&Number.isSafeInteger(x.scope.revision)&&x.scope.revision>=0&&shaderSha(x.siteDigest)&&shaderSha(x.graphDigest)&&/^[A-Za-z0-9_-]{1,128}$/.test(x.pageId)&&x.permission==='local-preview'&&x.approvedDeviceCompute===true
}
function validShaderSelection(s:ShaderSelection|null,studyId:string):s is ShaderSelection{
 return !!s&&shaderExact(s,'studyId,repository,revision,tree,path,blob,size,referenceSha256,licenseSha256,reviewReceiptDigest,normalizedSha256,rights,dependencies,renderPasses,dependenciesDigest')&&s.studyId===studyId&&/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s.repository)&&shaderGitSha(s.revision)&&shaderGitSha(s.tree)&&shaderGitSha(s.blob)&&Number.isSafeInteger(s.size)&&s.size>0&&s.size<=262144&&/^(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+\.glsl$/.test(s.path)&&!s.path.split('/').some(p=>p==='.'||p==='..')&&[s.referenceSha256,s.licenseSha256,s.reviewReceiptDigest,s.normalizedSha256,s.dependenciesDigest].every(shaderSha)&&s.rights==='approved'&&Array.isArray(s.dependencies)&&s.dependencies.length===0&&s.renderPasses===1
}
async function verifyShaderQualificationForIntent(q:ShaderQualification|null,site:ShaderSiteSelection,s:ShaderSelection,digest:string){
 if(!q||!shaderExact(q,'schema,scope,siteDigest,sourcePin,normalizedSha256,controls,witnesses,verifierWitnessDigest,receiptDigest,localPreviewOnly,sourceChanged,publishAuthorized')||q.schema!=='ourstudio.shader-visual-qualification.v1'||q.receiptDigest!==digest||!shaderSame(q.scope,site.scope)||q.siteDigest!==site.siteDigest||q.normalizedSha256!==s.normalizedSha256||q.localPreviewOnly!==true||q.sourceChanged!==false||q.publishAuthorized!==false)return false
 const expected:ReviewedShaderPin={dependencies:[],renderPasses:1,repository:s.repository,revision:s.revision,path:s.path,referenceBlob:s.blob,referenceSha256:s.referenceSha256,license:'MIT',licenseSha256:s.licenseSha256,reviewReceiptDigest:s.reviewReceiptDigest,normalizedSha256:s.normalizedSha256}
 if(!shaderSame(q.sourcePin,expected)||!Array.isArray(q.controls)||q.controls.length!==4||!q.controls.every(x=>Number.isFinite(x)&&x>=-1&&x<=1)||!Array.isArray(q.witnesses)||q.witnesses.length!==2)return false
 for(let i=0;i<2;i++){const w=q.witnesses[i];if(!shaderExact(w,'width,height,time,pixelDigest,opaquePixels')||w.width!==(i?96:64)||w.height!==64||w.time!==i||w.opaquePixels!==w.width*w.height||!shaderSha(w.pixelDigest))return false}
 const {receiptDigest,...body}=q
 return q.verifierWitnessDigest===await sha256(canonicalJson(q.witnesses))&&receiptDigest===await sha256(canonicalJson(body))
}
export async function prepareReviewedShaderComponentIntent(request:ShaderIntentRequest,ports:TrustedShaderIntentPorts,signal:AbortSignal){
 if(signal.aborted||!shaderExact(request,'schema,studyId,qualificationDigest,componentName')||request.schema!=='ourstudio.reviewed-shader-component-request.v1'||typeof request.studyId!=='string'||request.studyId.length>200||!/^glsl-study:[A-Za-z0-9_.:-]+$/.test(request.studyId)||!shaderSha(request.qualificationDigest)||typeof request.componentName!=='string'||!/^[A-Z][A-Za-z0-9]{0,45}$/.test(request.componentName))throw Error('Exact selected reviewed shader intent required.')
 const site=await ports.readCurrent()
 if(!validShaderSiteSelection(site)||signal.aborted)throw Error('Current approved local site preview unavailable.')
 const selected=await ports.readReviewedSelection(request.studyId,site,signal)
 if(!validShaderSelection(selected,request.studyId)||selected.dependenciesDigest!==await sha256(canonicalJson([]))||signal.aborted)throw Error('Exact reviewed shader source and rights unavailable.')
 const q=await ports.readVerifiedQualification(request.qualificationDigest,site.scope,signal)
 if(!await verifyShaderQualificationForIntent(q,site,selected,request.qualificationDigest)||signal.aborted)throw Error('Verified shader qualification does not match the selected site and reviewed study.')
 const freshSite=await ports.readCurrent(),freshSelection=await ports.readReviewedSelection(request.studyId,site,signal)
 if(signal.aborted||!shaderSame(site,freshSite)||!shaderSame(selected,freshSelection)||!q)throw Error('Current site or authorized source selection changed; no intent retained.')
 const body={schema:'ourstudio.reviewed-shader-component-intent.v1' as const,scope:site.scope,siteDigest:site.siteDigest,graphDigest:site.graphDigest,pageId:site.pageId,componentName:request.componentName,studyId:selected.studyId,sourcePin:q.sourcePin,tree:selected.tree,blob:selected.blob,dependenciesDigest:selected.dependenciesDigest,qualificationDigest:q.receiptDigest,controls:q.controls,verifierWitnessDigest:q.verifierWitnessDigest,status:'review-required-renderer-binding-unverified' as const,sourceChanged:false as const,graphChanged:false as const,publishAuthorized:false as const}
 return {...body,intentDigest:await sha256(canonicalJson(body))}
}
