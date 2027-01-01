import type {RefObject} from 'react'
import type {Site,Message,LogLevel,SelectedElement,TodoStepItem} from './builderData'
import type {ComparisonMutationScope,Set} from './workspaceComparisonTypes'
import type {User} from 'firebase/auth'
import {auth} from './firebase'
import {normalizeDojoAddress} from './dojoEvidenceQuestion'
import {buildDependencyMap} from './dependencyMap'
import {type ResponsiveEvidence} from './responsiveVerification'
import {canonicalJson} from './releaseProtocol'
import {compileGeneralDojo} from './generalDojoGraph'
import {verifyGoalUndo,type GoalPass,type GoalPassReceipt} from './localGoalPass'
import {appendGoalLedger} from './localGoalLedger'
import {runLocalGoalPass} from './localGoalPassClient'
import {detectInstallRequest} from './capabilityInstallFlow'
import type {workspaceSiteDagActions} from './workspaceSiteDagActions'

type Scope=Omit<ComparisonMutationScope,'setHoverPreviewSite'|'activeAbortRef'|'setActiveRun'>&{
 goalPassOwnerReady:(owner:string|null)=>boolean;responsiveEvidenceRef:RefObject<ResponsiveEvidence|null>;goalUndo:RefObject<{before:Site;receipt:GoalPassReceipt;projectId:string;version:number;owner:string|null}|null>;addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void;executeSiteNeoDag:ReturnType<typeof workspaceSiteDagActions>['executeSiteNeoDag']
}
export function workspaceGoalPassActions({siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,goalPassOwnerReady,setNotice,responsiveEvidenceRef,setLocalBuildBusy,setMessages,setPrompt,commitSite,goalUndo,addLog,setMobilePanel,executeSiteNeoDag}:Scope){
  async function executeGoalPass(text:string,plan:GoalPass,scopeLabel?:string,unresolvedNote?:string,submittedPrompt=text){
    if(plan.kind==='repair'){const graph=buildDependencyMap(siteRef.current,undefined,responsiveEvidenceRef.current),nodeIds=plan.nodeIds??(plan.repair==='all'?undefined:Object.values(graph.nodeMap).filter(n=>n.issues.length&&n.issues.every(i=>plan.repair==='font'?i.code==='FONT_SIZE_BOUNDS':i.code.startsWith('CONTRAST'))).map(n=>n.id));await executeSiteNeoDag('repair',{source:'chat',text,submittedPrompt,scopeLabel,unresolvedNote,nodeIds});return}
    const user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,base=siteRef.current,basis=canonicalJson(base)
    if(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||!goalPassOwnerReady(owner)){setNotice('Verify the current draft and owner before running Dojo. Your prompt is unchanged.');return}
    if(plan.kind==='goal'){
      const graph=compileGeneralDojo(plan.goal),conflicts=plan.goal.excluded?.filter(id=>graph.capabilities.includes(id))??[]
      if(conflicts.length||plan.goal.uncertain?.length){setMessages(prev=>[...prev,{prompt:text,reply:'This request needs a decision first: '+[...conflicts,...(plan.goal.uncertain??[])].join(', ')+'. A conflicting or uncertain dependency cannot be silently activated. No draft change.'}]);setPrompt('');return}
    }
    localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Dojo is checking the dependency graph on this device…')
    const currentScope=()=>auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version&&canonicalJson(siteRef.current)===basis&&goalPassOwnerReady(owner)
    try{
      const result=await runLocalGoalPass(base,plan,project,version,owner)
      if(!currentScope())return
      const needs=(unresolvedNote?' '+unresolvedNote:'')+(result.receipt.pendingModules.length?' Needs exact owner records: '+result.receipt.pendingModules.join(', ')+'.'+(result.receipt.pendingModules.includes('faq')?' For FAQ, enter Add FAQ with question “Your question” and answer “Your answer”.':''):'')
      if(result.receipt.beforeDigest===result.receipt.afterDigest){appendGoalLedger(result.receipt,'pass');setMessages(prev=>[...prev,{prompt:text,reply:(scopeLabel?'I checked '+scopeLabel+'. ':'')+'No eligible changes were needed. Any remaining inputs or service connections require actual owner information.'+needs,goalPassReceipt:result.receipt}]);setPrompt('');return}
      commitSite(result.site,plan.kind==='goal'?'Updated signed dependency graph':'Verified eligible leaf repairs','Dojo / Neo','Local CPU Neo completed the scoped pass; independent static checks passed. No external service was authorized.')
      goalUndo.current={before:base,receipt:result.receipt,projectId:project,version:currentRef.current,owner}
      if(!appendGoalLedger(result.receipt,'pass'))addLog('warning','Dojo local history','The local digest ledger could not be retained; draft verification remains separate.')
      const installKind=owner===null&&plan.kind==='goal'?detectInstallRequest(text,false):null
      setMessages(prev=>[...prev,{prompt:text,reply:(plan.kind==='goal'?'I prepared the requested site changes ('+result.receipt.graphNodeCount+' dependency checks). ':scopeLabel?'I checked '+scopeLabel+'. ':'I checked the current draft. ')+(result.receipt.attached.length?'Added draft features: '+result.receipt.attached.join(', ')+'. ':'')+'Repaired '+result.receipt.fixedNodeIds.length+' eligible issues and verified '+result.receipt.unchangedSiblingDigests.length+' unchanged parts of your draft. Remaining owner inputs and service connections are not qualified. No publish action occurred.'+needs,versionIndex:currentRef.current,goalPassReceipt:result.receipt,...(installKind?{capabilityInstall:{kind:installKind,projectId:project,versionIndex:currentRef.current,status:'pending' as const}}:{})}]);setPrompt(previous=>previous.trim()===submittedPrompt||normalizeDojoAddress(previous)===text?'':previous);setMobilePanel('chat')
    }catch(e){if(currentScope())setNotice(e instanceof Error?e.message:'Verified Dojo pass unavailable. Your draft is unchanged.')}
    finally{localBuildLock.current=false;setLocalBuildBusy(false)}
  }
  async function undoGoalPass(receipt:GoalPassReceipt){
    const u=goalUndo.current,owner=auth.currentUser?.uid??null
    if(!u||canonicalJson(u.receipt)!==canonicalJson(receipt)||u.owner!==owner||u.projectId!==activeProjectIdRef.current||u.version!==currentRef.current||!goalPassOwnerReady(owner)||localBuildLock.current||activeRunMetaRef.current){setNotice('This undo is no longer the current verified revision. Nothing changed.');return}
    const current=siteRef.current,user=auth.currentUser;localBuildLock.current=true;setLocalBuildBusy(true)
    try{if(!await verifyGoalUndo(u.before,current,receipt)||auth.currentUser!==user||activeProjectIdRef.current!==u.projectId||currentRef.current!==u.version||siteRef.current!==current)throw Error('Undo digest or revision changed.')
      commitSite(u.before,'Undid last verified Neo pass','Dojo / Neo','Restored exact prior canonical site digest.');if(!await verifyGoalUndo(siteRef.current,current,receipt))throw Error('Restored digest could not be confirmed.');goalUndo.current=null;if(!appendGoalLedger(receipt,'undo'))addLog('warning','Dojo local history','The verified undo ledger could not be retained.');setMessages(prev=>[...prev,{prompt:'Undo last change',reply:'Restored the exact verified prior draft. No other project or external service changed.'}]);setMobilePanel('preview')
    }catch(e){setNotice(e instanceof Error?e.message:'Undo could not be verified. Nothing changed.')}finally{localBuildLock.current=false;setLocalBuildBusy(false)}
  }
  return {executeGoalPass,undoGoalPass}
}
