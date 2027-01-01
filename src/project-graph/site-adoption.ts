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
