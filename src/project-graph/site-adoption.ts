import {copyDigest,copyScope} from '../localCopyEdit'
import {canonicalJson,sha256} from '../releaseProtocol'
import {privateVersionSnapshotDigest} from '../privateProjectManifest'
import {reconstructBlogInstall} from './site-blog-operation'
import {isSiteBlogOperation} from './site-blog-contract'
import {reconstructContactSection} from './site-structure-operation'
import {isSiteStructureOperation} from './site-structure-contract'
import {exactSavedSite,reconstructSiteColor} from './site-operation'
import {verifyStoredSiteOperationReceipt,type SavedSiteDescriptor,type SiteOperationReceipt} from './site-operation-contract'
import {sealSiteAdoptionReceipt,adoptionVersionLabel,isSiteAdoptionReceipt,type SiteAdoptionPort,type SiteAdoptionState,type SiteAdoptionReceipt} from './site-adoption-contract'
import {assertProjectGraphAccess,type ProjectGraphAccess} from './identity'
import type {openProjectGraphStore} from './store'
import type {Site} from '../builderData'
type Store=Awaited<ReturnType<typeof openProjectGraphStore>>
/** A receipt proves a verified proposal, not permission to edit the draft. Explicit
 * adoption consumes the latest candidate once, before the existing editor commit. */
export async function prepareSiteAdoption(access:ProjectGraphAccess,graphRevision:number,receipt:SiteOperationReceipt,digest:string,selected:SavedSiteDescriptor,targetVersion:number,current:()=>boolean){
 assertProjectGraphAccess(access)
 if(!current()||receipt.receiptDigest!==digest||receipt.cloudRevision!==access.cloudRevision||!await verifyStoredSiteOperationReceipt(receipt,access.identity,graphRevision)||receipt.request.siteVersion!==selected.index||receipt.request.siteVersionDigest!==access.siteVersion?.digest||!Number.isSafeInteger(targetVersion)||targetVersion<=selected.index)throw Error('Exact unconsumed site candidate unavailable or stale. Request a new candidate.')
 const site=structuredClone(await exactSavedSite(access,selected,current)),scope=await copyScope(site,access.identity.projectId,selected.index,access.ownerUid)
 const reconstructed=isSiteBlogOperation(receipt.request)?reconstructBlogInstall(site,receipt.request,selected):isSiteStructureOperation(receipt.request)?reconstructContactSection(site,receipt.request):reconstructSiteColor(site,receipt.request),{candidate,expected}=reconstructed,candidateDigest=await copyDigest(candidate)
 const resultDigest='params' in reconstructed?await copyDigest({scope,params:reconstructed.params,candidateDigest}):'plan' in reconstructed?await copyDigest({scope,plan:reconstructed.plan,candidateDigest}):await copyDigest({scope,edit:expected})
 if(!current()||canonicalJson(expected)!==canonicalJson(receipt.edit)||scope.siteDigest!==receipt.baseSiteDigest||await copyDigest(scope)!==receipt.scopeReceiptDigest||resultDigest!==receipt.resultDigest||candidateDigest!==receipt.candidateSiteDigest||await privateVersionSnapshotDigest(selected.version)!==receipt.request.siteVersionDigest)throw Error('Independent candidate patch or scope digest differs. No draft changed.')
 await access.revalidate();if(!current())throw Error('Site adoption scope changed.')
 return {candidate,receipt:await sealSiteAdoptionReceipt({kind:receipt.kind==='neo-site-color-candidate'?'neo-site-color-adoption-authorized':receipt.kind==='neo-site-text-style-candidate'?'neo-site-text-style-adoption-authorized':receipt.kind==='neo-site-structure-candidate'?'neo-site-structure-adoption-authorized':'neo-site-blog-adoption-authorized',candidate:receipt,targetVersion,candidateSiteCanonicalDigest:await sha256(canonicalJson(candidate))})}
}
const sameState=(a:SiteAdoptionState|null,b:SiteAdoptionState)=>!!a&&a.ownerUid===b.ownerUid&&a.projectId===b.projectId&&a.index===b.index&&a.version===b.version&&a.nextIndex===b.nextIndex
/** Exact editor readback; the same port is used by the real builder and synthetic fixture. */
export function createSiteAdoptionPort(read:SiteAdoptionPort['read'],commit:(site:Site,label:string,leafId:string)=>void):SiteAdoptionPort{
 return {read,commit(expected,site,label,leafId){
  if(!sameState(read(),expected))return null
  commit(site,label,leafId)
  const after=read()
  return after&&after.ownerUid===expected.ownerUid&&after.projectId===expected.projectId&&after.index===expected.nextIndex?{index:after.index,version:after.version}:null
 }}
}
export async function adoptReviewedSiteCandidate(store:Store,digest:string,ownerUid:string,selected:SavedSiteDescriptor,port:SiteAdoptionPort,current:()=>boolean,signal:AbortSignal,onReserved:(saved:Awaited<ReturnType<Store['read']>>)=>void){
 const state=port.read()
 if(!state||state.ownerUid!==ownerUid||state.projectId!==store.identity.projectId||state.index!==selected.index||state.version!==selected.version||state.nextIndex<=state.index)throw Error('Current editor revision is not the exact saved site. No draft changed.')
 const same=()=>current()&&!signal.aborted&&sameState(port.read(),state)
 const {saved,candidate}=await store.authorizeSiteAdoption(digest,selected,state.nextIndex,same,signal)
 onReserved(saved)
 if(!same()||!isSiteAdoptionReceipt(saved.receipt))throw Error('Adoption authorization was consumed, but editor scope changed before commit. No draft changed; prepare a new candidate.')
 const receipt=saved.receipt,label=adoptionVersionLabel(receipt),result=port.commit(state,candidate,label,receipt.candidate.request.leafId)
 if(!result||result.index!==receipt.targetVersion||result.version.label!==label||canonicalJson(result.version.site)!==canonicalJson(candidate))throw Error('Adoption authorization consumed; exact editor readback unavailable. Check the draft before another request.')
 return {receipt,result}
}
export async function readAdoptionDraftEvidence(receipt:SiteAdoptionReceipt,versions:readonly import('../builderData').Version[]){
 const version=versions[receipt.targetVersion]
 return !!version&&version.label===adoptionVersionLabel(receipt)&&await sha256(canonicalJson(version.site))===receipt.candidateSiteCanonicalDigest
}

