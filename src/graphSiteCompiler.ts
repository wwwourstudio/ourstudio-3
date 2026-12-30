// Local deterministic text-only graph renderer. No model, external resource, sale, publication or medical inference.
import templates from './server/axiom/saved-templates.json' with {type:'json'}
import {BRAND_CHOICES, PLAN_PROTOCOL, TEMPLATE_SHA, validatePlanInput, type LocalPlanBinding, type PlanEvidence, type Field} from './plannerContract.ts'
import type {Site, ElementStyle} from './builderData'
export const GRAPH_RECIPE_VERSION='axiom.local-text-site.v1' as const
const TPL_CANONICAL_SHA='41f9845090f60b43fe8f2e378e632179b28f7aca19051ab7daac943f899c77e7'
const fields=['identity','offer','contact','brand'] as const
type NodeId='brand'|'identity'|'offer'|'contact'|'header'|'content'|'footer'|'site'
type Category='clinic'|'service'|'catalog'
type Facts=Record<Field,string>
type Palette={body:string,text:string,header:string,hero:string,accent:string}
const choices:Record<string,Palette>={
 'Clean blue and white':{body:'#f8fafc',text:'#102a43',header:'#123a5c',hero:'#e7f0fa',accent:'#1d4ed8'},
 'Minimal black and white':{body:'#ffffff',text:'#181818',header:'#181818',hero:'#eeeeee',accent:'#222222'},
 'Warm neutral':{body:'#fcf8f2',text:'#3b2c20',header:'#443120',hero:'#f0e5d5',accent:'#78350f'}
}
const canonical=(x:unknown)=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
const hex=(a:Uint8Array)=>Array.from(a,b=>b.toString(16).padStart(2,'0')).join('')
const sha=async(x:unknown)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(x)))))
const shaText=async(x:string)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))))
const isHash=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const exact=(x:unknown,keys:string[])=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(x,k))
const need=(yes:unknown,message='Graph plan or receipt invalid')=>{if(!yes)throw Error(message)}
const validText=(x:unknown,max=256):x is string=>typeof x==='string'&&x===x.trim()&&x.length>=1&&x.length<=max&&!/^(?:skipped|skip|unknown|not sure|i don.t know|i do not know|tbd|n\/a|none|you decide)$/i.test(x)
const eq=(a:unknown,b:unknown)=>canonical(a)===canonical(b)
const templateFor=(c:Category)=>c==='catalog'?templates.catalog:templates.service
export type LocalBuildPlan={version:typeof GRAPH_RECIPE_VERSION,projectId:string,baseVersion:number,category:Category,evidenceDigest:string,templateDigest:string,templateSha:string,binding:LocalPlanBinding,paletteChoice:string,seal:string}
export type GraphReceipt={id:NodeId,key:string,artifact:string,output:unknown,receipt:string}
export type GraphNodeProgress={id:NodeId;phase:'checking'|'checked'}
export type PlanningGraphNode={id:NodeId;deps:NodeId[]}
export type LocalBuildReceipt={version:typeof GRAPH_RECIPE_VERSION,projectId:string,planSeal:string,templateDigest:string,rows:GraphReceipt[],siteDigest:string}
export type LocalApproval={projectId:string,baseVersion:number,planSeal:string,explicit:true}
export type GraphCompileResult={site:Site,receipt:LocalBuildReceipt,metrics:{recipes:number,reused:number,invalidated:number}}
async function verifyBinding(binding:LocalPlanBinding):Promise<Facts>{
 need(exact(binding,['input','answers'])&&validatePlanInput(binding.input)&&binding.input.category!=='unspecified'&&binding.input.answers.length===4&&Array.isArray(binding.answers)&&binding.answers.length===4)
 const out={} as Facts
 for(const b of binding.answers){
   need(exact(b,['field','value','salt','reference','source'])&&fields.includes(b.field)&&!Object.hasOwn(out,b.field)&&validText(b.value,b.field==='identity'?140:256)&&typeof b.salt==='string'&&/^[a-f0-9]{32}$/.test(b.salt)&&isHash(b.reference))
   const expected=binding.input.answers.find(a=>a.field===b.field)
   need(expected&&expected.reference===b.reference&&expected.source===b.source)
   if(b.field==='brand')need(BRAND_CHOICES.includes(b.value as typeof BRAND_CHOICES[number])&&b.source===(b.value==='You decide the creative direction'?'delegated-creative-choice':'explicit-owner-reference'))
   else need(b.source==='explicit-owner-reference'&&!/^you decide(?: the creative direction)?$/i.test(b.value))
   const salt=Uint8Array.from(b.salt.match(/../g)!,v=>parseInt(v,16)),v=new TextEncoder().encode(b.value),bytes=new Uint8Array(salt.length+v.length);bytes.set(salt);bytes.set(v,salt.length)
   need(hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))===b.reference)
   out[b.field]=b.value
 }
 return out
}
export async function createLocalBuildPlan(projectId:string,baseVersion:number,evidence:PlanEvidence,binding:LocalPlanBinding):Promise<LocalBuildPlan>{
 need(typeof projectId==='string'&&/^proj-[a-z0-9-]{4,80}$/.test(projectId)&&Number.isSafeInteger(baseVersion)&&baseVersion>=0)
 need(evidence.method===PLAN_PROTOCOL&&isHash(evidence.receiptDigest)&&eq(evidence.stages,[{id:'scope',status:'complete'},{id:'required-inputs',status:'complete'},{id:'advisory-frontier',status:'complete'},{id:'generation',status:'unavailable'}]))
 need(await shaText(JSON.stringify(templates))===TPL_CANONICAL_SHA,'Saved graph template pin changed')
 const facts=await verifyBinding(binding),category=binding.input.category as Category
 const paletteChoice=facts.brand==='You decide the creative direction'?'Clean blue and white':facts.brand
 need(Object.hasOwn(choices,paletteChoice))
 const plan={version:GRAPH_RECIPE_VERSION,projectId,baseVersion,category,evidenceDigest:evidence.receiptDigest,templateDigest:templateFor(category).templateDigest,templateSha:TEMPLATE_SHA,binding,paletteChoice}
 return {...plan,seal:await sha(plan)}
}
async function validatePlan(p:LocalBuildPlan):Promise<Facts>{
 need(exact(p,['version','projectId','baseVersion','category','evidenceDigest','templateDigest','templateSha','binding','paletteChoice','seal'])&&p.version===GRAPH_RECIPE_VERSION&&isHash(p.seal)&&isHash(p.evidenceDigest)&&p.templateSha===TEMPLATE_SHA&&['clinic','service','catalog'].includes(p.category)&&p.binding.input.category===p.category&&p.templateDigest===templateFor(p.category).templateDigest)
 need(await shaText(JSON.stringify(templates))===TPL_CANONICAL_SHA)
 const {seal,...base}=p;need(await sha(base)===seal,'Saved approval plan changed')
 const facts=await verifyBinding(p.binding)
 need(p.paletteChoice===(facts.brand==='You decide the creative direction'?'Clean blue and white':facts.brand)&&Object.hasOwn(choices,p.paletteChoice))
 return facts
}
/** Display projection of the actual pinned recipe only after exact plan/scope verification.
 * No facts, hashes, model/internal evidence or approval are exported by this view. */
