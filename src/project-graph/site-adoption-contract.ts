import type {ProjectGraphIdentity} from './identity'
import type {Site,Version} from '../builderData'
import type {SiteOperationReceipt,SavedSiteDescriptor} from './site-operation-contract'
import {validSiteOperationReceipt,verifyStoredSiteOperationReceipt} from './site-operation-contract'
import {canonicalJson,sha256} from '../releaseProtocol'
export type SiteAdoptionReceipt={kind:'neo-site-color-adoption-authorized'|'neo-site-text-style-adoption-authorized'|'neo-site-structure-adoption-authorized'|'neo-site-blog-adoption-authorized';candidate:SiteOperationReceipt;targetVersion:number;candidateSiteCanonicalDigest:string;receiptDigest:string}
export type SiteAdoptionState={ownerUid:string;projectId:string;index:number;version:Version;nextIndex:number}
export type SiteAdoptionPort={read:()=>SiteAdoptionState|null;commit:(expected:SiteAdoptionState,site:Site,label:string,leafId:string)=>SavedSiteDescriptor|null}
export const isSiteAdoptionKind=(k:unknown)=>k==='neo-site-color-adoption-authorized'||k==='neo-site-text-style-adoption-authorized'||k==='neo-site-structure-adoption-authorized'||k==='neo-site-blog-adoption-authorized'
export function isSiteAdoptionReceipt(x:unknown):x is SiteAdoptionReceipt{return !!x&&typeof x==='object'&&isSiteAdoptionKind((x as SiteAdoptionReceipt).kind)}
export const adoptionVersionLabel=(receipt:SiteAdoptionReceipt)=>'Adopted verified site '+(receipt.kind==='neo-site-color-adoption-authorized'?'color':receipt.kind==='neo-site-text-style-adoption-authorized'?'text style':receipt.kind==='neo-site-structure-adoption-authorized'?'structure':'blog feature')+' · '+receipt.receiptDigest
export function validSiteAdoptionReceipt(value:unknown,identity:ProjectGraphIdentity,revision:number):value is SiteAdoptionReceipt{
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const v=value as SiteAdoptionReceipt
 return Object.keys(v).sort().join(',')==='candidate,candidateSiteCanonicalDigest,kind,receiptDigest,targetVersion'&&isSiteAdoptionKind(v.kind)&&validSiteOperationReceipt(v.candidate,identity,revision-1)&&v.kind===(v.candidate.kind==='neo-site-color-candidate'?'neo-site-color-adoption-authorized':v.candidate.kind==='neo-site-text-style-candidate'?'neo-site-text-style-adoption-authorized':v.candidate.kind==='neo-site-structure-candidate'?'neo-site-structure-adoption-authorized':'neo-site-blog-adoption-authorized')&&Number.isSafeInteger(v.targetVersion)&&v.targetVersion>v.candidate.request.siteVersion&&[v.receiptDigest,v.candidateSiteCanonicalDigest].every(s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s))
}
export async function sealSiteAdoptionReceipt(body:Omit<SiteAdoptionReceipt,'receiptDigest'>):Promise<SiteAdoptionReceipt>{return {...body,receiptDigest:await sha256(canonicalJson(body))}}
export async function verifySiteAdoptionReceipt(value:unknown,identity:ProjectGraphIdentity,revision:number){
 if(!validSiteAdoptionReceipt(value,identity,revision)||!await verifyStoredSiteOperationReceipt(value.candidate,identity,revision-1))return false
 const {receiptDigest,...body}=value
 return await sha256(canonicalJson(body))===receiptDigest
}
