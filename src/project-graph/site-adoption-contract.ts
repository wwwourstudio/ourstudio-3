import type {ProjectGraphIdentity} from './identity'
import type {Site,Version} from '../builderData'
import type {SiteOperationReceipt,SavedSiteDescriptor} from './site-operation-contract'
import {validSiteOperationReceipt,verifyStoredSiteOperationReceipt} from './site-operation-contract'
import {canonicalJson,sha256} from '../releaseProtocol'
export type SiteAdoptionReceipt={kind:'neo-site-color-adoption-authorized';candidate:SiteOperationReceipt;targetVersion:number;candidateSiteCanonicalDigest:string;receiptDigest:string}
export type SiteAdoptionState={ownerUid:string;projectId:string;index:number;version:Version;nextIndex:number}
export type SiteAdoptionPort={read:()=>SiteAdoptionState|null;commit:(expected:SiteAdoptionState,site:Site,label:string,leafId:string)=>SavedSiteDescriptor|null}
export const adoptionVersionLabel=(receipt:SiteAdoptionReceipt)=>'Adopted verified site color · '+receipt.receiptDigest
export function validSiteAdoptionReceipt(value:unknown,identity:ProjectGraphIdentity,revision:number):value is SiteAdoptionReceipt{
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const v=value as SiteAdoptionReceipt
 return Object.keys(v).sort().join(',')==='candidate,candidateSiteCanonicalDigest,kind,receiptDigest,targetVersion'&&v.kind==='neo-site-color-adoption-authorized'&&validSiteOperationReceipt(v.candidate,identity,revision-1)&&Number.isSafeInteger(v.targetVersion)&&v.targetVersion>v.candidate.request.siteVersion&&[v.receiptDigest,v.candidateSiteCanonicalDigest].every(s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s))
}
export async function sealSiteAdoptionReceipt(body:Omit<SiteAdoptionReceipt,'receiptDigest'>):Promise<SiteAdoptionReceipt>{return {...body,receiptDigest:await sha256(canonicalJson(body))}}
export async function verifySiteAdoptionReceipt(value:unknown,identity:ProjectGraphIdentity,revision:number){
 if(!validSiteAdoptionReceipt(value,identity,revision)||!await verifyStoredSiteOperationReceipt(value.candidate,identity,revision-1))return false
 const {receiptDigest,...body}=value
 return await sha256(canonicalJson(body))===receiptDigest
}
