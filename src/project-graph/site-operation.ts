import {getActivePage} from '../builderData'
import {buildDependencyMap,type DepNode} from '../dependencyMap'
import {privateVersionSnapshotDigest} from '../privateProjectManifest'
import {copyDigest,copyScope} from '../localCopyEdit'
import {literalStyleProposal,applyStyleProposal,type StyleEdit} from '../localStyleEdit'
import {verifyStyleRenderer} from '../previewStyleEdit'
import {runLocalStyleEdit,STYLE_GRAPH_NODES,STYLE_GRAPH_RECIPE} from '../localCompute'
import {assertProjectGraphAccess,type ProjectGraphAccess} from './identity'
import {sealSiteOperationReceipt,validSiteColorOperation,SITE_COLOR_OPERATION,type SavedSiteDescriptor,type SiteColorOperation} from './site-operation-contract'
/** Actual rendered dependency graph only. A planned record, label, protected
 * source ID or another site's similarly named leaf is never executable. */
function boundLeaf(node:DepNode|undefined,pageId:string){return node?.kind==='leaf'&&!node.children.length&&!node.requirementIds?.length&&!node.accountRoute&&node.pageId===pageId&&(node.elementId==='hero-title'||node.elementId==='hero-subtitle')?node:null}
export async function exactSavedSite(access:ProjectGraphAccess,descriptor:SavedSiteDescriptor,current:()=>boolean){
 assertProjectGraphAccess(access);if(!current()||!access.siteVersion||descriptor.index!==access.siteVersion.index||await privateVersionSnapshotDigest(descriptor.version)!==access.siteVersion.digest)throw Error('Exact current saved owner site version unavailable. Save or reopen the current site before running a graph operation.')
 await access.revalidate();if(!current())throw Error('Site operation scope changed.')
 return descriptor.version.site
}
export async function listProjectSiteOperations(access:ProjectGraphAccess,graphRevision:number,descriptor:SavedSiteDescriptor,current:()=>boolean){
 const site=await exactSavedSite(access,descriptor,current),pageId=getActivePage(site).id
 const leaves=Object.values(buildDependencyMap(site).nodeMap).filter(n=>boundLeaf(n,pageId))
 return leaves.map(node=>({operation:SITE_COLOR_OPERATION,projectId:access.identity.projectId,graphRevision,siteVersion:descriptor.index,siteVersionDigest:access.siteVersion!.digest,leafId:node.id,label:node.label}))
}
/** Shared deterministic reconstruction; no worker or external action. */
export function reconstructSiteColor(site:import('../builderData').Site,request:SiteColorOperation){
 const pageId=getActivePage(site).id,node=boundLeaf(buildDependencyMap(site).nodeMap[request.leafId],pageId)
 if(!node)throw Error('This exact rendered site graph leaf has no qualified color operation binding. No worker assigned.')
 const prompt='Set '+(node.elementId==='hero-title'?'headline':'subtitle')+' color to '+request.color,expected=literalStyleProposal(site,[],prompt)
 if(!expected||expected.id!==node.elementId||!verifyStyleRenderer(site,expected))throw Error('The exact leaf color proposal cannot be independently rendered. No Neo worker assigned.')
 const candidate=applyStyleProposal(site,expected),issues=(s:typeof site)=>new Set(Object.values(buildDependencyMap(s).nodeMap).flatMap(n=>n.issues.map(i=>JSON.stringify([n.id,i.id,i.code,i.severity])))),prior=issues(site)
 if([...issues(candidate)].some(x=>!prior.has(x)))throw Error('The proposed color introduces a new rendered dependency diagnostic. No Neo worker assigned.')
 return {prompt,expected,candidate}
}
export async function qualifyProjectSiteColor(access:ProjectGraphAccess,request:SiteColorOperation,descriptor:SavedSiteDescriptor,current:()=>boolean,signal:AbortSignal,onDispatch?:(id:string)=>void){
 const check=()=>{assertProjectGraphAccess(access);if(signal.aborted||!current())throw Error('Site operation scope changed or cancelled. No candidate adopted.')}
 check();if(!validSiteColorOperation(request)||request.projectId!==access.identity.projectId||request.siteVersion!==descriptor.index||request.siteVersionDigest!==access.siteVersion?.digest)throw Error('Unbound or stale site operation. No Neo worker assigned.')
 const site=structuredClone(await exactSavedSite(access,descriptor,current));check()
 const {prompt,expected,candidate}=reconstructSiteColor(site,request)
 const result=await runLocalStyleEdit(site,[],prompt,expected,access.identity.projectId,descriptor.index,access.ownerUid,{signal,onDispatch});check()
 const {edit,execution}=result,scope=await copyScope(site,access.identity.projectId,descriptor.index,access.ownerUid),evidence=execution.graph
 if(JSON.stringify(edit)!==JSON.stringify(expected)||!execution.verified||execution.operation!=='style'||execution.projectId!==scope.projectId||execution.baseVersion!==scope.baseVersion||execution.ownerScope!==scope.ownerScope||execution.siteDigest!==scope.siteDigest||execution.pageId!==scope.pageId||execution.resultDigest!==await copyDigest({scope,edit})||evidence.recipe!==STYLE_GRAPH_RECIPE||evidence.status!=='verified-to-commit'||evidence.scopeDigest!==await copyDigest(scope)||evidence.graphDigest!==await copyDigest({recipe:STYLE_GRAPH_RECIPE,nodes:STYLE_GRAPH_NODES,policy:execution.policy})||!verifyStyleRenderer(site,edit))throw Error('Independent site operation evidence failed.')
 const checks=[evidence.scopeDigest,await copyDigest(expected),await copyDigest({scope,edit,resultDigest:execution.resultDigest}),execution.resultDigest],notes:{node:string;receipt:string}[]=[]
 for(const [i,stage] of STYLE_GRAPH_NODES.entries()){
  const actual=evidence.notes[i],parents=stage.deps.map(id=>notes.find(n=>n.node===id)?.receipt),receipt=await copyDigest({recipe:STYLE_GRAPH_RECIPE,graphDigest:evidence.graphDigest,scopeDigest:evidence.scopeDigest,node:stage.id,parents,checked:checks[i]})
  if(actual?.node!==stage.id||actual.state!=='verified'||actual.receipt!==receipt||parents.some(p=>!p))throw Error('Independent prerequisite receipt verification failed.')
  notes.push({node:stage.id,receipt})
 }
 await access.revalidate();check()
 if(await privateVersionSnapshotDigest(descriptor.version)!==request.siteVersionDigest||evidence.notes.length!==notes.length)throw Error('Saved site descriptor or worker graph changed.')
 const receipt=await sealSiteOperationReceipt({kind:'neo-site-color-candidate',scopeDigest:access.identity.scopeDigest,cloudRevision:access.cloudRevision,request:structuredClone(request),edit:edit as StyleEdit,baseSiteDigest:scope.siteDigest,candidateSiteDigest:await copyDigest(candidate),requestId:execution.requestId,resultDigest:execution.resultDigest,graphDigest:evidence.graphDigest,scopeReceiptDigest:evidence.scopeDigest,notes})
 check();return receipt
}
