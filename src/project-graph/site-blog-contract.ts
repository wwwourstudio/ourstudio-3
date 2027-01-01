export const SITE_BLOG_OPERATION='axiom.site.install-owner-blog.v1' as const
export type BlogInstallParams={name:string;slug:string;intro:string;articleTitle:string;category:string;articleBody:string}
export type SiteBlogOperation={operation:typeof SITE_BLOG_OPERATION;projectId:string;graphRevision:number;siteVersion:number;siteVersionDigest:string;parentNodeId:'site-root';pageNodeId:string;leafId:string;articleNodeId:string;params:BlogInstallParams}
export type SiteBlogEdit={id:string;key:'feature';value:'blog'}
const id=(v:unknown)=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,160}$/.test(v)
const hash=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const integer=(v:unknown)=>Number.isSafeInteger(v)&&Number(v)>=0
const text=(v:unknown,max:number)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=max&&!/[\x00-\x1f\x7f<>"]/.test(v)
export const isSiteBlogOperation=(x:{operation:string}):x is SiteBlogOperation=>x.operation===SITE_BLOG_OPERATION
export function validBlogInstallParams(input:unknown):input is BlogInstallParams{
 if(!input||typeof input!=='object'||Array.isArray(input))return false
 const x=input as BlogInstallParams
 return Object.keys(x).sort().join(',')==='articleBody,articleTitle,category,intro,name,slug'&&text(x.name,32)&&typeof x.slug==='string'&&/^[a-z][a-z0-9-]{0,27}$/.test(x.slug)&&text(x.intro,160)&&text(x.articleTitle,120)&&text(x.category,32)&&x.category.toLowerCase()!=='all'&&text(x.articleBody,800)
}
export function validSiteBlogOperation(input:unknown):input is SiteBlogOperation{
 if(!input||typeof input!=='object'||Array.isArray(input))return false
 const x=input as SiteBlogOperation
 return Object.keys(x).sort().join(',')==='articleNodeId,graphRevision,leafId,operation,pageNodeId,params,parentNodeId,projectId,siteVersion,siteVersionDigest'&&x.operation===SITE_BLOG_OPERATION&&typeof x.projectId==='string'&&/^proj-[a-z0-9-]{4,80}$/.test(x.projectId)&&integer(x.graphRevision)&&integer(x.siteVersion)&&hash(x.siteVersionDigest)&&x.parentNodeId==='site-root'&&id(x.pageNodeId)&&x.pageNodeId.startsWith('page-')&&id(x.leafId)&&x.leafId.startsWith('leaf-')&&id(x.articleNodeId)&&x.articleNodeId.startsWith('leaf-')&&validBlogInstallParams(x.params)
}
export function parseBlogInstallIntent(prompt:string){
 if(!/^(?:please\s+)?(?:add|install|attach)\s+(?:a\s+|the\s+)?blog\b/i.test(prompt))return null
 const m=prompt.match(/^(?:please\s+)?(?:add|install|attach)\s+(?:a\s+|the\s+)?blog\s+named\s+"([^"\n]+)"\s+at\s+\/([a-z0-9-]+)\s+with\s+intro\s+"([^"\n]+)"\s+and\s+article\s+"([^"\n]+)"\s+in\s+category\s+"([^"\n]+)"\s+saying\s+"([^"\n]+)"[.!]?$/i)
 const params=m?{name:m[1].trim(),slug:m[2].toLowerCase(),intro:m[3].trim(),articleTitle:m[4].trim(),category:m[5].trim(),articleBody:m[6].trim()}:null
 return {kind:'site-operation-plan-blog' as const,params:validBlogInstallParams(params)?params:null}
}
