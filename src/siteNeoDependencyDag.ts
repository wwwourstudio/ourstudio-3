import {createForegroundContrastGpu,type ContrastGpuEvidence} from './foregroundContrastGpu'
import {appendRequestedPreviewPages,hasRequestedPage,requestedPageRole} from './requestedPreviewPages'
import {canonicalJson} from './releaseProtocol'
import {copyScope} from './localCopyEdit'
import {bindAxiomInstancePair} from './axiomSiteInstance'
import {buildDependencyMap,fixDependencyNode,type DependencyCompileResult,type DepNode} from './dependencyMap'
import {isOwnerAssumption} from './humanDependencyWork'
import {mapLeafAction} from './mapLeafAction'
import {withLocalMatrixLease} from './localMatrixPolicy'
import {runDisposableNeoWorker} from './neoWorkerPool'
import {NEO_DAG_LIMITS,NEO_SITE_DAG_LIMITS,NeoDagExecutionError,runNeoDependencyDagTranches,type NeoDagScope,type NeoDagPlan,type NeoDagNode,type NeoDagAction,type NeoDagVerification,type NeoDagReport,type NeoDagOptions} from './neoDependencyDag'
import {SITE_NEO_RECIPES,collapseSiteNeoNotes,evaluateSiteNeoLeaf,type SiteNeoInput,type SiteNeoNote,type SiteNeoLeafSnapshot} from './siteNeoDagRecipes'
import type {Site} from './builderData'
export type {SiteNeoInput,SiteNeoNote,SiteFinding,SiteStylePatch} from './siteNeoDagRecipes'
export type SiteNeoPlan=NeoDagPlan<SiteNeoInput>
export type SiteNeoReport=NeoDagReport<SiteNeoNote>
export type SiteNeoMode='audit'|'repair'
export type SiteNeoEscalation={nodeId:string;dependencyId:string;label:string;code:string;disposition:'owner-input'|'dojo-plan-required'|'retry-worker';evidence:'required-owner-input'|'unqualified-dependency'|'worker-failure';requiredFacts:string[];verifiedNeighbors:{nodeId:string;receiptDigest:string}[]}
const safe=(id:unknown):id is string=>typeof id==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,179}$/.test(id)&&!['constructor','prototype','__proto__'].includes(id)
const same=(a:unknown,b:unknown)=>canonicalJson(a)===canonicalJson(b)
const issueKeys=(graph:DependencyCompileResult)=>new Set(Object.values(graph.nodeMap).filter(n=>!n.accountRoute).flatMap(n=>n.issues.map(i=>n.id+':'+i.id+':'+i.code)))
export async function bindSiteNeoDagScope(site:Site,projectId:string,revision:number,owner:string|null):Promise<NeoDagScope>{const [copy,pair]=await Promise.all([copyScope(site,projectId,revision,owner),bindAxiomInstancePair('site',owner===null?'guest':'private:'+owner,projectId)]);return {...copy,dojoInstanceId:pair.dojoInstanceId,siteNeoInstanceId:pair.neoInstanceId}}
export function planSiteNeoDag(site:Site,scope:NeoDagScope,options:{mode:SiteNeoMode;nodeIds?:readonly string[]}):SiteNeoPlan{
 const graph=buildDependencyMap(site),requested=options.nodeIds??Object.values(graph.nodeMap).filter(n=>!n.accountRoute&&n.issues.length).map(n=>n.id),included=new Set<string>()
 const wanted=new Set<string>(requested.length?requested:[graph.root.id]);for(const id of wanted){const n=graph.nodeMap[id];if(!n||n.accountRoute||!safe(id))throw Error('Unknown or account-only dependency: '+id);let at:string|null=id;while(at){included.add(at);at=graph.parentMap[at]??null}}
 if(included.size>NEO_SITE_DAG_LIMITS.nodes)throw Error('This graph exceeds the 4,096-node foreground safety budget. No dependency started.')
 const nodes:NeoDagNode<SiteNeoInput>[]=[...included].sort().map(id=>{const n=graph.nodeMap[id],deps=n.children.filter(c=>included.has(c.id)).map(c=>c.id).sort();const repair=options.mode==='repair'&&wanted.has(id)&&n.issues.length;return {id,deps,recipe:repair?(mapLeafAction(site,n,{local:true,approved:false})?.kind==='local'?(n.issues.some(i=>i.code==='DOJO_PAGE_MISSING')?'site-page-route-repair':'site-style-repair'):'site-requirement-check'):wanted.has(id)?'site-node-check':'site-note-merge',input:{dependencyId:id}}})
 return {scope,nodes}
}
/** Dojo compiles the base graph once and supplies the minimal per-leaf snapshot.
 * Only a qualified repair gets the three scalar style values it needs. */
