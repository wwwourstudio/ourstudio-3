import type {RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site,Version,Message,SelectedElement} from './builderData'
import type {ProjectRecord} from './projectStorage'
import type {Set,ComparisonMutationScope} from './workspaceComparisonTypes'
import {auth} from './firebase'
import {buildDependencyMap} from './dependencyMap'
import {RESPONSIVE_LEAF_ID} from './responsiveVerification'
import {projectNameAfterBuild} from './projectDisplayName'
import {compileApprovedGraph,type GraphNodeProgress} from './graphSiteCompiler'
import {discoverPrivateDojoStage,executePrivateDojoStage} from './privateDojoStageClient'
import {runLocalGraph} from './localCompute'

type Scope=Pick<ComparisonMutationScope,'localBuildLock'|'siteRef'|'currentRef'|'activeProjectIdRef'|'setNotice'|'setLocalBuildBusy'|'commitSite'|'setMessages'|'setMobilePanel'>&{
 activeRun:unknown;messages:Message[];activeProjectId:string;setLocalBuildError:Set<string>;setPlanningProgress:Set<{projectId:string;revision:number;seal:string;nodes:GraphNodeProgress[]}|null>;localMessagesRef:RefObject<Message[]>;directHosting:boolean;authUser:User|null;verifiedAccountReady:boolean;cloudHydratedRef:RefObject<boolean>;ownerStageToken:()=>Promise<string>;acknowledgedCloud:RefObject<Map<string,string>>;versionsRef:RefObject<Version[]>;setProjects:Set<ProjectRecord[]>;setSelectedItems:Set<SelectedElement[]>;setEditMode:Set<boolean>;navigateWorkspace:(projectId?:string,replace?:boolean,verifiedBuild?:boolean)=>unknown;stopActiveRun:()=>void;setPendingAttachment:Set<{name:string;kind:'image'|'video';file:File}|null>;persistGuestProjects:(next:ProjectRecord[],id:string)=>unknown;setProjectsOpen:Set<boolean>
}
/** Existing approved-plan compile and home handoff. All authority, storage and
 * exact revision checks continue to use the live parent scope. */
