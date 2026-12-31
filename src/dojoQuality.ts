import {getActivePage,type Site,type SelectedElement} from './builderData'
import {buildDependencyMap,type DependencyCompileResult,type DepNode} from './dependencyMap'
import {mapLeafAction} from './mapLeafAction'
import {isOwnerAssumption} from './humanDependencyWork'
import {RESPONSIVE_LEAF_ID} from './responsiveVerification'
import {DOJO_RUNTIME_NODE_ID} from './dojoCapabilities'
import {LOCAL_GOAL_CAPABILITIES} from './localGoalPass'
import {GENERAL_CAPABILITIES} from './generalDojoGraph'
export const QUALITY_PROMPT='Review this site for incomplete content and layout issues'
export const FEATURES_PROMPT='Add New Features'
export const FIX_PROMPT='Fix all eligible issues'
export const FIX_SELECTED_PROMPT='Fix the selected element'
export const isQualityRequest=(p:string)=>/^(?:review this site for incomplete content and layout issues|make (?:this|it|the site|my site|this page) better|improve (?:this|it|the site|my site|this page)|(?:audit|review|check) (?:the |this |my )?(?:site|website)(?: quality)?|what(?:['’]s| is) wrong with (?:the |this |my )?(?:site|website)|why (?:does|is) (?:the |this |my )?(?:site|website) (?:look )?(?:bad|incomplete|poor))[?!.]*$/i.test(p.trim())
/** Recognize whole-draft repair requests before the narrower text/graph edit and
 * evidence routes. Accept only an explicit complete clause, never a substring
 * inside a publish, delete, redesign or quoted copy request. */
export function siteRepairChatIntent(prompt:string):'repair'|'audit'|null{
 const p=prompt.trim().replace(/^(?:(?:please|(?:can|could|would|will) you)\s+){1,2}/i,'').replace(/[?!.]+$/,'').replace(/\s+/g,' ').trim()
 const site='(?:(?:the|this|my|our) )?(?:(?:current|entire|whole) )?(?:site|website|draft)'
 const issues='(?:(?:all|the|those|these|any|every|remaining|known|eligible|verified) )*(?:errors?|issues?|problems?|leaves|warnings?|dependencies)'
 const scope='(?:'+site+'|'+issues+'(?: (?:in|on|with) '+site+')?|everything)'
 const action='(?:fix|repair|resolve|correct)'
 const check='(?:check|audit|review|inspect)'
 if(new RegExp('^'+action+' '+scope+'$','i').test(p))return 'repair'
 if(new RegExp('^'+check+'(?: '+site+')? (?:and|&) '+action+'(?: '+scope+')?$','i').test(p))return 'repair'
 if(new RegExp('^'+check+' '+site+' for (?:incomplete|missing) content and layout(?: issues)?(?: (?:and|then) '+action+'(?: '+issues+')?)?$','i').test(p)&&new RegExp('(?: (?:and|then) '+action+'(?: '+issues+')?)$','i').test(p))return 'repair'
 if(new RegExp('^'+check+'(?: '+site+')? for (?:incomplete|missing) content and layout(?: issues)?$','i').test(p)||isQualityRequest(p))return 'audit'
 return null
}
export const isFeaturesRequest=(p:string)=>/^add new features[?!.]*$/i.test(p.trim())
export const isFixSelected=(p:string)=>/^fix (?:the )?selected element[.!]?$/i.test(p.trim())
export type QualityLeaf={id:string;label:string;pageId?:string;codes:string[];kind:'repair'|'owner'|'unqualified';details:string[]}
export type QualityAudit={pageCount:number;emptyPages:string[];leaves:QualityLeaf[];layout:'measured-failure'|'not-verified'|'no-recorded-failure';activePage:string;localRepairs:number;ownerInputs:number;unqualified:number}
export function pageOfNode(graph:DependencyCompileResult,node:DepNode):string|undefined{let n:DepNode|undefined=node;const seen=new Set<string>();while(n&&!seen.has(n.id)){if(n.pageId)return n.pageId;seen.add(n.id);const parent:string|null=graph.parentMap[n.id];n=parent?graph.nodeMap[parent]:undefined}return undefined}
export function inspectDojoQuality(site:Site,graph=buildDependencyMap(site)):QualityAudit{
 const pages=site.pages??[getActivePage(site)],activePage=getActivePage(site).id
 const leaves=Object.values(graph.nodeMap).filter(n=>n.issues.length&&!n.accountRoute&&n.id!==DOJO_RUNTIME_NODE_ID).map(n=>{
 const action=mapLeafAction(site,n,{local:true,approved:false});const codes=n.issues.map(i=>i.code)
 return {id:n.id,label:n.label,pageId:pageOfNode(graph,n),codes,kind:action?.kind==='local'?'repair':n.issues.every(i=>isOwnerAssumption(i,n))?'owner':'unqualified',details:n.issues.map(i=>i.message)} as QualityLeaf
 })
 const layout=leaves.find(n=>n.id===RESPONSIVE_LEAF_ID)
 return {pageCount:pages.length,emptyPages:pages.filter(p=>leaves.some(n=>n.pageId===p.id&&n.codes.includes('EMPTY_PAGE'))||(!p.sections.length&&!p.moduleId)).map(p=>p.name),activePage,leaves,layout:layout?.codes.includes('RESPONSIVE_GEOMETRY_FAIL')?'measured-failure':layout?.codes.includes('RESPONSIVE_UNVERIFIED')||!graph.nodeMap[RESPONSIVE_LEAF_ID]?'not-verified':'no-recorded-failure',localRepairs:leaves.filter(n=>n.kind==='repair').length,ownerInputs:leaves.filter(n=>n.kind==='owner').length,unqualified:leaves.filter(n=>n.kind==='unqualified').length}
}
export function qualityReply(a:QualityAudit){const copy=a.leaves.filter(n=>n.codes.includes('EMPTY_COPY')).length,brand=a.leaves.filter(n=>n.codes.includes('BRAND_KIT_INPUT')||n.id==='leaf-brand-logo').length,media=a.leaves.filter(n=>n.codes.includes('MISSING_MEDIA')||n.codes.includes('INVALID_MEDIA_URL')).length;return `I checked ${a.pageCount} page${a.pageCount===1?'':'s'}. ${a.emptyPages.length?a.emptyPages.length+' empty pages: '+a.emptyPages.join(', ')+'. ':''}${copy} missing copy leaves, ${brand} brand leaves and ${media} media leaves need review. ${a.localRepairs} style issues have a deterministic repair; ${a.ownerInputs} leaves need owner input; ${a.unqualified} checks remain unqualified. ${a.layout==='measured-failure'?'Actual responsive measurements found layout failures.':a.layout==='not-verified'?'Responsive layout has not been independently measured.':'No failure is recorded in the current responsive evidence.'} ${a.localRepairs?'Say “Fix all eligible issues” to run Neo. ':''}Open the dependency details below. This is a measured completeness/readability review, not an aesthetic score.`}
export function selectedRepairIds(site:Site,graph:DependencyCompileResult,items:readonly SelectedElement[]){const ids=new Set(items.map(i=>i.id)),page=getActivePage(site).id;return Object.values(graph.nodeMap).filter(n=>n.elementId&&ids.has(n.elementId)&&(!pageOfNode(graph,n)||pageOfNode(graph,n)===page)&&mapLeafAction(site,n,{local:true,approved:false})?.kind==='local').map(n=>n.id).sort()}
export function availableFeaturePrompts(site:Site){const installed=new Set([...(site.modules??[]).map(m=>m.type==='app-workspace'?'workspace':m.type),...(site.dojoIntent?.installed??[])]),excluded=new Set([...(site.dojoIntent?.excluded??[]),...(site.dojoIntent?.uncertain??[])]);return GENERAL_CAPABILITIES.filter(c=>LOCAL_GOAL_CAPABILITIES.has(c.id)&&!installed.has(c.id)&&!excluded.has(c.id)).map(c=>({name:c.label,prompt:'Add '+(c.id==='workspace'?'workspace':c.id)}))}