export function siteNeoLeafSnapshot(site:Site,node:DepNode|undefined):SiteNeoLeafSnapshot|null{if(!node||node.accountRoute)return null;const action=node.issues.length?mapLeafAction(site,node,{local:true,approved:false}):null,status=!node.issues.length?'healthy':action?.kind==='local'?'repair-eligible':node.issues.every(i=>isOwnerAssumption(i,node))?'owner-input':'unqualified',style=status==='repair-eligible'&&node.elementId?site.styles[node.elementId]:null;return {dependencyId:node.id,label:node.label,elementId:node.elementId??null,status,issues:node.issues.map(i=>({code:i.code,message:i.message})),style:style?{fontSize:style.fontSize,color:style.color,backgroundColor:style.backgroundColor}:null,...(status==='repair-eligible'&&node.issues.some(i=>i.code==='DOJO_PAGE_MISSING')?{page:requestedPageRole(node.id.replace(/^leaf-dojo-/,'').replaceAll('--',':'))}:{})}}
export async function verifySiteNeoLeaf(site:Site,graph:DependencyCompileResult,action:NeoDagAction<SiteNeoInput,SiteNeoNote>,result:NeoDagVerification<SiteNeoNote>,compute?:ContrastGpuEvidence){
 try{const n=graph.nodeMap[action.node.input.dependencyId],leaf=siteNeoLeafSnapshot(site,n),expected=evaluateSiteNeoLeaf(leaf,action);const {compute:claimed,...actualNote}=result.note;if(claimed&&(!compute||!same(claimed,compute))||compute&&result.status==='verified'&&action.node.recipe==='site-style-repair'&&!claimed)return false;if(!same(expected,{...result,note:actualNote}))return false
  if(result.status==='verified'&&action.node.recipe==='site-page-route-repair'){const candidate=n&&fixDependencyNode(site,n);const patch=result.note.pagePatches?.find(p=>p.sourceDependencyId===n?.id);if(!candidate||candidate.site===site||!patch||!hasRequestedPage(candidate.site,n!.id.replace(/^leaf-dojo-/,'').replaceAll('--',':'))||!candidate.site.pages?.some(p=>p.id===patch.pageId))return false}
  if(result.status==='verified'&&action.node.recipe==='site-style-repair'){
   const actual=n&&fixDependencyNode(site,n);if(!actual||actual.site===site||!n.elementId)return false
   const patch=result.note.patches.find(p=>p.sourceDependencyId===n.id);if(!patch||patch.elementId!==n.elementId||!same({...site.styles[n.elementId],...patch.changes},actual.site.styles[n.elementId]))return false
  }
  return true
 }catch{return false}
}
function assembleSiteNeoCandidate(site:Site,report:SiteNeoReport,allowPartial=false){
 if(!report.complete&&!allowPartial)return {site,verified:false,fixedNodeIds:[] as string[],reason:'A requested dependency failed or is blocked; no candidate assembled.'}
 const receipts=report.outcomes.flatMap(o=>o.status==='verified'||o.status==='reused'?[o.receipt]:[]),referenced=new Set(receipts.flatMap(r=>r.childReceipts.map(c=>c.nodeId))),roots=receipts.filter(r=>!referenced.has(r.nodeId));let note:SiteNeoNote
 try{note=collapseSiteNeoNotes(roots)}catch{return {site,verified:false,fixedNodeIds:[] as string[],reason:'Verified roots have conflicting patches.'}}
 const styles={...site.styles};for(const p of note.patches)styles[p.elementId]={...styles[p.elementId],...p.changes}
 let candidate=note.patches.length?{...site,styles}:site;const pagePatches=note.pagePatches??[];if(pagePatches.length){if(!candidate.dojoIntent)return {site,verified:false,fixedNodeIds:[] as string[],reason:'Page scope unavailable.'};candidate=appendRequestedPreviewPages(candidate,candidate.dojoIntent,{only:pagePatches.map(p=>p.pageId)});if(pagePatches.some(p=>!hasRequestedPage(candidate,p.sourceDependencyId.replace(/^leaf-dojo-/,'').replaceAll('--',':'))))return {site,verified:false,fixedNodeIds:[] as string[],reason:'Exact requested route missing after assembly.'}}const before=issueKeys(buildDependencyMap(site)),after=buildDependencyMap(candidate)
 const allowedNewPageIssue=(id:string,code:string)=>pagePatches.some(p=>id===p.sourceDependencyId&&code==='DOJO_DECLARED'||after.nodeMap[id]?.pageId===p.pageId&&['OWNER_COLLECTION_PENDING','OWNER_SERVICE_PENDING','EMPTY_COPY'].includes(code));if(Object.values(after.nodeMap).some(n=>n.issues.some(i=>!before.has(n.id+':'+i.id+':'+i.code)&&!(i.severity==='warning'&&allowedNewPageIssue(n.id,i.code))))||note.patches.some(p=>after.nodeMap[p.sourceDependencyId]?.issues.length!==0))return {site,verified:false,fixedNodeIds:[] as string[],reason:'Merged static candidate regressed or retained a repaired dependency.'}
 return {site:candidate,verified:true,fixedNodeIds:[...note.patches.map(p=>p.sourceDependencyId),...pagePatches.map(p=>p.sourceDependencyId)],reason:'Static dependency candidate independently checked; requested route layout only. Owner content, rendered geometry and publication remain separate.'}
}
function escalationsFor(plan:SiteNeoPlan,report:SiteNeoReport,graph:DependencyCompileResult):SiteNeoEscalation[]{
 const verified=report.outcomes.filter(o=>o.status==='verified'||o.status==='reused'),rows=new Map<string,SiteNeoEscalation>()
 const add=(nodeId:string,dependencyId:string,code:string)=>{
  const actual=graph.nodeMap[dependencyId],parent=graph.parentMap[dependencyId],neighbors=new Set(parent?graph.nodeMap[parent]?.children.map(n=>n.id)??[]:[])
  // Both actual neighboring graph leaves and siblings in the admitted DAG
  // may provide exact receipts for Dojo's next planning decision.
  for(const successor of plan.nodes.filter(n=>n.deps.includes(nodeId)))for(const sibling of successor.deps)if(sibling!==nodeId)neighbors.add(sibling)
  const disposition=code==='owner-input-required'?'owner-input':/worker|deadline|cancelled/.test(code)?'retry-worker':'dojo-plan-required'
  rows.set(dependencyId,{nodeId,dependencyId,label:actual?.label??dependencyId,code,disposition,evidence:disposition==='owner-input'?'required-owner-input':disposition==='retry-worker'?'worker-failure':'unqualified-dependency',requiredFacts:disposition==='owner-input'?(actual?.issues.filter(issue=>isOwnerAssumption(issue,actual!)).map(issue=>issue.message)??[]):[],verifiedNeighbors:verified.flatMap(o=>(o.status==='verified'||o.status==='reused')&&(neighbors.has(o.nodeId)||o.nodeId===parent)?[{nodeId:o.nodeId,receiptDigest:o.receipt.digest}]:[])})
 }
 for(const o of report.outcomes){if(o.status==='failed'||o.status==='cancelled'){const id=plan.nodes.find(n=>n.id===o.nodeId)?.input.dependencyId??o.nodeId;add(o.nodeId,id,o.code)}else if(o.status==='verified'||o.status==='reused')for(const f of o.receipt.note.findings)if((f.status==='owner-input'||f.status==='unqualified')&&!rows.has(f.dependencyId))add(o.nodeId,f.dependencyId,f.status==='owner-input'?'owner-input-required':'dojo-decision-required')}
 return [...rows.values()]
}
/** One origin-wide Matrix lease for all bounded tranches; only each admitted leaf
 * runs its own disposable Neo; a compatible foreground contrast leaf may use local WebGPU. All unresolved facts are handed back to
 * Dojo, never inferred by a worker. A verified observation is not a repair. */
