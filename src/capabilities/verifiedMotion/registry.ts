/** Local-only, exact reviewed motion contracts. NOT an auth token or canonical Dojo execution receipt. */
export const MOTION_IDS = ['ourstudio.neo.organic-ink.v1','ourstudio.neo.kinetic-type.v1'] as const
export type MotionId = typeof MOTION_IDS[number]
export type HexColor = `#${string}`
export type InkParameters = {seed:number; colors:[HexColor,HexColor,HexColor,HexColor]; stroke:number; combine:0|1|2|3|4; blend:0|1|2|3|4|5; stage:number; animate:boolean}
export type KineticParameters = {words:[string,string,string,string,string]; surface:HexColor; text:HexColor; duration:number; ambient:boolean}
export type MotionParams = {kind:'ink'; values:InkParameters}|{kind:'kinetic';values:KineticParameters}
export type MotionScope = {ownerId:string;projectId:string;revision:number}
export type LocalApproval = MotionScope & {permission:'local-preview';approvedDeviceCompute:boolean}
export type MotionDraft = Readonly<{id:MotionId;version:1;sourceDigest:string;scope:Readonly<MotionScope>;parameters:MotionParams;localPreviewAuthorized:true;canonicalExecution:false;publishAuthorized:false;approvedDeviceCompute:boolean}>
export type MotionRecipe = Readonly<{id:MotionId;version:1;sourceDigest:string;priorReceiptSha256:string;reference:string;referencePin:string;referenceLicense:'MIT';environment:string;fallback:string;authorization:string;verification:string;canonicalExecution:false;publishAuthorized:false}>
// Exact new implementation source hashes are pinned by the independent manifest test.
export const RECIPES:readonly MotionRecipe[] = Object.freeze([
 Object.freeze({id:MOTION_IDS[0],version:1,sourceDigest:'c746d049418baaccd048d4170c5df1ea625a203838c626a058f9afbed47c7fd6',priorReceiptSha256:'11f2d214f4ff2df2785e09a95c740641d76fe6ceed7d3ddccec3a3ac986b9ddb',reference:'https://github.com/propagande-studio/Codrops-Ink-Shader',referencePin:'c6cf6c1725d8d22de85b003728f7eed08e848e2b',referenceLicense:'MIT',environment:'WebGL2, local RGBA8 textures; 32x32 grid, bounded 1440x900 output',fallback:'Static contrast-safe CSS gradient when unapproved, unavailable or context lost; reduced motion draws one still',authorization:'Explicit owner-preview scope and optional local device compute; no external authority',verification:'Actual browser render witnesses bound by manifest; not production or physical GPU authorization',canonicalExecution:false,publishAuthorized:false}),
 Object.freeze({id:MOTION_IDS[1],version:1,sourceDigest:'80e9d80132dfb5b2b3b6e3b8b725c819a54f958ef4a4789141eeebde344b2efa',priorReceiptSha256:'01be14ec3faf475dcc85b731ee3a40eba579338aa2a017c12be08dea77bc7a86',reference:'https://github.com/johnpolacek/museum-of-motion',referencePin:'74352d38a034ab6f1243bbf883553529faae7fe9',referenceLicense:'MIT',environment:'WAAPI, native React DOM, scoped element effects',fallback:'Readable static text with reduced motion or unavailable WAAPI',authorization:'Owner-scoped preview only, no external calls',verification:'Actual browser render witnesses bound by manifest; no general agent or production claim',canonicalExecution:false,publishAuthorized:false}),
])
export const motionRecipe=(id:unknown)=>RECIPES.find(r=>r.id===id)
const plain=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype
const exact=(x:Record<string,unknown>,keys:string[])=>Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k))
const integer=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=min&&x<=max
const numeric=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max
const hex=(x:unknown):x is HexColor=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)
const word=(x:unknown):x is string=>typeof x==='string'&&x.length>0&&x.length<=20&&/^[\p{L}\p{M}\p{N}.,!?'-]+$/u.test(x)
const validScope=(x:unknown):x is MotionScope=>plain(x)&&exact(x,['ownerId','projectId','revision'])&&typeof x.ownerId==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x.ownerId)&&typeof x.projectId==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x.projectId)&&integer(x.revision,0,Number.MAX_SAFE_INTEGER)
const matches=(x:MotionScope,y:MotionScope)=>x.ownerId===y.ownerId&&x.projectId===y.projectId&&x.revision===y.revision
export function relativeContrast(a:HexColor,b:HexColor){const lum=(c:HexColor)=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);let x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
export function validateMotionParams(id:MotionId,input:unknown):MotionParams|null{
 if(!plain(input))return null
 if(id===MOTION_IDS[0]&&exact(input,['seed','colors','stroke','combine','blend','stage','animate'])&&integer(input.seed,0,2147483647)&&Array.isArray(input.colors)&&input.colors.length===4&&input.colors.every(hex)&&numeric(input.stroke,5,11)&&integer(input.combine,0,4)&&integer(input.blend,0,5)&&integer(input.stage,0,23)&&typeof input.animate==='boolean')return {kind:'ink',values:structuredClone(input) as InkParameters}
 if(id===MOTION_IDS[1]&&exact(input,['words','surface','text','duration','ambient'])&&Array.isArray(input.words)&&input.words.length===5&&input.words.every(word)&&hex(input.surface)&&hex(input.text)&&relativeContrast(input.surface,input.text)>=4.5&&integer(input.duration,300,1200)&&typeof input.ambient==='boolean')return {kind:'kinetic',values:structuredClone(input) as KineticParameters}
 return null
}
const deepFreeze=<T,>(x:T):T=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(deepFreeze);Object.freeze(x)}return x}
export function prepareMotionDraft(input:unknown,expectedScope:MotionScope,approval:LocalApproval):{ok:true;draft:MotionDraft}|{ok:false;reason:string} {
 if(!validScope(expectedScope)||!plain(approval)||!exact(approval,['ownerId','projectId','revision','permission','approvedDeviceCompute'])||approval.permission!=='local-preview'||typeof approval.approvedDeviceCompute!=='boolean'||!matches(expectedScope,approval))return {ok:false,reason:'Local preview permission and matching project scope required'}
 if(!plain(input)||!exact(input,['id','version','sourceDigest','scope','parameters'])||!validScope(input.scope)||!matches(expectedScope,input.scope))return {ok:false,reason:'Exact draft scope required'}
 const recipe=motionRecipe(input.id)
 if(!recipe||input.version!==1||input.sourceDigest!==recipe.sourceDigest)return {ok:false,reason:'Unknown or stale recipe pin'}
 const parameters=validateMotionParams(recipe.id,input.parameters)
 if(!parameters)return {ok:false,reason:'Invalid or incomplete typed parameters'}
 return {ok:true,draft:deepFreeze({id:recipe.id,version:1,sourceDigest:recipe.sourceDigest,scope:structuredClone(expectedScope),parameters,localPreviewAuthorized:true,canonicalExecution:false,publishAuthorized:false,approvedDeviceCompute:approval.approvedDeviceCompute})}
}
/** A local caller may build a scoped request, but cannot manufacture verified authentication. */
export function requestMotionDraft(id:MotionId,scope:MotionScope,parameters:InkParameters|KineticParameters){const r=motionRecipe(id);if(!r)throw Error('Unknown capability');return {id,version:1,sourceDigest:r.sourceDigest,scope,parameters}}
export function revalidateMotionDraft(draft:unknown,scope:MotionScope,approval:LocalApproval){if(!plain(draft)||!exact(draft,['id','version','sourceDigest','scope','parameters','localPreviewAuthorized','canonicalExecution','publishAuthorized','approvedDeviceCompute'])||!plain(draft.parameters)||!exact(draft.parameters,['kind','values']))return null;const verified=prepareMotionDraft({id:draft.id,version:draft.version,sourceDigest:draft.sourceDigest,scope:draft.scope,parameters:draft.parameters.values},scope,approval);return verified.ok&&draft.parameters.kind===verified.draft.parameters.kind&&draft.localPreviewAuthorized===true&&draft.canonicalExecution===false&&draft.publishAuthorized===false&&draft.approvedDeviceCompute===approval.approvedDeviceCompute?verified.draft:null}
