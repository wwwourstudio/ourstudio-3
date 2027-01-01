import type {Site} from '../builderData'
import {buildDependencyMap} from '../dependencyMap'
import {composeOwnerBlog} from '../localBoundBlog'
import {verifyBoundBlogRenderer} from '../previewBoundBlog'
import {runBoundBlogInstall,BLOG_GRAPH_RECIPE,BLOG_GRAPH_NODES} from '../localGoalPassClient'
import {copyDigest,copyScope} from '../localCopyEdit'
import {privateVersionSnapshotDigest} from '../privateProjectManifest'
import {canonicalJson} from '../releaseProtocol'
import {assertProjectGraphAccess,type ProjectGraphAccess} from './identity'
import {exactSavedSite} from './site-operation'
import {sealSiteOperationReceipt,type SavedSiteDescriptor} from './site-operation-contract'
import {SITE_BLOG_OPERATION,validSiteBlogOperation,type SiteBlogOperation,type BlogInstallParams,type SiteBlogEdit} from './site-blog-contract'
function blogShape(site:Site,params:BlogInstallParams){
 const before=buildDependencyMap(site),candidate=composeOwnerBlog(site,params),after=buildDependencyMap(candidate)
 const page=after.root.children.filter(n=>n.kind==='page'&&n.pageId===candidate.activePageId)
 const view=page[0]?.children.flatMap(n=>n.children).filter(n=>n.id==='leaf-view-'+params.slug+'-0'&&n.kind==='leaf')??[]
 const article=page[0]?.children.flatMap(n=>n.children).filter(n=>n.elementId==='mod-'+params.slug+'-post-first-article')??[]
 if(before.root.id!=='site-root'||page.length!==1||view.length!==1||article.length!==1||[page[0].id,view[0].id,article[0].id].some(id=>before.nodeMap[id])||!verifyBoundBlogRenderer(candidate,params))throw Error('Exact new blog route, article or reader leaf cannot be independently rendered.')
 return {candidate,parentNodeId:'site-root' as const,pageNodeId:page[0].id,leafId:view[0].id,articleNodeId:article[0].id}
}
function checkReservedRoute(descriptor:SavedSiteDescriptor,params:BlogInstallParams){
 if(descriptor.version.capabilityBindings?.archive?.some(r=>r.binding.id===params.slug)||descriptor.version.capabilityBindings?.active?.some(r=>r.id===params.slug))throw Error('That route has an existing or archived capability binding. Choose a new route.')
}
export function proposeBlogOperation(descriptor:SavedSiteDescriptor,params:BlogInstallParams,scope:{projectId:string;graphRevision:number;siteVersion:number;siteVersionDigest:string}):SiteBlogOperation{
 checkReservedRoute(descriptor,params)
 const {candidate:_,...binding}=blogShape(descriptor.version.site,params)
 return {operation:SITE_BLOG_OPERATION,...scope,...binding,params}
}
export function reconstructBlogInstall(site:Site,request:SiteBlogOperation,descriptor?:SavedSiteDescriptor){
 if(!validSiteBlogOperation(request))throw Error('Invalid blog operation binding.')
 if(descriptor)checkReservedRoute(descriptor,request.params)
 const shape=blogShape(site,request.params)
 if(shape.parentNodeId!==request.parentNodeId||shape.pageNodeId!==request.pageNodeId||shape.leafId!==request.leafId||shape.articleNodeId!==request.articleNodeId)throw Error('Blog parent or exact output leaf changed. No worker assigned.')
 const expected:SiteBlogEdit={id:'section-mod-'+request.params.slug,key:'feature',value:'blog'}
 return {...shape,expected,params:request.params}
}
export async function qualifyProjectSiteBlog(access:ProjectGraphAccess,request:SiteBlogOperation,descriptor:SavedSiteDescriptor,current:()=>boolean,signal:AbortSignal,onDispatch?:(id:string)=>void){
 const check=()=>{assertProjectGraphAccess(access);if(signal.aborted||!current())throw Error('Blog scope changed or cancelled. No candidate adopted.')}
 check()
 if(!validSiteBlogOperation(request)||request.projectId!==access.identity.projectId||request.siteVersion!==descriptor.index||request.siteVersionDigest!==access.siteVersion?.digest)throw Error('Unbound or stale site operation. No Neo worker assigned.')
 const site=structuredClone(await exactSavedSite(access,descriptor,current)),{candidate,expected,params}=reconstructBlogInstall(site,request,descriptor),scope=await copyScope(site,access.identity.projectId,descriptor.index,access.ownerUid);check()
 const {result,evidence,requestId,policy}=await runBoundBlogInstall(site,params,access.identity.projectId,descriptor.index,access.ownerUid,signal,onDispatch);check()
 const candidateDigest=await copyDigest(candidate),resultDigest=await copyDigest({scope,params,candidateDigest})
 if(canonicalJson(result.scope)!==canonicalJson(scope)||canonicalJson(result.params)!==canonicalJson(params)||canonicalJson(result.candidate)!==canonicalJson(candidate)||result.candidateDigest!==candidateDigest||result.resultDigest!==resultDigest||evidence.recipe!==BLOG_GRAPH_RECIPE||evidence.status!=='verified-to-commit'||evidence.scopeDigest!==await copyDigest(scope)||evidence.graphDigest!==await copyDigest({recipe:BLOG_GRAPH_RECIPE,nodes:BLOG_GRAPH_NODES,policy})||!verifyBoundBlogRenderer(result.candidate,params))throw Error('Independent blog result evidence failed.')
 const checks=[evidence.scopeDigest,await copyDigest(params),await copyDigest(result),resultDigest],notes:{node:string;receipt:string}[]=[]
 for(const [i,stage] of BLOG_GRAPH_NODES.entries()){
  const actual=evidence.notes[i],parents=stage.deps.map(id=>notes.find(n=>n.node===id)?.receipt),receipt=await copyDigest({recipe:BLOG_GRAPH_RECIPE,graphDigest:evidence.graphDigest,scopeDigest:evidence.scopeDigest,node:stage.id,parents,checked:checks[i]})
  if(actual?.node!==stage.id||actual.state!=='verified'||actual.receipt!==receipt||parents.some(p=>!p))throw Error('Independent blog prerequisite receipt verification failed.')
  notes.push({node:stage.id,receipt})
 }
 await access.revalidate();check()
 if(await privateVersionSnapshotDigest(descriptor.version)!==request.siteVersionDigest||evidence.notes.length!==notes.length)throw Error('Saved site descriptor or blog evidence changed.')
 return sealSiteOperationReceipt({kind:'neo-site-blog-candidate',scopeDigest:access.identity.scopeDigest,cloudRevision:access.cloudRevision,request:structuredClone(request),edit:expected,baseSiteDigest:scope.siteDigest,candidateSiteDigest:candidateDigest,requestId,resultDigest,graphDigest:evidence.graphDigest,scopeReceiptDigest:evidence.scopeDigest,notes})
}
