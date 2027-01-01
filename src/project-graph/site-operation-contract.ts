import type {ProjectGraphIdentity} from './identity'
import {validBoundStyleEdit,type StyleEdit} from '../localStyleEdit'
import {canonicalJson,sha256} from '../releaseProtocol'
export const SITE_COLOR_OPERATION='axiom.site.hero-text-color.v1' as const
export type SiteColorOperation={operation:typeof SITE_COLOR_OPERATION;projectId:string;graphRevision:number;siteVersion:number;siteVersionDigest:string;leafId:string;color:string}
export const SITE_TEXT_STYLE_OPERATION='axiom.site.bound-text-style.v1' as const
export type BoundSiteStyleOperation={operation:typeof SITE_TEXT_STYLE_OPERATION;projectId:string;graphRevision:number;siteVersion:number;siteVersionDigest:string;leafId:string;elementId:string;instanceId:string;parameter:StyleEdit['key'];value:string}
export type SiteOperationInput=SiteColorOperation|BoundSiteStyleOperation
export type SiteOperationEntry=(Omit<SiteColorOperation,'color'>|Omit<BoundSiteStyleOperation,'value'>)&{label:string}
export const siteOperationValue=(input:SiteOperationInput)=>input.operation===SITE_COLOR_OPERATION?input.color:input.value
export const siteOperationParameter=(input:SiteOperationInput)=>input.operation===SITE_COLOR_OPERATION?'color':input.parameter
export const isBoundSiteStyle=(input:SiteOperationInput):input is BoundSiteStyleOperation=>input.operation===SITE_TEXT_STYLE_OPERATION
export type SiteOperationRequest={kind:'site-operation-list'}|{kind:'site-operation-run';input:SiteOperationInput}|{kind:'site-operation-invalid'}|{kind:'site-operation-plan';target:'headline'|'subtitle'|'text';color:string|null}|{kind:'site-operation-plan-style';target:string;parameter:StyleEdit['key'];value:string|null}|{kind:'site-operation-approve';digest:string}|{kind:'site-operation-adopt';digest:string}
export type SavedSiteDescriptor={index:number;version:import('../builderData').Version}
const hash=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v)
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const color=(v:unknown):v is string=>typeof v==='string'&&/^#[a-f0-9]{6}$/.test(v)
const integer=(v:unknown):v is number=>Number.isSafeInteger(v)&&Number(v)>=0
export function validSiteColorOperation(x:unknown):x is SiteColorOperation{
 return obj(x)&&Object.keys(x).sort().join(',')==='color,graphRevision,leafId,operation,projectId,siteVersion,siteVersionDigest'&&x.operation===SITE_COLOR_OPERATION&&typeof x.projectId==='string'&&/^proj-[a-z0-9-]{4,80}$/.test(x.projectId)&&integer(x.graphRevision)&&integer(x.siteVersion)&&hash(x.siteVersionDigest)&&typeof x.leafId==='string'&&/^leaf-[a-zA-Z0-9_-]{1,160}$/.test(x.leafId)&&color(x.color)
}
export function validBoundSiteStyleOperation(x:unknown):x is BoundSiteStyleOperation{
 return obj(x)&&Object.keys(x).sort().join(',')==='elementId,graphRevision,instanceId,leafId,operation,parameter,projectId,siteVersion,siteVersionDigest,value'&&x.operation===SITE_TEXT_STYLE_OPERATION&&validSiteColorOperation({operation:SITE_COLOR_OPERATION,projectId:x.projectId,graphRevision:x.graphRevision,siteVersion:x.siteVersion,siteVersionDigest:x.siteVersionDigest,leafId:x.leafId,color:'#000000'})&&typeof x.instanceId==='string'&&x.instanceId.length>0&&x.instanceId.length<=512&&!/[\x00-\x1f\x7f]/.test(x.instanceId)&&validBoundStyleEdit({id:x.elementId,key:x.parameter,value:x.value})
}
export function validSiteOperationInput(x:unknown):x is SiteOperationInput{return validSiteColorOperation(x)||validBoundSiteStyleOperation(x)}
export function bindSiteOperationValue(entry:SiteOperationEntry,value:string):SiteOperationInput{
 const {label:_,...binding}=entry
 return binding.operation===SITE_COLOR_OPERATION?{...binding,color:value}:{...binding,value}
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
 const general=s.match(/^(?:please\s+)?(?:make|change|set|update)\s+(?:the\s+)?(.{1,160}?)\s+(colou?r|font\s+size)(?:\s+(?:to|as|be))?(?:\s+([\s\S]*))?$/i)
 if(general){const parameter=general[2].toLowerCase().startsWith('font')?'fontSize':'color',value=general[3]?.trim().toLowerCase();if(parameter==='color'&&/^(?:headline|title|subtitle)$/i.test(general[1].trim()))return null;return {kind:'site-operation-plan-style',target:general[1].trim(),parameter,value:validBoundStyleEdit({id:'candidate',key:parameter,value})?value!:null}}
 const m=s.match(/^run site graph operation:\s*([\s\S]+)$/i)
 if(!m)return /^run site graph operation\b/i.test(s)?{kind:'site-operation-invalid'}:null
 try{if(new TextEncoder().encode(m[1]).length>2048)throw Error();const input:unknown=JSON.parse(m[1]);return validSiteOperationInput(input)?{kind:'site-operation-run',input}:{kind:'site-operation-invalid'}}catch{return {kind:'site-operation-invalid'}}
}
type Notes={node:string;receipt:string}[]
export type SiteOperationReceipt={kind:'neo-site-color-candidate'|'neo-site-text-style-candidate';scopeDigest:string;cloudRevision:string;request:SiteOperationInput;edit:StyleEdit;baseSiteDigest:string;candidateSiteDigest:string;requestId:string;resultDigest:string;graphDigest:string;scopeReceiptDigest:string;notes:Notes;receiptDigest:string}
const noteNames=['scope','literal-color','neo-style','independent-render-check']
export const isSiteCandidateKind=(x:unknown)=>x==='neo-site-color-candidate'||x==='neo-site-text-style-candidate'
export function isSiteCandidateReceipt(x:unknown):x is SiteOperationReceipt{return obj(x)&&isSiteCandidateKind(x.kind)}
function validNotes(v:unknown,bound:boolean):v is Notes{return Array.isArray(v)&&v.length===4&&v.every((n,i)=>obj(n)&&Object.keys(n).sort().join(',')==='node,receipt'&&n.node===(bound&&i===1?'literal-parameter':noteNames[i])&&hash(n.receipt))}
export function validSiteOperationReceipt(v:unknown,identity:ProjectGraphIdentity,revision:number):v is SiteOperationReceipt{
 if(!obj(v)||Object.keys(v).sort().join(',')!=='baseSiteDigest,candidateSiteDigest,cloudRevision,edit,graphDigest,kind,notes,receiptDigest,request,requestId,resultDigest,scopeDigest,scopeReceiptDigest'||!isSiteCandidateKind(v.kind)||v.scopeDigest!==identity.scopeDigest||!validSiteOperationInput(v.request)||v.request.projectId!==identity.projectId||v.request.graphRevision+1!==revision||!obj(v.edit)||!validBoundStyleEdit(v.edit)||!uuid(v.requestId))return false
 const bound=isBoundSiteStyle(v.request)
 if(v.kind!==(bound?'neo-site-text-style-candidate':'neo-site-color-candidate')||!validNotes(v.notes,bound)||v.edit.key!==siteOperationParameter(v.request)||v.edit.value!==siteOperationValue(v.request)||(isBoundSiteStyle(v.request)?v.edit.id!==v.request.elementId:!['hero-title','hero-subtitle'].includes(v.edit.id)))return false
 return [v.cloudRevision,v.baseSiteDigest,v.candidateSiteDigest,v.graphDigest,v.scopeReceiptDigest,v.resultDigest,v.receiptDigest].every(hash)&&v.baseSiteDigest!==v.candidateSiteDigest
}
export async function sealSiteOperationReceipt(body:Omit<SiteOperationReceipt,'receiptDigest'>):Promise<SiteOperationReceipt>{return {...body,receiptDigest:await sha256(canonicalJson(body))}}
export async function verifyStoredSiteOperationReceipt(value:unknown,identity:ProjectGraphIdentity,revision:number){
 if(!validSiteOperationReceipt(value,identity,revision))return false
 const {receiptDigest,...body}=value
 return await sha256(canonicalJson(body))===receiptDigest
}
