import type {openProjectGraphStore} from './store'
import type {ProjectGraphDraft} from './draft'
import {isSiteBlogOperation} from './site-blog-contract'
import {isSiteStructureOperation} from './site-structure-contract'
import {canonicalJson,sha256} from '../releaseProtocol'
import {validSiteOperationInput,bindSiteOperationValue,siteOperationParameter,siteOperationValue,SITE_COLOR_OPERATION,SITE_TEXT_STYLE_OPERATION,type SiteOperationInput,type SavedSiteDescriptor,type SiteOperationRequest} from './site-operation-contract'
type Store=Awaited<ReturnType<typeof openProjectGraphStore>>
type NaturalRequest=Extract<SiteOperationRequest,{kind:'site-operation-plan'|'site-operation-plan-style'|'site-operation-plan-structure'|'site-operation-plan-blog'}>
export type SiteOperationReview={scopeDigest:string;draftDigest:string;digest:string;input:SiteOperationInput}
const reviewDigest=(scope:string,draft:string,input:SiteOperationInput)=>sha256(canonicalJson(['ourstudio.site-operation-review.v1',scope,draft,input]))
export async function proposeSiteOperationReview(intent:NaturalRequest,store:Store,draft:ProjectGraphDraft,site:SavedSiteDescriptor,current:()=>boolean,projectName:string){
 if(intent.kind==='site-operation-plan-blog'){
  if(!intent.params)return {message:'Give the exact public blog name, unique route, intro, first article title, category and body. Example: Add a blog named "Field Notes" at /notes with intro "Studio updates" and article "First note" in category "News" saying "Our first update." No worker assigned.'}
  const input=await store.reviewBlogInstall(intent.params,site,current)
  if(!current()||input.graphRevision!==draft.revision||input.projectId!==draft.identity.projectId||!validSiteOperationInput(input))throw Error('Current project graph changed. Request a new review.')
  const scopeDigest=draft.identity.scopeDigest,draftDigest=await sha256(canonicalJson(draft)),digest=await reviewDigest(scopeDigest,draftDigest,input),review={scopeDigest,draftDigest,digest,input}
  return {review,message:'Review site candidate for '+projectName+': add existing Blog module beneath '+input.parentNodeId+' at /'+input.params.slug+'; new page '+input.pageNodeId+'; reader leaf '+input.leafId+'; article leaf '+input.articleNodeId+'. Name: '+input.params.name+'. Intro: '+input.params.intro+'. First article: '+input.params.articleTitle+' · '+input.params.category+' · '+input.params.articleBody+'. No stock media, subscriber or provider connection. Saved site version '+input.siteVersion+', graph revision '+input.graphRevision+'. To approve this candidate operation, send Approve site operation '+digest}
 }
 if(intent.kind==='site-operation-plan-structure'){
  if(!intent.body)return {message:'Give exact approved public contact text in quotation marks. For example: Add a contact section with "Email our studio for inquiries". No worker assigned.'}
  const input=await store.reviewContactSection(intent.body,site,current)
  if(!current()||input.graphRevision!==draft.revision||input.projectId!==draft.identity.projectId||!validSiteOperationInput(input))throw Error('Current project graph changed. Request a new review.')
  const scopeDigest=draft.identity.scopeDigest,draftDigest=await sha256(canonicalJson(draft)),digest=await reviewDigest(scopeDigest,draftDigest,input),review={scopeDigest,draftDigest,digest,input}
  return {review,message:'Review site candidate for '+projectName+': add the existing Contact component beneath '+input.parentNodeId+'; new rendered section '+input.sectionNodeId+' and body leaf '+input.leafId+'; exact owner text "'+input.body+'". No service or form is connected. Saved site version '+input.siteVersion+', graph revision '+input.graphRevision+'. To approve this candidate operation, send Approve site operation '+digest}
 }
 const legacy=intent.kind==='site-operation-plan',value=legacy?intent.color:intent.value
 if(!value)return {message:!legacy&&intent.parameter==='fontSize'?'What exact font size (12–96px) should I use? For example: Make the hero headline font size 32px. No worker assigned.':'What exact six-digit hex color should I use? For example: Make the hero headline color #123456. No worker assigned.'}
 const entries=await store.listSiteOperations(site,current)
 if(!current())throw Error('Site operation scope changed.')
 const rawTarget=intent.target.normalize('NFKC').trim().toLowerCase(),target=rawTarget==='hero title'?'hero headline':rawTarget
 const matches=entries.filter(x=>legacy?x.operation===SITE_COLOR_OPERATION&&(target==='text'||x.label.toLowerCase()==='hero '+target):x.operation===SITE_TEXT_STYLE_OPERATION&&x.parameter===intent.parameter&&(x.label.toLowerCase()===target||x.elementId.toLowerCase()===target||x.leafId.toLowerCase()===target||target==='hero text'&&x.label.toLowerCase().startsWith('hero ')))
 if(matches.length!==1)return {message:matches.length>1?(legacy?'Which text should change: hero headline or hero subtitle?':'Which exact rendered text should change: '+matches.slice(0,8).map(x=>x.label+' ('+x.leafId+')').join(', ')+'?')+' Send the exact target and value. No worker assigned.':'No unique qualified rendered '+intent.target+' leaf for the current saved page. No worker assigned.'}
 const {label}=matches[0],input=bindSiteOperationValue(matches[0],value)
 if(input.graphRevision!==draft.revision||input.projectId!==draft.identity.projectId||!validSiteOperationInput(input))throw Error('Current project graph changed. Request a new review.')
 const scopeDigest=draft.identity.scopeDigest,draftDigest=await sha256(canonicalJson(draft)),digest=await reviewDigest(scopeDigest,draftDigest,input)
 const review={scopeDigest,draftDigest,digest,input}
 return {review,message:'Review site candidate for '+projectName+': '+label+' · '+siteOperationParameter(input)+' → '+siteOperationValue(input)+' (rendered leaf '+input.leafId+', saved site version '+input.siteVersion+', graph revision '+input.graphRevision+'). Neo will verify this exact candidate and retain its receipt; the website, source and providers will not change. To approve this candidate operation, send Approve site operation '+digest}
}
export async function admitSiteOperationReview(review:SiteOperationReview|null,draft:ProjectGraphDraft,digest:string,store:Store,site:SavedSiteDescriptor,current:()=>boolean){
 if(!review||review.scopeDigest!==draft.identity.scopeDigest||review.input.projectId!==draft.identity.projectId||review.input.graphRevision!==draft.revision||review.input.siteVersion!==site.index||review.digest!==digest||await sha256(canonicalJson(draft))!==review.draftDigest||await reviewDigest(review.scopeDigest,review.draftDigest,review.input)!==digest)throw Error('Reviewed site operation is unavailable or stale for this project. Request a new review.')
 if(isSiteBlogOperation(review.input)){
  const binding=await store.reviewBlogInstall(review.input.params,site,current)
  if(!current()||canonicalJson(binding)!==canonicalJson(review.input))throw Error('Reviewed blog route no longer matches the exact saved site. Request a new review.')
  return structuredClone(review.input)
 }
 if(isSiteStructureOperation(review.input)){
  const binding=await store.reviewContactSection(review.input.body,site,current)
  if(!current()||canonicalJson(binding)!==canonicalJson(review.input))throw Error('Reviewed contact placement no longer matches the exact saved page. Request a new review.')
  return structuredClone(review.input)
 }
 const entries=await store.listSiteOperations(site,current)
 if(!current()||!entries.some(binding=>canonicalJson(bindSiteOperationValue(binding,siteOperationValue(review.input)))===canonicalJson(review.input)))throw Error('Reviewed site operation no longer matches the exact saved rendered leaf. Request a new review.')
 return structuredClone(review.input)
}
