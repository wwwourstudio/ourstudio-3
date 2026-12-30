import {RESPONSIVE_LEAF_ID} from './responsiveVerification.ts'
/** Dojo compiles a constrained signed goal; Neo may only execute bounded
 * static recipes. No generated facts, external service, or release grant. */
import {generalNewSiteScope,scopeForSite,generalPlanForSite} from './generalDojoIntent.ts'
import {compileGeneralDojo,type GoalScope} from './generalDojoGraph.ts'
import {buildDependencyMap,fixDependencyNode,requiresOwnerInput,type DepNode} from './dependencyMap.ts'
import {canonicalJson} from './releaseProtocol.ts'
import {copyScope,copyDigest,type CopyScope} from './localCopyEdit.ts'
import {getActivePage,type Site} from './builderData.ts'
import {attachModuleToSite,normalizeModule,defaultCapabilitiesFor,MODULE_TYPE_LABELS,type ModuleType,type ModuleData} from './modules.ts'
export type GoalPass={kind:'goal';goal:GoalScope;faq?:{question:string;answer:string}}|{kind:'repair';repair:'all'|'contrast'|'font';nodeIds?:string[]}
export type GoalPassAction={scope:CopyScope;site:Site;plan:GoalPass}
export type GoalPassResult={site:Site;receipt:GoalPassReceipt}
export type GoalPassReceipt={recipe:'ourstudio.dojo.goal-pass.v1';scope:CopyScope;planDigest:string;graphNodeCount:number;beforeDigest:string;afterDigest:string;attached:string[];pendingModules:string[];fixedNodeIds:string[];remaining:number;remainingBuckets:{static:number;rendered:number;media:number;endpoint:number};ownerInputNodeIds:string[];unchangedSiblingDigests:string[];releaseReady:false;regressionCount:0;learnedModel:false}
const sorted=(a:Iterable<string>)=>[...new Set(a)].sort()
export const LOCAL_GOAL_CAPABILITIES=new Set<string>(['store','blog','booking','services','workspace','newsletter','pricing','faq'])
const moduleType=(id:string):ModuleType=>id==='workspace'?'app-workspace':id as ModuleType
const hash=async(x:unknown)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonicalJson(x)))),b=>b.toString(16).padStart(2,'0')).join('')
const codes=new Set(['FONT_SIZE_BOUNDS','CONTRAST_FAIL','CONTRAST_LOW'])
const plannedCodes=new Set(['DOJO_OWNER_INPUT','DOJO_DECLARED','DOJO_RELEASE_BLOCKED','DOJO_UNQUALIFIED'])
export function parseGoalPass(prompt:string,site:Site):GoalPass|null{
 const p=prompt.trim().replace(/[“”]/g,'"')
 if(/^(?:please )?(?:fix|repair) (?:all (?:eligible |verified )?(?:leaves|issues)|eligible leaves|(?:the )?(?:site|website)|everything)[.!]?$/i.test(p))return {kind:'repair',repair:'all'}
 if(/^(?:please )?(?:fix|repair) (?:the )?(?:text )?contrast[.!]?$/i.test(p))return {kind:'repair',repair:'contrast'}
 if(/^(?:please )?(?:fix|repair) (?:the )?font sizes?[.!]?$/i.test(p))return {kind:'repair',repair:'font'}
 const m=/^(?:please )?(?:add|build|create) (.{1,500})$/i.exec(p)
 if(!m||/\bto (?:the )?plan[.!]?$/i.test(p)||/[<>\x00-\x1f]/.test(p)||/\b(?:delete|remove|publish|deploy|replace)\b/i.test(p.replace(/"[^"]*"/g,'')))return null
 const fresh=generalNewSiteScope('Build a website with '+m[1]);if(!fresh||!(fresh.requested.length||fresh.excluded?.length||fresh.uncertain?.length))return null
 const old=scopeForSite({...site,dojoIntent:site.dojoIntent??{kind:'website' as const,requested:[],installed:[],reviewIntent:false,excluded:[],uncertain:[]}})!
 const requested=new Set([...old.requested,...fresh.requested]),excluded=new Set([...(old.excluded??[]),...(fresh.excluded??[])]),uncertain=new Set([...(old.uncertain??[]).filter(id=>!fresh.requested.includes(id)),...(fresh.uncertain??[])])
 for(const id of requested)if(excluded.has(id)||uncertain.has(id)){requested.delete(id);excluded.delete(id);uncertain.add(id)}
 for(const id of excluded)if(uncertain.has(id))excluded.delete(id)
 // A new explicit goal may not silently replace an existing signed decision.
 const goal:GoalScope={kind:old.kind,requested:sorted(requested),installed:old.installed,reviewIntent:old.reviewIntent,excluded:sorted(excluded),uncertain:sorted(uncertain),answers:old.answers?.filter(a=>a.decision==='include'?requested.has(a.id):excluded.has(a.id))}
 compileGeneralDojo(goal)
 const faq=/^(?:please )?(?:add|build|create) (?:an? )?faq with question "([^"<>\x00-\x1f]{1,180})" and answer "([^"<>\x00-\x1f]{1,300})"[.!]?$/i.exec(p)
 return {kind:'goal',goal,...(faq&&faq[1]===faq[1].trim()&&faq[2]===faq[2].trim()?{faq:{question:faq[1],answer:faq[2]}}:{})}
}
/** Empty draft structures contain no invented owner facts. The title is a
 * declared capability label, not a business claim. No sample records. */
function moduleDraft(type:ModuleType,faq?:{question:string;answer:string}):ModuleData{
 const heading=MODULE_TYPE_LABELS[type],subtitle='Draft preview. Add your public content before publishing.'
 switch(type){
  case 'store':return {kind:type,heading,subtitle,currency:'',shippingNote:'',checkoutMode:'inquiry',categories:[],products:[]}
  case 'blog':return {kind:type,heading,subtitle,categories:[],authors:[],posts:[]}
  case 'booking':return {kind:type,heading,subtitle,timezone:'',services:[],timeSlots:[]}
  case 'services':return {kind:type,heading,subtitle,intakeHeading:'Contact',practiceAreas:[],team:[],caseHighlights:[]}
  case 'app-workspace':return {kind:type,heading,subtitle,metrics:[],filters:[],items:[],onboardingSteps:[]}
  case 'newsletter':return {kind:type,heading,subtitle,cadence:'',placeholder:'Email address',buttonLabel:'Subscribe'}
  case 'pricing':return {kind:type,heading,subtitle,plans:[]}
  case 'faq':return {kind:type,heading,subtitle:faq?'Questions and answers':subtitle,items:faq?[{id:'question-1',question:faq.question,answer:faq.answer}]:[]}
 }
}
function issueKeys(site:Site){return Object.values(buildDependencyMap(site).nodeMap).flatMap(n=>n.issues.filter(i=>n.id==='leaf-dojo-invalid'||!plannedCodes.has(i.code)).map(i=>n.id+':'+i.id+':'+i.code))}
function eligible(n:DepNode,kind:GoalPass['kind'],filter:'all'|'contrast'|'font'){
 return !!n.elementId&&n.issues.length>0&&!n.accountRoute&&n.issues.every(i=>codes.has(i.code))&&(kind==='goal'||filter==='all'||n.issues.every(i=>filter==='font'?i.code==='FONT_SIZE_BOUNDS':i.code.startsWith('CONTRAST')))
}
function construct(before:Site,plan:GoalPass){
 let site=before;const attached:string[]=[],fixedNodeIds:string[]=[],changedStyles=new Set<string>()
 if(plan.kind==='goal'){
  const compiled=compileGeneralDojo(plan.goal)
  if(plan.faq&&(!plan.goal.requested.includes('faq')||!plan.faq.question||!plan.faq.answer||plan.faq.question!==plan.faq.question.trim()||plan.faq.answer!==plan.faq.answer.trim()||plan.faq.question.length>180||plan.faq.answer.length>300||/[<>\x00-\x1f]/.test(plan.faq.question+plan.faq.answer)))throw Error('Invalid owner FAQ input')
  if(plan.goal.uncertain?.length||plan.goal.excluded?.some(id=>compiled.capabilities.includes(id)))throw Error('Resolve the conflicting or uncertain capability first. No draft change.')
  // A namespace is fixed by each built-in module recipe. Refuse collisions;
  // never suffix or rewrite an existing owner route.
  site={...site,dojoIntent:{...plan.goal,installed:[]}}
  for(const id of plan.goal.requested.filter(id=>LOCAL_GOAL_CAPABILITIES.has(id))){
   const type=moduleType(id);if(site.modules?.some(m=>m.type===type))continue
   if(site.pages?.some(p=>p.slug===type||p.id==='modpage-'+type)||site.modules?.some(m=>m.id===type))continue
   // Store and booking have a separately qualified owner-input installer;
   // their data, prices, time slots and route need real owner answers.
   if(type==='store'||type==='booking')continue
   const module=normalizeModule({id:type,type,name:MODULE_TYPE_LABELS[type],slug:type,rootPageId:'modpage-'+type,capabilities:defaultCapabilitiesFor(type),ownedKeys:{pageIds:[],sectionIds:[],textKeys:[],styleKeys:[],mediaKeys:[],hookIds:[]},data:moduleDraft(type,type==='faq'?plan.faq:undefined)})
   const candidate=attachModuleToSite(site,module)
   // Preserve all existing pages/navigation state; only append this closed module.
   const next={...candidate,activePageId:site.activePageId,sections:site.sections,buildPhase:site.buildPhase}
   const prior=new Set(issueKeys(site));if(issueKeys(next).some(i=>!prior.has(i)))continue
   site=next;attached.push(type)
  }
 }
 const attempted=new Set<string>();const filter=plan.kind==='repair'?plan.repair:'all'
 for(const n of Object.values(buildDependencyMap(site).nodeMap)){
  if(attempted.size>=16)break
  if(!eligible(n,plan.kind,filter)||plan.kind==='repair'&&plan.nodeIds&&!plan.nodeIds.includes(n.id))continue
  const actual=buildDependencyMap(site).nodeMap[n.id];if(!actual||!eligible(actual,plan.kind,filter))continue
  const key=n.id+':'+actual.issues.map(i=>i.code).join(',');if(attempted.has(key))continue;attempted.add(key)
  const r=fixDependencyNode(site,actual);if(r.site===site)continue
  site=r.site;fixedNodeIds.push(actual.id);changedStyles.add(actual.elementId!)
 }
 const oldIssues=new Set(issueKeys(before));if(issueKeys(site).some(i=>!oldIssues.has(i)))throw Error('New static regression. No draft change.')
 return {site,attached,fixedNodeIds,changedStyles}
}
async function siblings(before:Site,after:Site,styleIds:Set<string>,modules:string[],goal:boolean){
 const omit=new Set(['styles',...(goal?['dojoIntent','modules','pages']:[])])
 const old=Object.fromEntries(Object.entries(before).filter(([k])=>!omit.has(k))),next=Object.fromEntries(Object.entries(after).filter(([k])=>!omit.has(k)))
 if(canonicalJson(old)!==canonicalJson(next))throw Error('Unrelated site field changed')
 const rows=[await hash(old)]
 const oldStyles=Object.entries(before.styles).filter(([id])=>!styleIds.has(id)),newStyles=Object.entries(after.styles).filter(([id])=>!styleIds.has(id));if(canonicalJson(Object.fromEntries(oldStyles))!==canonicalJson(Object.fromEntries(newStyles)))throw Error('Unrelated style changed')
 for(const [id,style] of oldStyles)rows.push(await hash([id,style]))
 if(goal){
  if(canonicalJson(before.pages??[])!==canonicalJson((after.pages??[]).filter(p=>!modules.includes(p.moduleId??'')))||canonicalJson(before.modules??[])!==canonicalJson((after.modules??[]).filter(m=>!modules.includes(m.id))))throw Error('Unrelated page/module changed')
  for(const p of before.pages??[])rows.push(await hash(p));for(const m of before.modules??[])rows.push(await hash(m))
 }
 return rows
}
export async function proposeGoalPass(action:GoalPassAction):Promise<GoalPassResult>{
 const {scope,site:before,plan}=action
 if(!/^proj-[a-z0-9-]{4,80}$/.test(scope.projectId)||!Number.isSafeInteger(scope.baseVersion)||scope.baseVersion<0||!/^[a-f0-9]{64}$/.test(scope.ownerScope)||scope.pageId!==getActivePage(before).id||scope.siteDigest!==await copyDigest(before)||!['goal','repair'].includes(plan.kind)||plan.kind==='repair'&&(!['all','contrast','font'].includes(plan.repair)||plan.nodeIds!==undefined&&(!Array.isArray(plan.nodeIds)||!plan.nodeIds.length||plan.nodeIds.length>16||new Set(plan.nodeIds).size!==plan.nodeIds.length||plan.nodeIds.some(id=>typeof id!=='string'||!/^leaf-[a-z0-9-]{1,150}$/.test(id)))))throw Error('Invalid exact draft scope')
 const r=construct(before,plan),unchangedSiblingDigests=await siblings(before,r.site,r.changedStyles,r.attached,plan.kind==='goal')
 const graph=plan.kind==='goal'?compileGeneralDojo(plan.goal):{nodes:Object.values(buildDependencyMap(before).nodeMap).filter(n=>eligible(n,plan.kind,plan.repair)&&(!plan.nodeIds||plan.nodeIds.includes(n.id))).map(n=>({id:n.id,issues:n.issues.map(i=>i.code)}))}
 const pendingNodes=Object.values(buildDependencyMap(r.site).nodeMap).filter(n=>n.issues.length&&!n.accountRoute),remainingBuckets={static:0,rendered:0,media:0,endpoint:0}
 const kinds=new Map((generalPlanForSite(r.site)?.nodes??[]).map(n=>['leaf-dojo-'+n.id.replaceAll(':','--'),n.kind]))
 for(const n of pendingNodes){const kind=kinds.get(n.id);if(n.id===RESPONSIVE_LEAF_ID)remainingBuckets.rendered++;else if(n.issues.some(i=>i.code==='MISSING_MEDIA'||i.code==='INVALID_MEDIA_URL'))remainingBuckets.media++;else if(kind==='endpoint'||kind==='release')remainingBuckets.endpoint++;else remainingBuckets.static++}
 const receipt:GoalPassReceipt={recipe:'ourstudio.dojo.goal-pass.v1',scope,planDigest:await hash({plan,graph}),graphNodeCount:graph.nodes.length,beforeDigest:await hash(before),afterDigest:await hash(r.site),attached:r.attached,pendingModules:plan.kind==='goal'?plan.goal.requested.filter(id=>LOCAL_GOAL_CAPABILITIES.has(id)&&!r.site.modules?.some(m=>m.type===moduleType(id))):[],fixedNodeIds:r.fixedNodeIds,remaining:pendingNodes.length,remainingBuckets,ownerInputNodeIds:pendingNodes.filter(requiresOwnerInput).map(n=>n.id),unchangedSiblingDigests,releaseReady:false,regressionCount:0,learnedModel:false}
 return {site:r.site,receipt}
}
/** Dojo replays the bounded transform and compares exact hashes and candidate.
 * No result supplied by Neo can widen the typed plan. */
export async function verifyGoalPass(action:GoalPassAction,result:unknown):Promise<boolean>{try{return canonicalJson(result)===canonicalJson(await proposeGoalPass(action))}catch{return false}}
export async function goalPassScope(site:Site,projectId:string,version:number,owner:string|null){return copyScope(site,projectId,version,owner)}
export async function verifyGoalUndo(before:Site,after:Site,receipt:GoalPassReceipt){return receipt.beforeDigest===await hash(before)&&receipt.afterDigest===await hash(after)&&receipt.releaseReady===false}
