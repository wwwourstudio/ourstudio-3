import {SOURCE_PINS,validateSkillRequest,retainSkillReceipt,type SkillReceipt} from './neoSkillRegistry'
import {verifySkillResult} from './neoSkillVerifier'
import {verifyDag} from './dagKernel'
import type {Site} from './builderData'
import {RECIPE_SCOPE,validRecipeApplicationRef,verifyRecipeApplicationRef,type RecipeApplicationRef} from './neoReusableRecipe'
export type NeoTechnique={schema:'ourstudio.neo.technique.v1';id:'hero-trace';pageId:string;receipt:SkillReceipt;result:unknown;provenance:'independently-authored-original';license:'OurStudio original';graph:{id:string;deps:string[]}[];qualification:'verified-numeric-and-rendered';fullTutorialVerified:false;recipeReference?:RecipeApplicationRef}
const graph=[{id:'rights:original',deps:[]},{id:'neo:ghost-trails',deps:['rights:original']},{id:'independent:numeric',deps:['neo:ghost-trails']},{id:'compose:hero-trace',deps:['independent:numeric']},{id:'compile:renderer',deps:['compose:hero-trace']}]
export function validNeoTechnique(t:unknown):t is NeoTechnique{
 try{const a=t as NeoTechnique,r=a.receipt
 return !!a&&a.schema==='ourstudio.neo.technique.v1'&&a.id==='hero-trace'&&/^[a-z][a-z0-9-]{0,100}$/.test(a.pageId)&&a.provenance==='independently-authored-original'&&a.license==='OurStudio original'&&a.fullTutorialVerified===false&&a.qualification==='verified-numeric-and-rendered'&&JSON.stringify(a.graph)===JSON.stringify(graph)&&verifyDag(a.graph).ok&&r.schema==='ourstudio.neo.browser-skill.v1'&&r.sourcePin===SOURCE_PINS['ghost-trails']&&r.request.id==='ghost-trails'&&validateSkillRequest(r.request)&&r.learnedModel===false&&r.rendererVerified===false&&/^[a-f0-9]{64}$/.test(r.receiptHash)&&verifySkillResult(r.request,a.result)&&(r.scopeDigest===RECIPE_SCOPE?validRecipeApplicationRef(a.recipeReference,r):!a.recipeReference)
 }catch{return false}
}
export async function composeNeoTechnique(site:Site,pageId:string,receipt:SkillReceipt,result:unknown,recipeReference?:RecipeApplicationRef):Promise<Site>{
 if(!site.pages?.some(p=>p.id===pageId&&p.sections.includes('hero'))||receipt.request.id!=='ghost-trails'||JSON.stringify(await retainSkillReceipt(receipt.scopeDigest,receipt.instanceId,receipt.request,result))!==JSON.stringify(receipt))throw Error('Exact original technique receipt or hero target unavailable.')
 if(receipt.scopeDigest===RECIPE_SCOPE&&(!recipeReference||!await verifyRecipeApplicationRef(recipeReference,receipt,result)))throw Error('Exact retained recipe application reference unavailable.')
 const technique:NeoTechnique={schema:'ourstudio.neo.technique.v1',id:'hero-trace',pageId,receipt,result,provenance:'independently-authored-original',license:'OurStudio original',graph:graph.map(n=>({...n,deps:[...n.deps]})),qualification:'verified-numeric-and-rendered',fullTutorialVerified:false,...(recipeReference?{recipeReference}:{})}
 if(!validNeoTechnique(technique))throw Error('Independent numeric technique verification failed.')
 return {...site,neoTechnique:technique}
}
const round=(n:number)=>Number(n.toFixed(3))
/** Original decorative renderer for the actual numeric worker output. No copied
 * demo layout or source. Plain shape geometry only; no remote images or script. */
export function renderNeoTechnique(site:Site,pageId:string){
 const t=site.neoTechnique;if(!validNeoTechnique(t)||t.pageId!==pageId)return ''
 const r=t.receipt.request;if(r.id!=='ghost-trails')return ''
 const result=t.result as {anchors:number[][];points:number[][][]}
 const points=result.points.flat(),minY=result.anchors[0][1],span=result.anchors.at(-1)![1]-minY
 const xy=(p:number[])=>[round(15+p[0]/r.width*250),round(14+(p[1]-minY)/span*270)]
 const circles=points.map((p,i)=>{const [cx,cy]=xy(p),radius=round(1+p[2]*5);return `<circle cx="${cx}" cy="${cy}" r="${radius}" opacity="${round(.16+.62*i/points.length)}"/>`}).join('')
 return `<svg data-neo-technique="hero-trace" data-neo-receipt="${t.receipt.receiptHash}" viewBox="0 0 280 300" aria-hidden="true" focusable="false" class="os-neo-hero-trace"><g fill="currentColor">${circles}</g></svg>`
}
export const NEO_TECHNIQUE_CSS='.os-neo-hero-trace{position:absolute;right:4%;top:7%;width:min(44%,360px);height:86%;pointer-events:none;color:#fff;opacity:.34;z-index:0;animation:os-neo-trace-breathe 5s ease-in-out infinite alternate}.os-neo-hero-trace circle{stroke:none}@keyframes os-neo-trace-breathe{from{opacity:.17}to{opacity:.34}}@media(prefers-reduced-motion:reduce){.os-neo-hero-trace{animation:none}}'
