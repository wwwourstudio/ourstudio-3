/** Dojo's browser skill inventory, explicitly separates reference from executable numeric capability.
 * The catalog is original metadata and prior evidence only; no tutorial text/code is ingested. */
import catalog from '../kits/axiom-site-dojo-scoped-companion-v1/study-fixture/catalog.json'
import {sha256} from './releaseProtocol'
import {verifyDag} from './dagKernel'
export const BROWSER_SKILL_IDS=['ghost-trails','pixel-transition','cursor-trail','square-lens'] as const
export type BrowserSkillId=typeof BROWSER_SKILL_IDS[number]
export type SkillRecord={id:string;title:string;reference:string;archivePosition:number;nodes:{id:string;deps:string[]}[];priorGraphDigest:string;priorEvidenceDigest:string;availability:'browser-numeric'|'reference-only'}
export const skillCatalog:readonly SkillRecord[]=Object.freeze(catalog.jobs.map(j=>Object.freeze({id:j.id,title:j.title,reference:j.url,archivePosition:j.archivePosition,nodes:j.nodes,priorGraphDigest:j.priorGraphDigest,priorEvidenceDigest:j.priorEvidenceDigest,availability:BROWSER_SKILL_IDS.includes(j.id as BrowserSkillId)?'browser-numeric' as const:'reference-only' as const})))
export const findSkill=(id:string)=>skillCatalog.find(j=>j.id===id)
export const searchSkills=(query:string)=>skillCatalog.filter(j=>!query.trim()||[j.id,j.title,...j.nodes.map(n=>n.id)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
export const SOURCE_PINS=Object.freeze({'ghost-trails':'0ec506f2b7ac2b5045e2da542e4a5f3fead395abd385fd7c1ec54ad97db67c49','pixel-transition':'05cce813f4ff402ae08c3bb76179b95124f6842c9442c28516e8c52e1cf81d2c','cursor-trail':'241ccfa20a8260a5f86e69179333d36e1e568eba047ef85f7501cf52c7528ea8','square-lens':'fd2a1167fc9c4280ea347909f95256d636b726925175ed277f0076533c364735'})
export const SKILL_NOTES=Object.freeze({'ghost-trails':'Sample an original curved path at a bounded number of points; adapt to viewport. Renderer, copy and reduced motion policy are separate.','pixel-transition':'Generate reproducible seeded tile masks and bounded blend progress. Actual media and renderer are separate.','cursor-trail':'Compute a bounded decaying vector/intensity field for pointer interactions. Actual renderer and reduced-motion fallback are separate.','square-lens':'Compute cover UVs, a rectangular mask and radial displacement. Actual image shader and keyboard/fallback are separate.'})
export type SkillRequest =
 {id:'ghost-trails';width:number;height:number;samples:number;letters:number} |
 {id:'pixel-transition';seed:number;progress:number;width:number} |
 {id:'cursor-trail';size:number;x:number;y:number;dx:number;dy:number;radius:number;decay:number} |
 {id:'square-lens';width:number;height:number;imageWidth:number;imageHeight:number;u:number;v:number;pointerX:number;pointerY:number;size:number;distortion:number}
const num=(x:unknown,min:number,max:number)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max
const int=(x:unknown,min:number,max:number)=>num(x,min,max)&&Number.isInteger(x)
const exact=(x:unknown,keys:string[])=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===keys.sort().join(',')
export function validateSkillRequest(raw:unknown):raw is SkillRequest{
 if(!raw||typeof raw!=='object')return false
 const x=raw as SkillRequest
 if(x.id==='ghost-trails')return exact(x,['id','width','height','samples','letters'])&&int(x.width,240,1920)&&int(x.height,200,1600)&&int(x.samples,24,240)&&int(x.letters,2,12)&&x.samples>=x.letters*2
 if(x.id==='pixel-transition')return exact(x,['id','seed','progress','width'])&&int(x.seed,0,4294967295)&&num(x.progress,0,1)&&int(x.width,18,1920)
 if(x.id==='cursor-trail')return exact(x,['id','size','x','y','dx','dy','radius','decay'])&&int(x.size,16,64)&&num(x.x,0,1)&&num(x.y,0,1)&&num(x.dx,-.5,.5)&&num(x.dy,-.5,.5)&&int(x.radius,1,16)&&num(x.decay,.6,.995)
 if(x.id==='square-lens')return exact(x,['id','width','height','imageWidth','imageHeight','u','v','pointerX','pointerY','size','distortion'])&&[x.width,x.height,x.imageWidth,x.imageHeight].every(v=>int(v,1,4096))&&[x.u,x.v,x.pointerX,x.pointerY].every(v=>num(v,0,1))&&num(x.size,0,.95)&&num(x.distortion,-5,5)
 return false
}
export const demoSkillRequest=(id:BrowserSkillId):SkillRequest=>{
 switch(id){
 case 'ghost-trails':return{id,width:390,height:844,samples:120,letters:6}
 case 'pixel-transition':return{id,seed:712,progress:.53,width:390}
 case 'cursor-trail':return{id,size:24,x:.48,y:.5,dx:.05,dy:-.01,radius:4,decay:.94}
 case 'square-lens':return{id,width:390,height:844,imageWidth:960,imageHeight:640,u:.55,v:.43,pointerX:.5,pointerY:.5,size:.4,distortion:1.5}
 }
}
export type SkillGraphNode={id:string;deps:string[]}
/** Dojo asks for primitive inputs from its own design graph, then may schedule any independent ready leaf.
 * No fixed layout, content injection or permission for application/release. */
export function planSkillGraph(requests:readonly SkillRequest[]){
 if(!requests.length||requests.length>16||requests.some(x=>!validateSkillRequest(x)))throw Error('Unsupported skill composition.')
 const nodes:SkillGraphNode[]=[{id:'scope',deps:[]},...requests.flatMap((r,i)=>[{id:'neo:'+i+':'+r.id,deps:['scope']},{id:'verify:'+i,deps:['neo:'+i+':'+r.id]}]),{id:'dojo:composition-inputs',deps:requests.map((_,i)=>'verify:'+i)}]
 if(!verifyDag(nodes).ok)throw Error('Skill graph invalid.')
 return nodes
}
const canonical=(x:unknown)=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
export type SkillReceipt={schema:'ourstudio.neo.browser-skill.v1';instanceId:string;scopeDigest:string;request:SkillRequest;sourcePin:string;resultHash:string;note:string;qualification:'verified-numeric-output';siteChanged:false;rendererVerified:false;learnedModel:false;receiptHash:string}
export async function retainSkillReceipt(scopeDigest:string,instanceId:string,request:SkillRequest,result:unknown){
 if(!/^[a-f0-9]{64}$/.test(scopeDigest)||!/^[-a-zA-Z0-9]{1,128}$/.test(instanceId)||!validateSkillRequest(request))throw Error('Invalid receipt scope.')
 const body={schema:'ourstudio.neo.browser-skill.v1' as const,instanceId,scopeDigest,request,sourcePin:SOURCE_PINS[request.id],resultHash:await sha256(canonical(result)),note:SKILL_NOTES[request.id],qualification:'verified-numeric-output' as const,siteChanged:false as const,rendererVerified:false as const,learnedModel:false as const}
 return {...body,receiptHash:await sha256(canonical(body))}
}
