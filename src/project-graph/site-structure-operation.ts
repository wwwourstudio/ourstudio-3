import {getActivePage,type Site} from '../builderData'
import {buildDependencyMap} from '../dependencyMap'
import {applyDojoGraphEdit,planDojoGraphEdit,verifyDojoGraphRenderer,type GraphEditPlan} from '../dojoGraphEdit'
import {runBoundStructureEdit,STRUCTURE_GRAPH_RECIPE,STRUCTURE_GRAPH_NODES} from '../dojoGraphEditClient'
import {copyDigest,copyScope} from '../localCopyEdit'
import {privateVersionSnapshotDigest} from '../privateProjectManifest'
import {canonicalJson} from '../releaseProtocol'
import {assertProjectGraphAccess,type ProjectGraphAccess} from './identity'
import {exactSavedSite} from './site-operation'
import {sealSiteOperationReceipt,type SavedSiteDescriptor} from './site-operation-contract'
import {SITE_STRUCTURE_OPERATION,CONTACT_SECTION_EDIT,validContactSectionBody,validSiteStructureOperation,type SiteStructureOperation} from './site-structure-contract'

/** Reuse the actual existing contact renderer. No provider, service, public
 * endpoint or arbitrary page/component source generation qualifies here. */
function contactShape(site:Site,body:string){
 if(!validContactSectionBody(body))throw Error('Give exact approved public text for the contact section in quotation marks. No graph changed.')
 const page=getActivePage(site),before=buildDependencyMap(site),parent=before.nodeMap['page-'+page.id]
 if(page.moduleId||parent?.kind!=='page'||parent.pageId!==page.id)throw Error('Open an existing normal website page. No worker assigned.')
 if((site.pages??[page]).some(p=>p.sections.includes('contact')))throw Error('A contact section already exists; edit its exact existing leaf instead. No worker assigned.')
 const retained=site.textOverrides['contact-body'];if(retained?.trim()&&retained!==body)throw Error('Existing retained contact text differs. Review the retained content before placing this component. No worker assigned.')
 const decision=planDojoGraphEdit(site,[],'Add a contact section with "'+body+'"')
 if(decision?.plan?.kind!=='structure'||decision.plan.section!=='contact'||decision.plan.placement!=='section'||decision.plan.body!==body)throw Error(decision?.question??'Contact component placement is not qualified.')
 const plan=decision.plan,candidate=applyDojoGraphEdit(site,plan),after=buildDependencyMap(candidate),nextParent=after.nodeMap[parent.id]
 const regions=nextParent?.children.filter(n=>n.elementId==='section-contact'&&n.pageId===page.id)??[]
 const leaf=regions[0]?.children.filter(n=>n.kind==='leaf'&&!n.children.length&&n.elementId==='contact-body'&&n.pageId===page.id)??[]
 if(regions.length!==1||leaf.length!==1||before.nodeMap[regions[0].id]||before.nodeMap[leaf[0].id]||!verifyDojoGraphRenderer(site,candidate,plan))throw Error('The exact new contact component and body leaf cannot be independently rendered.')
 const prior=new Set(Object.values(before.nodeMap).flatMap(n=>n.issues.map(i=>JSON.stringify([n.id,i.id,i.code,i.severity]))))
 if(Object.values(after.nodeMap).some(n=>n.issues.some(i=>!prior.has(JSON.stringify([n.id,i.id,i.code,i.severity])))))throw Error('Adding the contact section introduces a new dependency diagnostic. No worker assigned.')
 return {candidate,plan,parentPageId:page.id,parentNodeId:parent.id,sectionNodeId:regions[0].id,leafId:leaf[0].id}
}
export function proposeContactSectionOperation(site:Site,body:string,scope:{projectId:string;graphRevision:number;siteVersion:number;siteVersionDigest:string}):SiteStructureOperation{
 const {candidate:_,plan:__,...binding}=contactShape(site,body)
 return {operation:SITE_STRUCTURE_OPERATION,...scope,...binding,body}
}
export function reconstructContactSection(site:Site,request:SiteStructureOperation){
 if(!validSiteStructureOperation(request))throw Error('Invalid contact placement binding.')
 const shape=contactShape(site,request.body)
 if(shape.parentPageId!==request.parentPageId||shape.parentNodeId!==request.parentNodeId||shape.sectionNodeId!==request.sectionNodeId||shape.leafId!==request.leafId)throw Error('Contact placement or output leaf changed. No worker assigned.')
 return {...shape,expected:CONTACT_SECTION_EDIT}
}
export async function qualifyProjectSiteStructure(access:ProjectGraphAccess,request:SiteStructureOperation,descriptor:SavedSiteDescriptor,current:()=>boolean,signal:AbortSignal,onDispatch?:(id:string)=>void){
 const check=()=>{assertProjectGraphAccess(access);if(signal.aborted||!current())throw Error('Site structure scope changed or cancelled. No candidate adopted.')}
 check()
 if(!validSiteStructureOperation(request)||request.projectId!==access.identity.projectId||request.siteVersion!==descriptor.index||request.siteVersionDigest!==access.siteVersion?.digest)throw Error('Unbound or stale site operation. No worker assigned.')
 const site=structuredClone(await exactSavedSite(access,descriptor,current)),{candidate,plan,expected}=reconstructContactSection(site,request),scope=await copyScope(site,access.identity.projectId,descriptor.index,access.ownerUid);check()
 const {result,evidence,requestId,policy}=await runBoundStructureEdit(site,plan,access.identity.projectId,descriptor.index,access.ownerUid,signal,onDispatch);check()
 const candidateDigest=await copyDigest(candidate),resultDigest=await copyDigest({scope,plan,candidateDigest})
 if(canonicalJson(result.scope)!==canonicalJson(scope)||canonicalJson(result.plan)!==canonicalJson(plan)||canonicalJson(result.candidate)!==canonicalJson(candidate)||result.candidateDigest!==candidateDigest||result.resultDigest!==resultDigest||evidence.recipe!==STRUCTURE_GRAPH_RECIPE||evidence.status!=='verified-to-commit'||evidence.scopeDigest!==await copyDigest(scope)||evidence.graphDigest!==await copyDigest({recipe:STRUCTURE_GRAPH_RECIPE,nodes:STRUCTURE_GRAPH_NODES,policy})||!verifyDojoGraphRenderer(site,result.candidate,plan))throw Error('Independent structure result evidence failed.')
 const checks=[evidence.scopeDigest,await copyDigest(plan),await copyDigest(result),resultDigest],notes:{node:string;receipt:string}[]=[]
 for(const [i,stage] of STRUCTURE_GRAPH_NODES.entries()){
  const actual=evidence.notes[i],parents=stage.deps.map(id=>notes.find(n=>n.node===id)?.receipt),receipt=await copyDigest({recipe:STRUCTURE_GRAPH_RECIPE,graphDigest:evidence.graphDigest,scopeDigest:evidence.scopeDigest,node:stage.id,parents,checked:checks[i]})
  if(actual?.node!==stage.id||actual.state!=='verified'||actual.receipt!==receipt||parents.some(p=>!p))throw Error('Independent structure prerequisite receipt verification failed.')
  notes.push({node:stage.id,receipt})
 }
 await access.revalidate();check()
 if(await privateVersionSnapshotDigest(descriptor.version)!==request.siteVersionDigest||evidence.notes.length!==notes.length)throw Error('Saved site descriptor or structure evidence changed.')
 return sealSiteOperationReceipt({kind:'neo-site-structure-candidate',scopeDigest:access.identity.scopeDigest,cloudRevision:access.cloudRevision,request:structuredClone(request),edit:expected,baseSiteDigest:scope.siteDigest,candidateSiteDigest:candidateDigest,requestId,resultDigest,graphDigest:evidence.graphDigest,scopeReceiptDigest:evidence.scopeDigest,notes})
}
