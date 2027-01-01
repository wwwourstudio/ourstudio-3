import type {openProjectGraphStore} from './store'
import type {ProjectGraphDraft} from './draft'
import {canonicalJson,sha256} from '../releaseProtocol'
import {validSiteColorOperation,type SiteColorOperation,type SavedSiteDescriptor,type SiteOperationRequest} from './site-operation-contract'
type Store=Awaited<ReturnType<typeof openProjectGraphStore>>
type NaturalRequest=Extract<SiteOperationRequest,{kind:'site-operation-plan'}>
export type SiteOperationReview={scopeDigest:string;draftDigest:string;digest:string;input:SiteColorOperation}
const reviewDigest=(scope:string,draft:string,input:SiteColorOperation)=>sha256(canonicalJson(['ourstudio.site-operation-review.v1',scope,draft,input]))
export async function proposeSiteOperationReview(intent:NaturalRequest,store:Store,draft:ProjectGraphDraft,site:SavedSiteDescriptor,current:()=>boolean,projectName:string){
 if(!intent.color)return {message:'What exact six-digit hex color should I use? For example: Make the hero headline color #123456. No worker assigned.'}
 const entries=await store.listSiteOperations(site,current)
 if(!current())throw Error('Site operation scope changed.')
 const matches=entries.filter(x=>intent.target==='text'||x.label.toLowerCase()==='hero '+intent.target)
 if(matches.length!==1)return {message:matches.length>1?'Which text should change: hero headline or hero subtitle? Send the exact target and color. No worker assigned.':'No unique qualified rendered '+intent.target+' leaf for the current saved page. No worker assigned.'}
 const {label,...binding}=matches[0],input:SiteColorOperation={...binding,color:intent.color}
 if(input.graphRevision!==draft.revision||input.projectId!==draft.identity.projectId||!validSiteColorOperation(input))throw Error('Current project graph changed. Request a new review.')
 const scopeDigest=draft.identity.scopeDigest,draftDigest=await sha256(canonicalJson(draft)),digest=await reviewDigest(scopeDigest,draftDigest,input)
 const review={scopeDigest,draftDigest,digest,input}
 return {review,message:'Review site candidate for '+projectName+': '+label+' → '+input.color+' (rendered leaf '+input.leafId+', saved site version '+input.siteVersion+', graph revision '+input.graphRevision+'). Neo will verify this exact candidate and retain its receipt; the website, source and providers will not change. To approve this candidate operation, send Approve site operation '+digest}
}
export async function admitSiteOperationReview(review:SiteOperationReview|null,draft:ProjectGraphDraft,digest:string,store:Store,site:SavedSiteDescriptor,current:()=>boolean){
 if(!review||review.scopeDigest!==draft.identity.scopeDigest||review.input.projectId!==draft.identity.projectId||review.input.graphRevision!==draft.revision||review.input.siteVersion!==site.index||review.digest!==digest||await sha256(canonicalJson(draft))!==review.draftDigest||await reviewDigest(review.scopeDigest,review.draftDigest,review.input)!==digest)throw Error('Reviewed site operation is unavailable or stale for this project. Request a new review.')
 const entries=await store.listSiteOperations(site,current)
 if(!current()||!entries.some(({label:_,...binding})=>canonicalJson({...binding,color:review.input.color})===canonicalJson(review.input)))throw Error('Reviewed site operation no longer matches the exact saved rendered leaf. Request a new review.')
 return structuredClone(review.input)
}