/** Private selected-page shader graph adoption only. Neither Site source nor
 * published document is changed; the graph receipt carries reviewed preview input. */
import {getActivePage} from '../builderData'
import {buildDependencyMap} from '../dependencyMap'
import {prepareReviewedShaderComponentIntent,type ShaderIntentRequest,type TrustedShaderIntentPorts} from '../neoTechniqueClient'
import {validReviewedShaderInput,validShaderWitnesses,type ReviewedShaderInput} from '../localTutorialReceipt'
import {verifyReviewedShaderQualification,type ReviewedShaderQualification,type ReviewedShaderQualificationPorts} from '../localTutorialClient'
import {validateProjectGraphDraft,type ProjectGraphDraft} from './draft'
import type {ProjectGraphCommand} from './blueprint-types'
import type {ProjectGraphIdentity} from './identity'

type ShaderIntent=Awaited<ReturnType<typeof prepareReviewedShaderComponentIntent>>
type ShaderSelection=NonNullable<Awaited<ReturnType<TrustedShaderIntentPorts['readReviewedSelection']>>>
type ShaderSite=NonNullable<Awaited<ReturnType<TrustedShaderIntentPorts['readCurrent']>>>
export type ReviewedShaderPlacementArtifact={input:ReviewedShaderInput;qualification:ReviewedShaderQualification;selection:ShaderSelection;licenseText:string;thirdPartyNoticesText:string;rightsReview:unknown;attribution:string;classification:'reduced-source-derived-adaptation';originalEquivalent:false}
export type ReviewedShaderPlacementPorts={readArtifact:(studyId:string,scope:ShaderSite,signal:AbortSignal)=>Promise<ReviewedShaderPlacementArtifact|null>;runtime:ReviewedShaderQualificationPorts}
export type ShaderPlacementReview={request:ShaderIntentRequest;intent:ShaderIntent;artifact:ReviewedShaderPlacementArtifact;graphRevision:number;siteVersionDigest:string;command:ProjectGraphCommand;placementKey:string;digest:string}
export type ShaderPlacementReceipt={kind:'reviewed-private-shader-placement';review:ShaderPlacementReview;workerId:string;workerReceiptDigest:string;nodeId:string;graphDigest:string;receiptDigest:string;published:false}
const shaderPlacementHash=(x:unknown)=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const shaderPlacementSame=(a:unknown,b:unknown)=>canonicalJson(a)===canonicalJson(b)
const shaderPlacementKeys=(x:unknown,k:string)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k.split(',').sort().join(',')
const shaderReviewBody=(r:ShaderPlacementReview)=>{const {digest,...body}=r;return body}
const shaderReceiptBody=(r:ShaderPlacementReceipt)=>{const {receiptDigest,...body}=r;return body}
const shaderReviewGrants=new WeakSet<object>()
async function shaderArtifactValid(a:ReviewedShaderPlacementArtifact|null):Promise<boolean>{
 if(!a||!shaderPlacementKeys(a,'input,qualification,selection,licenseText,thirdPartyNoticesText,rightsReview,attribution,classification,originalEquivalent')||!validReviewedShaderInput(a.input)||a.classification!=='reduced-source-derived-adaptation'||a.originalEquivalent!==false||typeof a.licenseText!=='string'||a.licenseText.length>16000||typeof a.thirdPartyNoticesText!=='string'||a.thirdPartyNoticesText.length>64000||typeof a.attribution!=='string'||!a.attribution.trim()||a.attribution.length>1000)return false
 const q=a.qualification,p=a.input.sourcePin
 if(!q||!shaderPlacementKeys(q,'schema,scope,siteDigest,sourcePin,normalizedSha256,controls,witnesses,verifierWitnessDigest,receiptDigest,localPreviewOnly,sourceChanged,publishAuthorized')||q.schema!=='ourstudio.shader-visual-qualification.v1'||!shaderPlacementSame(q.scope,a.input.scope)||q.siteDigest!==a.input.siteDigest||!shaderPlacementSame(q.sourcePin,p)||!shaderPlacementSame(q.controls,a.input.controls)||q.normalizedSha256!==p.normalizedSha256||!validShaderWitnesses(q.witnesses)||q.localPreviewOnly!==true||q.sourceChanged!==false||q.publishAuthorized!==false)return false
 const review=a.rightsReview as {schema:string;repository:string;revision:string;tree:string;reviewReceiptDigest:string;source:{path:string;blob:string;sha256:string;bytes:number;repositoryCompositionAuthor:string};originalLicense:{id:string;sha256:string};thirdPartyNotices:{sha256:string};normalized:{sha256:string;originalEquivalent:boolean;kind:string};rightsReview:string;sourceExecutionAuthorized:boolean;publishAuthorized:boolean}
 if(!review||typeof review!=='object'||review.schema!=='ourstudio.glsl-source-rights-review.v1'||review.rightsReview!=='exact-source-pinned-permissive-license-observed'||review.sourceExecutionAuthorized!==false||review.publishAuthorized!==false||'https://github.com/'+review.repository!==p.repository||review.revision!==p.revision||review.tree!==a.selection.tree||review.source?.path!==p.path||review.source?.blob!==p.referenceBlob||review.source?.sha256!==p.referenceSha256||review.source?.bytes!==a.selection.size||review.originalLicense?.id!=='MIT'||review.originalLicense?.sha256!==p.licenseSha256||review.normalized?.kind!=='reduced-creative-adaptation'||review.normalized?.originalEquivalent!==false||review.normalized?.sha256!==p.normalizedSha256||review.reviewReceiptDigest!==p.reviewReceiptDigest||!a.attribution.includes(review.source.repositoryCompositionAuthor)||await sha256(a.thirdPartyNoticesText)!==review.thirdPartyNotices?.sha256)return false
 const {reviewReceiptDigest,...reviewBody}=review
 if(await sha256(canonicalJson(reviewBody))!==reviewReceiptDigest)return false
 const {receiptDigest,...body}=q
 return shaderPlacementHash(receiptDigest)&&receiptDigest===await sha256(canonicalJson(body))&&q.verifierWitnessDigest===await sha256(canonicalJson(q.witnesses))&&await sha256(a.input.text)===p.normalizedSha256&&await sha256(a.licenseText)===p.licenseSha256
}
function shaderPageCommand(draft:ProjectGraphDraft,site:Site,intent:ShaderIntent,placementKey:string){
 const page=getActivePage(site),pageNode=buildDependencyMap(site).nodeMap['page-'+page.id]
 if(page.moduleId||page.id!==intent.pageId||pageNode?.kind!=='page'||pageNode.pageId!==page.id||site.pages?.filter(p=>p.id===page.id).length!==1)throw Error('Exact selected ordinary rendered page unavailable. No graph changed.')
 const roots=draft.records.filter(r=>r.parent===draft.identity.rootId&&r.label==='Public Pages')
 if(roots.length!==1)throw Error('Initialize the current project graph and select an exact existing page first.')
 const pageMarker='rendered-page-id:'+page.id,componentMarker='shader-placement:'+placementKey,existing=draft.records.filter(r=>r.parent===roots[0].id&&r.checks.includes(pageMarker))
 if(existing.length>1||draft.records.some(r=>r.checks.includes(componentMarker)))throw Error('Existing or ambiguous shader placement. No duplicate graph change.')
 const spec={name:intent.componentName+' · reviewed shader preview',purpose:'Private owner-local reduced shader adaptation; not equivalent to original, not published. Exact reviewed visual evidence and site page only.',inputs:['intent:'+intent.intentDigest,'shader-source:'+intent.sourcePin.normalizedSha256,'page:'+page.id],outputs:['private-shader-preview-placement'],checks:[componentMarker,'placement-revision:'+(draft.revision+1),'qualification:'+intent.qualificationDigest,'rights:'+intent.sourcePin.reviewReceiptDigest,'no-public-renderer','no-provider-effect']}
 if(existing.length===1){
  if(existing[0].checks.includes('rendered-node:'+pageNode.id)!==true||draft.records.some(r=>r.parent===existing[0].id&&r.label.toLowerCase()===spec.name.toLowerCase()))throw Error('Exact page branch changed or component name already exists.')
  return {kind:'create' as const,parent:existing[0].id,spec}
 }
 const name='Rendered page '+page.id
 if(draft.records.some(r=>r.parent===roots[0].id&&r.label.toLowerCase()===name.toLowerCase()))throw Error('Page graph name already exists without exact rendered identity.')
 return {kind:'create' as const,parent:roots[0].id,spec:{name,purpose:'Exact existing rendered page identity for owner-local preview placement. No public source changed.',checks:[pageMarker,'rendered-node:'+pageNode.id],children:[spec]}}
}
export async function prepareReviewedShaderPlacement(access:ProjectGraphAccess,draft:ProjectGraphDraft,descriptor:SavedSiteDescriptor,request:ShaderIntentRequest,ports:ReviewedShaderPlacementPorts,current:()=>boolean,signal:AbortSignal,readDraft:()=>Promise<ProjectGraphDraft>){
 const check=()=>{assertProjectGraphAccess(access);if(!current()||signal.aborted)throw Error('Reviewed shader placement scope changed or cancelled.')}
 check()
 const site=await exactSavedSite(access,descriptor,current),scope={ownerId:access.ownerUid,projectId:access.identity.projectId,revision:descriptor.index},siteDigest=await sha256(canonicalJson(site)),graphDigest=await sha256(canonicalJson(draft)),pageId=getActivePage(site).id
 if(!validateProjectGraphDraft(draft,access.identity))throw Error('Current project graph unavailable.')
 const readCurrent=async():Promise<ShaderSite|null>=>{check();const fresh=await readDraft(),freshSite=await exactSavedSite(access,descriptor,current),r=await ports.runtime.readScope();if(!r||!r.approvedDeviceCompute||r.permission!=='local-preview'||!shaderPlacementSame(r.scope,scope)||r.siteDigest!==siteDigest||await sha256(canonicalJson(freshSite))!==siteDigest||await sha256(canonicalJson(fresh))!==graphDigest)return null;return {scope,siteDigest,graphDigest,pageId,permission:'local-preview',approvedDeviceCompute:true}}
 const initial=await readCurrent();if(!initial)throw Error('Exact owner preview and current graph required.')
 const artifact=await ports.readArtifact(request.studyId,initial,signal)
 if(!artifact||!await shaderArtifactValid(artifact)||artifact.input.siteDigest!==siteDigest||!shaderPlacementSame(artifact.input.scope,scope))throw Error('Exact reviewed shader rights/artifact unavailable.')
 const intent=await prepareReviewedShaderComponentIntent(request,{
  readCurrent,readReviewedSelection:async(id,s,sig)=>{const a=await ports.readArtifact(id,s,sig);return a&&shaderPlacementSame(a,artifact)?a.selection:null},
  readVerifiedQualification:async(d,s,sig)=>d===artifact.qualification.receiptDigest&&shaderPlacementSame(s,scope)&&await verifyReviewedShaderQualification(artifact.input,artifact.qualification,ports.runtime,sig)?artifact.qualification:null
 },signal)
 const placementKey=await sha256(canonicalJson(['ourstudio.private-shader-placement.v1',access.identity.scopeDigest,pageId,intent.componentName,intent.sourcePin.normalizedSha256])),command=shaderPageCommand(draft,site,intent,placementKey),body={request:structuredClone(request),intent,artifact:structuredClone(artifact),graphRevision:draft.revision,siteVersionDigest:access.siteVersion!.digest,command,placementKey}
 check();if(!await readCurrent())throw Error('Current graph changed before placement review.')
 const review={...body,digest:await sha256(canonicalJson(body))}
 shaderReviewGrants.add(review)
 return review
}
export async function revalidateReviewedShaderPlacement(access:ProjectGraphAccess,draft:ProjectGraphDraft,descriptor:SavedSiteDescriptor,review:ShaderPlacementReview,digest:string,ports:ReviewedShaderPlacementPorts,current:()=>boolean,signal:AbortSignal,readDraft:()=>Promise<ProjectGraphDraft>){
 if(!shaderReviewGrants.has(review)||digest!==review.digest||review.graphRevision!==draft.revision||await sha256(canonicalJson(shaderReviewBody(review)))!==digest)throw Error('Explicit exact current shader placement approval required.')
 const next=await prepareReviewedShaderPlacement(access,draft,descriptor,review.request,ports,current,signal,readDraft)
 if(!shaderPlacementSame(next,review))throw Error('Reviewed shader placement no longer matches exact owner, page, source or graph.')
 return next
}
export const isShaderPlacementReceipt=(x:unknown):x is ShaderPlacementReceipt=>!!x&&typeof x==='object'&&(x as ShaderPlacementReceipt).kind==='reviewed-private-shader-placement'
export async function verifyShaderPlacementReceipt(r:unknown,draft:ProjectGraphDraft,identity:ProjectGraphIdentity){
 try{
  if(!isShaderPlacementReceipt(r)||!shaderPlacementKeys(r,'kind,review,workerId,workerReceiptDigest,nodeId,graphDigest,receiptDigest,published')||r.published!==false||!/^neo-[a-f0-9-]{36}$/.test(r.workerId)||![r.workerReceiptDigest,r.graphDigest,r.receiptDigest].every(shaderPlacementHash)||!validateProjectGraphDraft(draft,identity)||r.review.graphRevision+1!==draft.revision||r.review.intent.scope.projectId!==identity.projectId||await sha256(canonicalJson(draft))!==r.graphDigest||await sha256(canonicalJson(shaderReceiptBody(r)))!==r.receiptDigest||await sha256(canonicalJson(shaderReviewBody(r.review)))!==r.review.digest||!await shaderArtifactValid(r.review.artifact))return false
  const {intentDigest,...intentBody}=r.review.intent
  if(await sha256(canonicalJson(intentBody))!==intentDigest||r.review.intent.qualificationDigest!==r.review.artifact.qualification.receiptDigest||!shaderPlacementSame(r.review.intent.sourcePin,r.review.artifact.input.sourcePin)||r.review.intent.sourceChanged!==false||r.review.intent.graphChanged!==false||r.review.intent.publishAuthorized!==false)return false
  const nodes=draft.records.filter(n=>n.checks.includes('shader-placement:'+r.review.placementKey)),node=nodes[0],parent=draft.records.find(n=>n.id===node?.parent)
  return nodes.length===1&&node.id===r.nodeId&&node.checks.includes('placement-revision:'+draft.revision)&&node.checks.includes('qualification:'+r.review.intent.qualificationDigest)&&node.inputs.includes('intent:'+intentDigest)&&!!parent&&parent.checks.includes('rendered-page-id:'+r.review.intent.pageId)&&parent.checks.includes('rendered-node:page-'+r.review.intent.pageId)&&draft.records.some(n=>n.id===parent.parent&&n.parent===identity.rootId&&n.label==='Public Pages')
 }catch{return false}
}
export async function sealShaderPlacementReceipt(review:ShaderPlacementReview,draft:ProjectGraphDraft,workerId:string,workerReceiptDigest:string){
 const nodes=draft.records.filter(n=>n.checks.includes('shader-placement:'+review.placementKey));if(nodes.length!==1)throw Error('Exact proposed shader placement leaf missing.')
 const body={kind:'reviewed-private-shader-placement' as const,review,workerId,workerReceiptDigest,nodeId:nodes[0].id,graphDigest:await sha256(canonicalJson(draft)),published:false as const}
 return {...body,receiptDigest:await sha256(canonicalJson(body))}
}
