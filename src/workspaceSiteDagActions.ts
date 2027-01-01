import {quietAutomaticRepair,automaticRepairMessage} from './automaticRepairPresentation'
import type {RefObject} from 'react'
import type {Site,Message,LogLevel,SelectedElement,TodoStepItem} from './builderData'
import type {ComparisonMutationScope,Set} from './workspaceComparisonTypes'
import type {User} from 'firebase/auth'
import {auth} from './firebase'
import {normalizeDojoAddress} from './dojoEvidenceQuestion'
import {buildDependencyMap} from './dependencyMap'
import {RESPONSIVE_LEAF_ID,type ResponsiveEvidence} from './responsiveVerification'
import {DOJO_RUNTIME_NODE_ID} from './dojoCapabilities'
import {canonicalJson,sha256} from './releaseProtocol'
import {bindSiteNeoDagScope,planSiteNeoDag,runSiteNeoDependencyDag,type SiteNeoMode} from './siteNeoDependencyDag'
import {makeNeoDagExecution,neoDagSummary,neoNodeUi,neoJobLabel,type NeoDagExecution,type NeoDagMapRun} from './neoDagPresentation'
import {neoIdForNode} from './neoDependencyDag'
import {inspectDojoQuality,qualityReply} from './dojoQuality'

type Scope=Omit<ComparisonMutationScope,'setHoverPreviewSite'>&{
 hasDraft:boolean;goalPassOwnerReady:(owner:string|null)=>boolean;responsiveEvidenceRef:RefObject<ResponsiveEvidence|null>;setNeoDagMapRun:Set<NeoDagMapRun|null>;localMessagesRef:RefObject<Message[]>;commitVerifiedLocalRepair:(base:Site,next:Site,label:string,nodeIds:string[],layoutEvidence?:ResponsiveEvidence,quiet?:boolean)=>boolean
 neoDagUndo:RefObject<{before:Site;execution:NeoDagExecution;projectId:string;version:number;owner:string|null}|null>;setAutomaticRepairBlocked:Set<{projectId:string;revision:number;ids:string[]}|null>
}
export function workspaceSiteDagActions({siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,hasDraft,goalPassOwnerReady,setNotice,responsiveEvidenceRef,activeAbortRef,setLocalBuildBusy,setActiveRun,setMobilePanel,setNeoDagMapRun,localMessagesRef,commitVerifiedLocalRepair,commitSite,neoDagUndo,setMessages,setPrompt,setAutomaticRepairBlocked}:Scope){
  async function executeSiteNeoDag(mode:SiteNeoMode,options:{nodeIds?:readonly string[];source:'chat'|'map'|'automatic';text:string;submittedPrompt?:string;scopeLabel?:string;unresolvedNote?:string;quality?:boolean}):Promise<NeoDagExecution|null>{
    const user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,base=siteRef.current,basis=canonicalJson(base)
    if(!hasDraft||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||!goalPassOwnerReady(owner)){if(options.source!=='automatic')setNotice('Verify the active site and finish the current task before running Neo. Your draft is unchanged.');return null}
    const graph=buildDependencyMap(base,undefined,responsiveEvidenceRef.current),requested=options.nodeIds??Object.values(graph.nodeMap).filter(n=>!n.accountRoute&&n.issues.length&&n.id!==RESPONSIVE_LEAF_ID&&n.id!==DOJO_RUNTIME_NODE_ID).map(n=>n.id)
    const nodeIds=[...new Set(requested)].filter(id=>Boolean(graph.nodeMap[id]&&!graph.nodeMap[id].accountRoute)&&id!==RESPONSIVE_LEAF_ID&&id!==DOJO_RUNTIME_NODE_ID)
    const currentScope=()=>auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version&&canonicalJson(siteRef.current)===basis&&goalPassOwnerReady(owner)
    const abort=new AbortController(),onHide=()=>{if(document.visibilityState!=='visible')abort.abort()};document.addEventListener('visibilitychange',onHide)
    localBuildLock.current=true;setLocalBuildBusy(true);if(options.source!=='automatic')setNotice('Dojo is instancing the exact dependency graph on this device…')
    activeAbortRef.current=abort
    if(options.source!=='automatic'){
      const startedAt=performance.now(),steps:TodoStepItem[]=[{label:'Bind current site dependency graph',status:'done'},{label:'Instance ready Neo leaves and verify child receipts',status:'in_progress'}]
      activeRunMetaRef.current={prompt:options.text,startedAt,retryBaseVersion:version,steps};setActiveRun({prompt:options.text,run:{phaseLabel:'Neo dependency workers…',elapsedMs:0,startedAt,running:true,steps,thoughts:[]}})
      if(options.source==='chat')setMobilePanel('chat')
    }
    let execution:NeoDagExecution|null=null
    try{
      const scope=await bindSiteNeoDagScope(base,project,version,owner),plan=planSiteNeoDag(base,scope,{mode,nodeIds})
      if(!currentScope()||abort.signal.aborted)return null
      const assignments=await Promise.all(plan.nodes.map(async n=>[n.id,{nodeId:n.id,neoId:await neoIdForNode(scope,n.id),status:'pending' as const,label:n.deps.length?'Split · waiting on children':'Ready for admission',job:neoJobLabel(n.recipe),summary:n.deps.length?'Waiting on '+n.deps.length+' exact child dependencies.':'Waiting for the local Neo scheduler.'}] as const));if(!currentScope()||abort.signal.aborted)return null;setNeoDagMapRun({projectId:project,baseVersion:version,running:true,nodes:Object.fromEntries(assignments),summary:'Neo is processing ready graph leaves. Parents wait for verified child receipts.'})
      const previous=[...localMessagesRef.current].reverse().find(m=>m.neoDagExecution?.report&&m.neoDagExecution.scope.projectId===project&&m.neoDagExecution.scope.baseVersion===version&&m.neoDagExecution.scope.siteDigest===scope.siteDigest)?.neoDagExecution?.report
      const result=await runSiteNeoDependencyDag(base,plan,{projectId:project,revision:version,owner,isCurrent:currentScope,signal:abort.signal,previous,onWorkerStart:(nodeId,neoId)=>{if(currentScope())setNeoDagMapRun(prev=>prev?.projectId===project&&prev.baseVersion===version?{...prev,nodes:{...prev.nodes,[nodeId]:{...prev.nodes[nodeId],nodeId,neoId,status:'running',label:'Working',workerObserved:true,summary:'Disposable worker has started on this exact dependency.'}}}:prev)},onOutcome:outcome=>{if(currentScope())setNeoDagMapRun(prev=>prev?.projectId===project&&prev.baseVersion===version?{...prev,nodes:{...prev.nodes,[outcome.nodeId]:neoNodeUi(outcome,plan.nodes.find(n=>n.id===outcome.nodeId)?.recipe)}}:prev)}})
      if(!currentScope()||abort.signal.aborted)return null
      const proposal=result.report.complete?result.candidate:result.partialCandidate
      let fixedNodeIds:string[]=[],after=base
      if(mode==='repair'&&proposal.verified&&proposal.fixedNodeIds.length&&canonicalJson(proposal.site)!==basis){
        const label='Verified Neo repair ('+proposal.fixedNodeIds.length+' leaves)'
        if(owner===null){if(commitVerifiedLocalRepair(base,proposal.site,label,proposal.fixedNodeIds,undefined,options.source==='automatic')){fixedNodeIds=proposal.fixedNodeIds;after=proposal.site}}
        else {commitSite(proposal.site,label,'Dojo / Neo','Independent scalar repairs passed; unresolved branches retained.',proposal.fixedNodeIds[0],undefined,false,options.source==='automatic');fixedNodeIds=proposal.fixedNodeIds;after=proposal.site}
      }
      const resultVersion=currentRef.current;execution=makeNeoDagExecution({mode,report:result.report,plan,requirementsComplete:result.requirementsComplete,fixedNodeIds,escalations:result.escalations,beforeDigest:await sha256(basis),afterDigest:await sha256(canonicalJson(after)),resultVersion})
      if(activeProjectIdRef.current!==project||auth.currentUser!==user||currentRef.current!==resultVersion||canonicalJson(siteRef.current)!==canonicalJson(after))return null
      if(fixedNodeIds.length)neoDagUndo.current={before:base,execution,projectId:project,version:currentRef.current,owner}
      const unresolved=result.escalations.filter(e=>e.disposition==='owner-input');const first=unresolved[0]
      const reply=(options.quality?qualityReply(inspectDojoQuality(base,graph))+' ':options.scopeLabel?'I checked '+options.scopeLabel+'. ':'')+neoDagSummary(execution)+(first?' '+first.label+' still requires your exact information: '+first.requiredFacts.join(' '):'')+(options.unresolvedNote?' '+options.unresolvedNote:'')+(graph.nodeMap[RESPONSIVE_LEAF_ID]?.issues.length?' Rendered layout has a separate browser check.':'')
      setNeoDagMapRun({projectId:project,baseVersion:version,resultVersion:currentRef.current,running:false,nodes:Object.fromEntries(execution.nodes.map(n=>[n.nodeId,n])),summary:reply,execution})
      const automaticRepair=options.source==='automatic'?{requestedNodeIds:nodeIds}:undefined,quiet=automaticRepair&&quietAutomaticRepair(execution,automaticRepair)
      setMessages(prev=>[...prev,{prompt:automaticRepair?'':options.text,reply:automaticRepair?automaticRepairMessage(execution!,automaticRepair,reply):reply,versionIndex:currentRef.current,neoDagExecution:execution!,...(automaticRepair?{automaticRepair}:{}),...(options.quality?{qualityAudit:inspectDojoQuality(base,graph)}:{})}])
      if(options.source==='chat'){setPrompt(previous=>previous.trim()===(options.submittedPrompt??options.text)||normalizeDojoAddress(previous)===options.text?'':previous);setMobilePanel('chat')}
      if(!automaticRepair)setNotice(fixedNodeIds.length?'Saved '+fixedNodeIds.length+' verified repairs; unresolved leaves retained.':'Dependency graph checked. No draft change.');else if(!quiet)setNotice('Automatic repair needs attention. Review the affected dependencies.')
      if(options.source==='automatic'&&nodeIds.some(id=>!fixedNodeIds.includes(id)))setAutomaticRepairBlocked({projectId:project,revision:currentRef.current,ids:nodeIds.filter(id=>!fixedNodeIds.includes(id))})
      return execution
    }catch(error){if(currentScope()&&!abort.signal.aborted){const message=error instanceof Error?error.message:'Neo dependency runner unavailable.';setNotice(options.source==='automatic'?'Automatic repair stopped. Review the affected dependencies.':message);setNeoDagMapRun(prev=>prev?.projectId===project?{...prev,running:false,summary:message}:prev);if(options.source==='automatic')setAutomaticRepairBlocked({projectId:project,revision:version,ids:nodeIds})}return null}
    finally{document.removeEventListener('visibilitychange',onHide);if(activeAbortRef.current===abort){activeAbortRef.current=null;activeRunMetaRef.current=null;setActiveRun(null)}localBuildLock.current=false;setLocalBuildBusy(false);if(!execution)setNeoDagMapRun(prev=>prev?.projectId===project&&prev.baseVersion===version?{...prev,running:false,resultVersion:version,summary:abort.signal.aborted?'Neo graph run canceled. No unverified change was saved.':prev.summary,nodes:Object.fromEntries(Object.entries(prev.nodes).map(([id,n])=>[id,n.status==='running'||n.status==='pending'?{...n,status:'cancelled' as const}:n]))}:prev)}
  }
  async function undoNeoDag(execution:NeoDagExecution){
    const u=neoDagUndo.current,owner=auth.currentUser?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,current=siteRef.current,user=auth.currentUser
    if(!u||u.projectId!==project||u.version!==version||u.owner!==owner||u.execution.afterDigest!==execution.afterDigest||!goalPassOwnerReady(owner)||localBuildLock.current||activeRunMetaRef.current){setNotice('This undo no longer belongs to the exact active draft. Nothing changed.');return}
    localBuildLock.current=true;setLocalBuildBusy(true)
    try{if(await sha256(canonicalJson(current))!==execution.afterDigest||await sha256(canonicalJson(u.before))!==execution.beforeDigest||auth.currentUser!==user||activeProjectIdRef.current!==project||currentRef.current!==version||siteRef.current!==current)throw Error('The exact repair revision changed. Nothing was undone.');commitSite(u.before,'Undid verified Neo repairs','Dojo / Neo','Restored exact prior site digest.');neoDagUndo.current=null;setMessages(prev=>[...prev,{prompt:'Undo last change',reply:'Restored the exact verified prior draft. No other site or service changed.',versionIndex:currentRef.current}]);setMobilePanel('preview')}
    catch(e){setNotice(e instanceof Error?e.message:'The repair undo could not be verified.')}
    finally{localBuildLock.current=false;setLocalBuildBusy(false)}
  }
  return {executeSiteNeoDag,undoNeoDag}
}
