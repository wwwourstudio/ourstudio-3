import type {ProjectGraphIdentity} from './identity'
import type {StyleEdit} from '../localStyleEdit'
import {canonicalJson,sha256} from '../releaseProtocol'
export const SITE_COLOR_OPERATION='axiom.site.hero-text-color.v1' as const
export type SiteColorOperation={operation:typeof SITE_COLOR_OPERATION;projectId:string;graphRevision:number;siteVersion:number;siteVersionDigest:string;leafId:string;color:string}
export type SiteOperationRequest={kind:'site-operation-list'}|{kind:'site-operation-run';input:SiteColorOperation}|{kind:'site-operation-invalid'}|{kind:'site-operation-plan';target:'headline'|'subtitle'|'text';color:string|null}|{kind:'site-operation-approve';digest:string}|{kind:'site-operation-adopt';digest:string}
export type SavedSiteDescriptor={index:number;version:import('../builderData').Version}
const hash=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v)
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const color=(v:unknown):v is string=>typeof v==='string'&&/^#[a-f0-9]{6}$/.test(v)
const integer=(v:unknown):v is number=>Number.isSafeInteger(v)&&Number(v)>=0
export function validSiteColorOperation(x:unknown):x is SiteColorOperation{
 return obj(x)&&Object.keys(x).sort().join(',')==='color,graphRevision,leafId,operation,projectId,siteVersion,siteVersionDigest'&&x.operation===SITE_COLOR_OPERATION&&typeof x.projectId==='string'&&/^proj-[a-z0-9-]{4,80}$/.test(x.projectId)&&integer(x.graphRevision)&&integer(x.siteVersion)&&hash(x.siteVersionDigest)&&typeof x.leafId==='string'&&/^leaf-[a-zA-Z0-9_-]{1,160}$/.test(x.leafId)&&color(x.color)
}
export function parseSiteOperationRequest(text:string):SiteOperationRequest|null{
 const s=text.trim().replace(/^dojo[,!:]\s*/i,'')
 if(/^show site graph operations$/i.test(s))return {kind:'site-operation-list'}
 const adoption=s.match(/^adopt site candidate\s+([a-f0-9]{64})$/i)
 if(adoption)return {kind:'site-operation-adopt',digest:adoption[1].toLowerCase()}
 if(/^adopt site candidate\b/i.test(s))return {kind:'site-operation-invalid'}
 const approval=s.match(/^approve site operation\s+([a-f0-9]{64})$/i)
 if(approval)return {kind:'site-operation-approve',digest:approval[1].toLowerCase()}
 if(/^approve site operation\b/i.test(s))return {kind:'site-operation-invalid'}
 const natural=s.match(/^(?:please\s+)?(?:make|change|set|update)\s+(?:the\s+)?hero\s+(headline|title|subtitle|text)\s+colou?r(?:\s+(?:to|as|be))?(?:\s+([\s\S]*))?$/i)
 if(natural){const label=natural[1].toLowerCase(),value=natural[2]?.trim().toLowerCase();return {kind:'site-operation-plan',target:label==='title'?'headline':label as 'headline'|'subtitle'|'text',color:color(value)?value:null}}
 const m=s.match(/^run site graph operation:\s*([\s\S]+)$/i)
 if(!m)return /^run site graph operation\b/i.test(s)?{kind:'site-operation-invalid'}:null
 try{if(new TextEncoder().encode(m[1]).length>2048)throw Error();const input:unknown=JSON.parse(m[1]);return validSiteColorOperation(input)?{kind:'site-operation-run',input}:{kind:'site-operation-invalid'}}catch{return {kind:'site-operation-invalid'}}
}
type Notes={node:string;receipt:string}[]
export type SiteOperationReceipt={kind:'neo-site-color-candidate';scopeDigest:string;cloudRevision:string;request:SiteColorOperation;edit:StyleEdit;baseSiteDigest:string;candidateSiteDigest:string;requestId:string;resultDigest:string;graphDigest:string;scopeReceiptDigest:string;notes:Notes;receiptDigest:string}
const noteNames=['scope','literal-color','neo-style','independent-render-check']
function validNotes(v:unknown):v is Notes{return Array.isArray(v)&&v.length===4&&v.every((n,i)=>obj(n)&&Object.keys(n).sort().join(',')==='node,receipt'&&n.node===noteNames[i]&&hash(n.receipt))}
export function validSiteOperationReceipt(v:unknown,identity:ProjectGraphIdentity,revision:number):v is SiteOperationReceipt{
 if(!obj(v)||Object.keys(v).sort().join(',')!=='baseSiteDigest,candidateSiteDigest,cloudRevision,edit,graphDigest,kind,notes,receiptDigest,request,requestId,resultDigest,scopeDigest,scopeReceiptDigest'||v.kind!=='neo-site-color-candidate'||v.scopeDigest!==identity.scopeDigest||!validSiteColorOperation(v.request)||v.request.projectId!==identity.projectId||v.request.graphRevision+1!==revision||!obj(v.edit)||Object.keys(v.edit).sort().join(',')!=='id,key,value'||!['hero-title','hero-subtitle'].includes(String(v.edit.id))||v.edit.key!=='color'||v.edit.value!==v.request.color||!uuid(v.requestId)||!validNotes(v.notes))return false
 return [v.cloudRevision,v.baseSiteDigest,v.candidateSiteDigest,v.graphDigest,v.scopeReceiptDigest,v.resultDigest,v.receiptDigest].every(hash)&&v.baseSiteDigest!==v.candidateSiteDigest
}
export async function sealSiteOperationReceipt(body:Omit<SiteOperationReceipt,'receiptDigest'>):Promise<SiteOperationReceipt>{return {...body,receiptDigest:await sha256(canonicalJson(body))}}
export async function verifyStoredSiteOperationReceipt(value:unknown,identity:ProjectGraphIdentity,revision:number){
 if(!validSiteOperationReceipt(value,identity,revision))return false
 const {receiptDigest,...body}=value
 return await sha256(canonicalJson(body))===receiptDigest
}