export async function runSiteNeoDependencyDag(site:Site,plan:SiteNeoPlan,options:NeoDagOptions<SiteNeoNote>&{projectId:string;revision:number;owner:string|null}){
 const snapshot=structuredClone(site),scope=await bindSiteNeoDagScope(snapshot,options.projectId,options.revision,options.owner)
 if(!same(scope,plan.scope)||!options.isCurrent())throw Error('The current owner or site revision changed. No dependency started.')
 for(const node of plan.nodes)if(!SITE_NEO_RECIPES.includes(node.recipe as typeof SITE_NEO_RECIPES[number])||!safe(node.input?.dependencyId))throw Error('Unknown deterministic site recipe. No dependency started.')
 const graph=buildDependencyMap(snapshot),leaves=new Map<string,SiteNeoLeafSnapshot|null>();const leafFor=(id:string)=>{if(!leaves.has(id))leaves.set(id,siteNeoLeafSnapshot(snapshot,graph.nodeMap[id]));return leaves.get(id)??null}
 return withLocalMatrixLease(async()=>{
  const gpu=createForegroundContrastGpu(options.isCurrent,options.signal),gpuEvidence=new Map<string,ContrastGpuEvidence>();try{const report=await runNeoDependencyDagTranches(plan,{
   run:async(action,context)=>{
    const leaf=leafFor(action.node.input.dependencyId);if(new TextEncoder().encode(canonicalJson({leaf,action})).length>NEO_DAG_LIMITS.nodeInputBytes)throw new NeoDagExecutionError('node-input-budget','Atomic leaf input exceeds the local Matrix byte budget.')
    const compute=action.node.recipe==='site-style-repair'&&leaf?.status==='repair-eligible'&&leaf.style?.backgroundColor&&leaf.issues.some(i=>i.code==='CONTRAST_FAIL'||i.code==='CONTRAST_LOW')?await gpu.choose(leaf.style.backgroundColor,context.signal):null;if(context.signal.aborted||!options.isCurrent())throw Error('cancelled');if(compute)gpuEvidence.set(action.node.id,compute);return runDisposableNeoWorker<NeoDagVerification<SiteNeoNote>>({createWorker:()=>new Worker(new URL('./siteNeoDependencyDag.worker.ts',import.meta.url),{type:'module',name:action.neoId}),requestId:context.executionId,payload:{requestId:context.executionId,leaf,action,...(compute?{compute}:{})},signal:context.signal,deadlineMs:context.deadlineMs,errorMessage:'Neo dependency unavailable: '+action.node.id,validateProgress:progress=>same(progress,{phase:'started',nodeId:action.node.id,neoId:action.neoId,executionId:context.executionId}),onProgress:()=>context.observeWorkerStart(),extractResult:data=>data.result as NeoDagVerification<SiteNeoNote>|undefined})
   },verify:(action,result)=>verifySiteNeoLeaf(snapshot,graph,action,result,gpuEvidence.get(action.node.id))
  },options)
  const denied={site:snapshot,verified:false,fixedNodeIds:[] as string[],reason:'The site scope changed; no candidate assembled.'};const candidate=options.isCurrent()?assembleSiteNeoCandidate(snapshot,report):denied;const partialCandidate=options.isCurrent()&&!report.outcomes.some(o=>o.status==='cancelled')?assembleSiteNeoCandidate(snapshot,report,true):denied;const escalations=escalationsFor(plan,report,graph)
  return {report,candidate,partialCandidate,escalations,decisionProvenance:{verifiedDeterministicEvidence:true,learnedInferencePerformed:false,creativeChoicePerformed:false,ownerFactsInferred:false},requirementsComplete:report.complete&&escalations.length===0&&candidate.verified}}finally{gpu.close()}
 })
}
