/** A structural addition binds a real current page and the actual absent
 * component/output leaf produced by the existing deterministic renderer. */
export const SITE_STRUCTURE_OPERATION='axiom.site.add-contact-section.v1' as const
export type SiteStructureOperation={operation:typeof SITE_STRUCTURE_OPERATION;projectId:string;graphRevision:number;siteVersion:number;siteVersionDigest:string;parentPageId:string;parentNodeId:string;sectionNodeId:string;leafId:string;body:string}
export type SiteStructureEdit={id:'section-contact';key:'structure';value:'contact section'}
export const CONTACT_SECTION_EDIT:SiteStructureEdit={id:'section-contact',key:'structure',value:'contact section'}
export const isSiteStructureOperation=(input:{operation:string}):input is SiteStructureOperation=>input.operation===SITE_STRUCTURE_OPERATION
export const validContactSectionBody=(v:unknown):v is string=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=500&&!/[\x00-\x1f\x7f<>"]/.test(v)
const hash=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const id=(v:unknown)=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,160}$/.test(v)
const integer=(v:unknown)=>Number.isSafeInteger(v)&&Number(v)>=0
export function validSiteStructureOperation(value:unknown):value is SiteStructureOperation{
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const v=value as SiteStructureOperation
 return Object.keys(v).sort().join(',')==='body,graphRevision,leafId,operation,parentNodeId,parentPageId,projectId,sectionNodeId,siteVersion,siteVersionDigest'&&v.operation===SITE_STRUCTURE_OPERATION&&typeof v.projectId==='string'&&/^proj-[a-z0-9-]{4,80}$/.test(v.projectId)&&integer(v.graphRevision)&&integer(v.siteVersion)&&hash(v.siteVersionDigest)&&id(v.parentPageId)&&v.parentNodeId==='page-'+v.parentPageId&&id(v.sectionNodeId)&&v.sectionNodeId.startsWith('sec-')&&id(v.leafId)&&v.leafId.startsWith('leaf-')&&validContactSectionBody(v.body)
}
export function parseContactSectionIntent(text:string){
 const start=/^(?:please\s+)?(?:add|create|make)\s+(?:an?\s+|the\s+)?contact\s+section\b/i
 if(!start.test(text))return null
 const m=text.match(/^(?:please\s+)?(?:add|create|make)\s+(?:an?\s+|the\s+)?contact\s+section(?:\s+(?:with|saying|that says)\s+(?:"([^"\n]+)"|“([^”\n]+)”))?[.!]?$/i)
 const body=(m?.[1]??m?.[2])?.trim()
 return {kind:'site-operation-plan-structure' as const,body:validContactSectionBody(body)?body:null}
}