export function workspaceApprovedLocalPlanActions({localBuildLock,activeRun,siteRef,messages,activeProjectId,currentRef,setNotice,setLocalBuildBusy,setLocalBuildError,setPlanningProgress,activeProjectIdRef,localMessagesRef,directHosting,authUser,verifiedAccountReady,cloudHydratedRef,ownerStageToken,acknowledgedCloud,commitSite,setMessages,versionsRef,setProjects,setMobilePanel,setSelectedItems,setEditMode,navigateWorkspace,stopActiveRun,setPendingAttachment,persistGuestProjects,setProjectsOpen}:Scope){
  async function approveLocalGraphPlan(messageIndex: number) {
    if(localBuildLock.current || activeRun || (siteRef.current.buildPhase !== 'awaiting-clarification'&&siteRef.current.sourceKind!=='axiom.local-preview.v2')) return
    const plan=messages[messageIndex]?.localBuildPlan
    if(!plan || messageIndex!==messages.length-1 || plan.projectId!==activeProjectId || plan.baseVersion!==currentRef.current) {
      setNotice('This plan is stale. Review the current required information first.');return
    }
    const projectId=activeProjectId,version=currentRef.current,baseSite=siteRef.current
    const buildStartedAt=performance.now()
    localBuildLock.current=true;setLocalBuildBusy(true);setLocalBuildError('')
    setPlanningProgress({projectId,revision:version,seal:plan.seal,nodes:[]})
    const observeProgress=(progress:GraphNodeProgress)=>{
      if(activeProjectIdRef.current!==projectId||currentRef.current!==version||localMessagesRef.current.at(-1)?.localBuildPlan?.seal!==plan.seal)return
      setPlanningProgress(prev=>prev?.projectId===projectId&&prev.revision===version&&prev.seal===plan.seal?{...prev,nodes:[...prev.nodes.filter(n=>n.id!==progress.id),progress]}:prev)
    }
    try {
      // Remote private execution is optional and only discovered for a verified owner. No graph or prompt is uploaded.
      const stage=!directHosting&&authUser&&verifiedAccountReady&&cloudHydratedRef.current?await discoverPrivateDojoStage(projectId,ownerStageToken):null
      let approved
      let localExecution: Message['localExecution']
      if(stage){
        if(stage.index!==version||stage.planSeal!==plan.seal||stage.revision!==acknowledgedCloud.current.get(projectId))throw Error('Current approved graph has not been saved to the private staging authority.')
        approved=await executePrivateDojoStage(stage,ownerStageToken,'build',null,true)
        const checked=await compileApprovedGraph(plan,{projectId,baseVersion:version,planSeal:plan.seal,explicit:true},approved.receipt,observeProgress)
        if(JSON.stringify(checked.site)!==JSON.stringify(approved.site)||JSON.stringify(checked.receipt)!==JSON.stringify(approved.receipt)||checked.metrics.reused!==8)throw Error('Independent draft readback failed.')
        if(auth.currentUser?.uid!==authUser?.uid)throw Error('Owner session changed.')
      } else {
        const run=await runLocalGraph(plan,{projectId,baseVersion:version,planSeal:plan.seal,explicit:true},observeProgress)
        approved=run.result
        localExecution=run.execution
      }
      if((auth.currentUser?.uid??null)!==(authUser?.uid??null) || activeProjectIdRef.current!==projectId || currentRef.current!==version || JSON.stringify(siteRef.current)!==JSON.stringify(baseSite) || localMessagesRef.current.at(-1)?.localBuildPlan?.seal!==plan.seal) return
      // Confirm the actual rendered editor dependency tree without invoking default-fill auto-repair.
      const compiled=buildDependencyMap(approved.site)
      // Browser geometry is checked only after this draft is mounted; any other error blocks the preview.
      const structuralErrors = Object.values(compiled.nodeMap).some(node=>node.id!==RESPONSIVE_LEAF_ID && node.issues.some(issue=>issue.severity==='error'))
      if(structuralErrors) throw new Error('The generated draft still has unresolved dependency errors.')
      commitSite({...approved.site,...(baseSite.dojoIntent?{dojoIntent:baseSite.dojoIntent}:{}),...(localExecution&&baseSite.previewArt?{previewArt:baseSite.previewArt}:{})},'Built approved website draft','Dojo','Verified bounded text-only dependency graph. No external generation or publication.')
      const measuredElapsedMs=Math.max(0,Math.round(performance.now()-buildStartedAt))
      setMessages(prev=>[...prev,{prompt:'Approve & Build',processingElapsedMs:measuredElapsedMs,reply:'Your approved website draft is built and editable. It uses only the public details and visual direction you supplied; no stock media, bookings, payments or publication implied.'+(localExecution?' Dojo verified all eight text-only Neo outputs on this device. The broader application plan and owner dashboard remain separate, unqualified requirements.':''),localBuildPlan:plan,localExecution,localBuildReceipt:approved.receipt,versionIndex:versionsRef.current.length-1,dependencyTimeline:{state:'draft-ready',steps:['complete','complete','complete','complete']}}])
      setProjects(prev=>prev.map(p=>p.id===projectId?{...p,name:projectNameAfterBuild(p.name,approved.site.title),homePlanning:false}:p))
      setMobilePanel('preview');setSelectedItems([]);setEditMode(false)
      navigateWorkspace(projectId,false,true)
    } catch(e) {
      if(activeProjectIdRef.current===projectId){const message=e instanceof Error?e.message:'The graph compiler could not verify this draft.';setNotice(message);setLocalBuildError(message)}
    } finally {localBuildLock.current=false;setLocalBuildBusy(false)}
  }

  function finishHomePlanning(openEditor: boolean) {
    if (!openEditor) { if (activeRun) stopActiveRun(); setPendingAttachment(null) }
    // Only the local handoff marker changes. Retain the project, exact initial prompt and answers.
    setProjects(prev => {
      const next = prev.map(p => p.id === activeProjectId ? { ...p, homePlanning: false } : p)
      persistGuestProjects(next, activeProjectId)
      return next
    })
    setProjectsOpen(false)
    if (openEditor) navigateWorkspace(activeProjectId)
    else navigateWorkspace()
  }

  return {approveLocalGraphPlan,finishHomePlanning}
}