export async function describePlannedGraph(plan:LocalBuildPlan,projectId:string,version:number):Promise<PlanningGraphNode[]> {
 need(plan.projectId===projectId&&plan.baseVersion===version,'Planning graph scope changed')
 await validatePlan(plan)
 return templateFor(plan.category).nodes.map(n=>({id:n.id as NodeId,deps:n.deps.map(d=>d as NodeId)}))
}
const fieldOut=(id:Field,facts:Facts)=>({type:'owner-input',field:id,value:facts[id]})
function produce(id:NodeId,p:LocalBuildPlan,facts:Facts,inputs:any[]):unknown {
 if(fields.includes(id as Field))return fieldOut(id as Field,facts)
 const palette=choices[p.paletteChoice]
 if(id==='header')return {type:'header',identity:inputs[1].value,palette}
 if(id==='content')return {type:'content',offering:inputs[1].value,label:p.category==='catalog'?'Products':'Services',palette}
 if(id==='footer')return {type:'footer',contact:inputs[1].value,palette}
 if(id==='site')return {type:'site-structure',header:inputs[0],content:inputs[1],footer:inputs[2]}
 throw Error('Unsupported leaf')
}
// Distinct typed invariant check; checks exact owner facts, explicit/delegated palette, stable roles and dependency inputs.
function verify(id:NodeId,x:any,p:LocalBuildPlan,facts:Facts,dep:any[]):boolean{
 if(fields.includes(id as Field))return exact(x,['type','field','value'])&&x.type==='owner-input'&&x.field===id&&x.value===facts[id as Field]&&dep.length===0
 if(id==='header')return exact(x,['type','identity','palette'])&&x.type==='header'&&dep[0]?.field==='brand'&&dep[1]?.field==='identity'&&x.identity===dep[1].value&&eq(x.palette,choices[p.paletteChoice])
 if(id==='content')return exact(x,['type','offering','label','palette'])&&x.type==='content'&&dep[0]?.field==='brand'&&dep[1]?.field==='offer'&&x.offering===dep[1].value&&x.label===(p.category==='catalog'?'Products':'Services')&&eq(x.palette,choices[p.paletteChoice])
 if(id==='footer')return exact(x,['type','contact','palette'])&&x.type==='footer'&&dep[0]?.field==='brand'&&dep[1]?.field==='contact'&&x.contact===dep[1].value&&eq(x.palette,choices[p.paletteChoice])
 return id==='site'&&exact(x,['type','header','content','footer'])&&x.type==='site-structure'&&dep.length===3&&dep[0].type==='header'&&dep[1].type==='content'&&dep[2].type==='footer'&&eq(x.header,dep[0])&&eq(x.content,dep[1])&&eq(x.footer,dep[2])&&eq(x.header.palette,x.content.palette)&&eq(x.header.palette,x.footer.palette)
}
function siteFromStructure(x:any,legacy=false):Site{
 const {identity,palette}=x.header,{offering,label}=x.content,{contact}=x.footer
 const onDark={color:'#ffffff',backgroundColor:palette.header},onLight={color:palette.text,backgroundColor:palette.body}
 const former:Site={
  title:identity,subtitle:offering,accent:palette.accent,compact:false,about:true,sections:['hero','about'],heroOrder:['title','cta'],
  journeys:[],pricing:[],testimonials:[],faq:[],pages:[{id:'home',name:'Home',slug:'home',sections:['hero','about']}],activePageId:'home',
  textOverrides:{brand:identity,'footer-brand':identity,'header-cta':'Contact','hero-title':identity,'hero-cta':'View '+label.toLowerCase(),'about-label':label.toUpperCase(),'about-title':label,'about-body':offering,'footer-tagline':contact,'footer-top':'Back to top ↑'},
  styles:{body:onLight,main:onLight,header:onDark,footer:onDark,'section-hero':{backgroundColor:palette.hero,color:palette.text},'section-about':onLight},
  mediaOverrides:{},linkOverrides:{'hero-cta':'#about','header-cta':'#contact'},modules:[],buildPhase:'compiled',archetype:'services',sourceKind:GRAPH_RECIPE_VERSION
 }
 if(legacy)return former
 // Compose roles into distinct existing renderer sections. Contact/offer are
 // actual approved facts, not a guessed form, product list, or visual template.
 const offerPage=label.toLowerCase()
 return {...former,sections:['hero'],heroOrder:['title','subtitle','cta'],
   pages:[{id:'home',name:'Home',slug:'home',sections:['hero']},
     {id:offerPage,name:label,slug:offerPage,sections:['about']},
     {id:'contact',name:'Contact',slug:'contact',sections:['contact']}],
   textOverrides:{...former.textOverrides,'hero-subtitle':offering,'contact-title':'Contact','contact-body':contact},
   styles:{...former.styles,'section-contact':onLight},
   linkOverrides:{'hero-cta':'page:'+offerPage,'header-cta':'page:contact'}}
}
async function compileGraph(p:LocalBuildPlan,approval:LocalApproval,previous?:LocalBuildReceipt,onProgress?:(progress:GraphNodeProgress)=>void,localMultiPage=false):Promise<GraphCompileResult>{
 need(exact(approval,['projectId','baseVersion','planSeal','explicit'])&&approval.explicit===true&&approval.projectId===p.projectId&&approval.baseVersion===p.baseVersion&&approval.planSeal===p.seal,'Explicit current plan approval required')
 const facts=await validatePlan(p),template=templateFor(p.category)
 const rows=new Map<string,GraphReceipt>();let recipes=0,reused=0,invalidated=0
 const old=previous?.projectId===p.projectId&&previous.version===GRAPH_RECIPE_VERSION&&previous.templateDigest===p.templateDigest&&Array.isArray(previous.rows)&&previous.rows.length===8?previous.rows:[]
 for(const n of template.nodes){
   const id=n.id as NodeId
   try{onProgress?.({id,phase:'checking'})}catch{/* display observer cannot alter qualification */}
   const deps=n.deps.map(d=>rows.get(d));need(deps.every(Boolean))
   const inputs=deps.map(d=>d!.output)
   const key=await sha([GRAPH_RECIPE_VERSION,TEMPLATE_SHA,p.templateDigest,p.projectId,p.category,n.id,n.claim,n.required.map(f=>facts[f as Field]),deps.map(d=>d!.receipt)])
   const o=old.find(r=>r.id===id&&r.key===key)
   let output:unknown,artifact:string,receipt:string
   if(o&&verify(id,o.output,p,facts,inputs)&&o.artifact===await sha(o.output)&&o.receipt===await sha([key,o.artifact,'independent-site-structure-v1'])){
      output=o.output;artifact=o.artifact;receipt=o.receipt;reused++
   }else{
      if(o)invalidated++
      output=produce(id,p,facts,inputs);recipes++;need(verify(id,output,p,facts,inputs))
      artifact=await sha(output);receipt=await sha([key,artifact,'independent-site-structure-v1'])
   }
   rows.set(id,{id,key,artifact,output,receipt})
   try{onProgress?.({id,phase:'checked'})}catch{/* display observer cannot alter qualification */}
 }
 need(rows.size===8&&rows.has('site'))
 const site=siteFromStructure(rows.get('site')!.output,!localMultiPage)
 need(site.title===facts.identity&&site.textOverrides['about-body']===facts.offer&&site.textOverrides['footer-tagline']===facts.contact&&site.journeys.length===0&&site.pricing?.length===0&&site.modules?.length===0&&Object.keys(site.mediaOverrides).length===0)
 return {site,receipt:{version:GRAPH_RECIPE_VERSION,projectId:p.projectId,planSeal:p.seal,templateDigest:p.templateDigest,rows:[...rows.values()],siteDigest:await sha(site)},metrics:{recipes,reused,invalidated}}
}
// The immutable qualified private staging worker continues to use the exact
// legacy projection until its own separately approved pin/qualification changes.
export function compileApprovedGraph(p:LocalBuildPlan,a:LocalApproval,previous?:LocalBuildReceipt,progress?:(event:GraphNodeProgress)=>void){
 return compileGraph(p,a,previous,progress,false)
}
export function compileLocalMultiPageGraph(p:LocalBuildPlan,a:LocalApproval,previous?:LocalBuildReceipt,progress?:(event:GraphNodeProgress)=>void){
 return compileGraph(p,a,previous,progress,true)
}
/** Exact owner-authorized repair of ONE missing graph-backed text leaf only. Preserves unrelated user edits; no guessed text. */
async function repairGraphLeaf(site:Site,p:LocalBuildPlan,approval:LocalApproval,leaf:'about-body'|'footer-tagline',previous:LocalBuildReceipt,localMultiPage=false):Promise<{site:Site,receipt:LocalBuildReceipt,metrics:GraphCompileResult['metrics']}>{
 need(site.sourceKind===GRAPH_RECIPE_VERSION&&site.buildPhase==='compiled'&&['about-body','footer-tagline'].includes(leaf)&&typeof site.textOverrides[leaf]==='string'&&site.textOverrides[leaf].trim()==='','Only a missing exact graph-backed field may be restored')
 need(previous.projectId===p.projectId&&previous.planSeal===p.seal)
 const checked=await compileGraph(p,approval,previous,undefined,localMultiPage)
 // Existing one-page receipts remain valid for an exact historical leaf repair.
 const formerSite=siteFromStructure(checked.receipt.rows.find(row=>row.id==='site')!.output,true)
 const formerReceipt={...checked.receipt,siteDigest:await sha(formerSite)}
 const receipt=eq(previous,formerReceipt)?formerReceipt:checked.receipt
 const restored=checked.site.textOverrides[leaf]
 need(validText(restored)&&site.textOverrides[leaf].trim()==='')
 const repaired={...site,textOverrides:{...site.textOverrides,[leaf]:restored}};return {site:repaired,receipt,metrics:checked.metrics}
}

export function repairApprovedGraphLeaf(site:Site,p:LocalBuildPlan,a:LocalApproval,leaf:'about-body'|'footer-tagline',previous:LocalBuildReceipt){
 return repairGraphLeaf(site,p,a,leaf,previous,false)
}
export function repairLocalMultiPageGraphLeaf(site:Site,p:LocalBuildPlan,a:LocalApproval,leaf:'about-body'|'footer-tagline',previous:LocalBuildReceipt){
 return repairGraphLeaf(site,p,a,leaf,previous,true)
}
