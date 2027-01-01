import type {Dispatch,SetStateAction,RefObject} from 'react'
import type {LeafAction} from '../mapLeafAction'
import {neoDagSummary} from '../neoDagPresentation'
import type {SiteNeoMode} from '../siteNeoDependencyDag'
import {RESPONSIVE_LEAF_ID} from '../responsiveVerification'
import {autoCompileSite,findFailingLeafPath,fixDependencyNode,getNodeAncestors,type DepNode,type DependencyCompileResult} from '../dependencyMap'
import {verifyElementGraph,type buildElementGraph} from '../elementGraph'
import {DOJO_RUNTIME_NODE_ID,DOJO_UNAVAILABLE} from '../dojoCapabilities'
import type {DependencyMapViewProps,TraceState} from './types'
type Setter<T>=Dispatch<SetStateAction<T>>
type ExecutionState={
 runtimeBlocked:boolean
 tree:DependencyCompileResult
 elementGraph:ReturnType<typeof buildElementGraph>|null
 selectedNode:DepNode
 trace:TraceState
 timersRef:RefObject<number[]>
 inspectorReturnFocus:RefObject<HTMLElement|null>
 clearTimers:()=>void
 actionFor:(node:DepNode)=>LeafAction|null
 setTrace:Setter<TraceState>
 setSelectedNodeId:Setter<string>
 setFocusId:Setter<string>
 setInspectorOpen:Setter<boolean>
 setInspectorMode:Setter<'todo'|'properties'>
}
export function createMapExecution(props:DependencyMapViewProps,state:ExecutionState){
 const {site,projectGraph,projectGraphCommand,onRunNeoDag,neoDagRun,onRepairResponsive,onRecheckResponsive,onInspectElement,onApplyVerifiedRepair,onRestoreApprovedLeaf,onRequestOwnerInput,onReviewBrand,onReviewPage,onOpenAccountView,onAskDojoLeaf,localRepairAvailable=true,onLog,onApplySite}=props
 const {runtimeBlocked,tree,elementGraph,selectedNode,trace,timersRef,inspectorReturnFocus,clearTimers,actionFor,setTrace,setSelectedNodeId,setFocusId,setInspectorOpen,setInspectorMode}=state
  async function runNeoTrace(mode:SiteNeoMode,nodeIds?:readonly string[]){
    if(!onRunNeoDag||neoDagRun?.running||trace.running)return
    const id=nodeIds?.[0]??'site-root';clearTimers();setTrace({running:true,direction:'down',message:'Dojo is admitting ready Neo nodes. Parents wait for verified child receipts.',activePath:getNodeAncestors(tree.parentMap,id),focusedId:id,fixesApplied:0})
    const execution=await onRunNeoDag(mode,nodeIds)
    if(!execution){setTrace(prev=>({...prev,running:false,message:'The current graph was not completed. Review the exact Dojo notice.'}));return}
    const remaining=execution.escalations[0]?.dependencyId,focus=remaining&&tree.nodeMap[remaining]?remaining:id
    setTrace({running:false,direction:execution.fixedNodeIds.length?'up':'down',message:neoDagSummary(execution),activePath:getNodeAncestors(tree.parentMap,focus),focusedId:focus,fixesApplied:execution.fixedNodeIds.length})
    if(remaining&&tree.nodeMap[remaining]){setSelectedNodeId(remaining);setFocusId(tree.parentMap[remaining]??'site-root');setInspectorOpen(true);setInspectorMode('properties')}
    if(mode==='repair'&&(!nodeIds||nodeIds.includes(RESPONSIVE_LEAF_ID))&&tree.nodeMap[RESPONSIVE_LEAF_ID]?.issues.length){if(onRepairResponsive&&!execution.fixedNodeIds.length)void onRepairResponsive();else onRecheckResponsive?.()}
  }
  function handleFixLeaf(node:DepNode){
    if(projectGraph){if(node.issues.some(i=>i.severity==='error'))projectGraphCommand?.('repair',node.id);else if(node.elementId)onInspectElement(node.elementId,node.pageId);return}
    if(document.activeElement instanceof HTMLElement)inspectorReturnFocus.current=document.activeElement
    const live=tree.nodeMap[node.id],action=live&&actionFor(live)
    if(!live||!action)return
    setSelectedNodeId(live.id)
    setInspectorMode('properties')
    switch(action.kind){
      case 'local':{
        if(onRunNeoDag){void runNeoTrace('repair',[live.id]);return}
        const result=fixDependencyNode(site,live)
        if(result.site!==site&&onApplyVerifiedRepair?.(result.site,'Verified local repair: '+live.label,[live.id])){
          setTrace({running:false,direction:'up',message:result.summary,activePath:getNodeAncestors(tree.parentMap,live.id),focusedId:live.id,fixesApplied:trace.fixesApplied+1});return
        }
        setInspectorOpen(true);setTrace({running:false,direction:'down',message:'Exact repair could not be committed or read back. The leaf remains unresolved.',activePath:getNodeAncestors(tree.parentMap,live.id),focusedId:live.id,fixesApplied:0});return
      }
      case 'restore':if(onRestoreApprovedLeaf){void onRestoreApprovedLeaf(live.id);return}break
      case 'answer':if(onRequestOwnerInput){onRequestOwnerInput(live.id);return}break
      case 'brand':if(onReviewBrand){onReviewBrand(live.id);return}break
      case 'element':if(action.elementId){onInspectElement(action.elementId,live.pageId,action.tab,action.mediaTab);return}break
      case 'page':if(live.pageId&&onReviewPage){onReviewPage(live.pageId);return}break
      case 'responsive':if(onRepairResponsive){void onRepairResponsive();setTrace({running:false,direction:'down',message:'Testing bounded affected geometry; original retained unless all independent rendered checks pass.',activePath:getNodeAncestors(tree.parentMap,live.id),focusedId:live.id,fixesApplied:0});return}if(onRecheckResponsive){onRecheckResponsive();setInspectorOpen(true);setTrace({running:false,direction:'down',message:'Checking the exact rendered layout. Verification is pending until the browser receipt arrives.',activePath:getNodeAncestors(tree.parentMap,live.id),focusedId:live.id,fixesApplied:0});return}break
      case 'account':if(live.accountRoute&&onOpenAccountView){onOpenAccountView(live.accountRoute);return}break
      case 'review':if(onAskDojoLeaf){onAskDojoLeaf(live.id);return}break
    }
    // Connection review or a dependency without a qualified action: inspect evidence,
    // not a generic fix, and never silently retry a provider.
    setInspectorOpen(true)
    setTrace({running:false,direction:'down',message:action.detail,activePath:getNodeAncestors(tree.parentMap,live.id),focusedId:live.id,fixesApplied:0})
  }

  /**
   * Automatic recursive drill-down compiler & bottom-up verifier.
   * 1. Finds the deepest failing leaf (errors first, then warnings).
   * 2. Steps DOWN each dependency map level visibly so the user watches the exact sub-map open.
   * 3. If autoFix is enabled, fixes the leaf, re-compiles, and walks UP until green (or drills into next failing leaf).
   */
  function runCompileTrace(autoFix: boolean) {
    if(projectGraph){projectGraphCommand?.(autoFix?'repair':'audit',selectedNode.id);setTrace({running:false,direction:'down',message:'Dojo is checking the current source-backed project. Await its evidence in chat.',activePath:getNodeAncestors(tree.parentMap,selectedNode.id),focusedId:selectedNode.id,fixesApplied:0});return}
    clearTimers()
    if (runtimeBlocked) {
      setSelectedNodeId(DOJO_RUNTIME_NODE_ID)
      setInspectorOpen(true)
      setInspectorMode('properties')
      setTrace({ running: false, direction: 'down', message: DOJO_UNAVAILABLE, activePath: ['site-root', DOJO_RUNTIME_NODE_ID], focusedId: DOJO_RUNTIME_NODE_ID, fixesApplied: 0 })
      return
    }
    if(onRunNeoDag){const scope=selectedNode.id,ids=Object.values(tree.nodeMap).filter(n=>n.issues.length&&!n.accountRoute&&getNodeAncestors(tree.parentMap,n.id).includes(scope)).map(n=>n.id);void runNeoTrace(autoFix?'repair':'audit',ids.length?ids:[scope]);return}
    if(autoFix){
      const report=autoCompileSite(site),ids=report.fixedNodeIds
      const saved=localRepairAvailable&&ids.length?Boolean(onApplyVerifiedRepair?.(report.site,'Verified local repair ('+ids.length+' leaves)',ids)):false
      const compiled=saved?report.compiled:tree
      const remaining=report.remainingErrorNodeId??report.remainingWarningNodeId
      if(remaining&&compiled.nodeMap[remaining]){setSelectedNodeId(remaining);setFocusId(compiled.parentMap[remaining]??'site-root');setInspectorOpen(true);setInspectorMode('properties')}
      setTrace({running:false,direction:saved?'up':'down',message:saved?'Verified '+ids.length+' local leaves. Remaining browser or owner checks are separate.':'No new qualified local repairs. Review unresolved leaves.',activePath:remaining?getNodeAncestors(compiled.parentMap,remaining):['site-root'],focusedId:remaining??'site-root',fixesApplied:saved?ids.length:0})
      if(remaining===RESPONSIVE_LEAF_ID){if(onRepairResponsive&&!saved)void onRepairResponsive();else onRecheckResponsive?.()}
      return
    }
    const initialPath = findFailingLeafPath(tree.root, autoFix) ?? findFailingLeafPath(tree.root, true)
    if (!initialPath || initialPath.length === 0) {
      setFocusId('site-root')
      setSelectedNodeId('site-root')
      const structural = elementGraph ? verifyElementGraph(elementGraph) : null
      const verified = Boolean(structural?.structuralVerified)
      const message = structural?.structuralVerified
        ? `Static checks and ${structural.checked} element references verified. Browser / endpoint evidence is separate; not a production build.`
        : structural?.errors[0]
          ? `Element reference failed: ${structural.errors[0].id} — ${structural.errors[0].reason}.`
          : 'Static checks clear; element graph unavailable. Release verification is incomplete.'
      setTrace({
        running: false,
        direction: verified ? 'up' : 'down',
        message,
        activePath: ['site-root'],
        focusedId: 'site-root',
        fixesApplied: 0,
      })
      onLog(verified ? 'info' : 'warning', 'Dependency Map', message)
      return
    }

    let step = 0
    const stepDown = () => {
      const id = initialPath[step]
      const node = tree.nodeMap[id]
      if (!node) return
      const isLast = step === initialPath.length - 1
      setSelectedNodeId(id)
      if (!isLast && node.children.length > 0) {
        setFocusId(id)
      } else {
        const parent = tree.parentMap[id]
        if (parent) setFocusId(parent)
      }
      setTrace({
        running: true,
        direction: 'down',
        message: isLast
          ? `Found failing leaf: ${node.label}${node.issues[0] ? ` — ${node.issues[0].message}` : ''}`
          : `Opening sub-map: ${node.label} (${node.errorCount} err, ${node.warningCount} warn)…`,
        activePath: initialPath.slice(0, step + 1),
        focusedId: id,
        fixesApplied: 0,
      })

      if (!isLast) {
        step += 1
        timersRef.current.push(window.setTimeout(stepDown, 420))
      } else {
        setInspectorOpen(true)
        setInspectorMode('properties')
        setTrace(prev=>({...prev,running:false}))
        onLog('warning','Dependency Map','Located issue in leaf "'+node.label+'".')
      }
    }

    stepDown()
  }

  function injectDemoCheckError() {
    const nextStyles = { ...site.styles }
    nextStyles['hero-title'] = {
      ...(nextStyles['hero-title'] ?? {}),
      color: '#202e29',
      backgroundColor: '#202e29',
    }
    onApplySite(
      { ...site, styles: nextStyles },
      'Simulated contrast error on Hero Headline',
      'Dependency Map',
    )
    setTrace({
      running: false,
      direction: 'idle',
      message: 'Injected low-contrast leaf error on Hero Headline — click Fix to execute the exact eligible dependency repairs.',
      activePath: [],
      focusedId: null,
      fixesApplied: 0,
    })
  }
 return {runNeoTrace,handleFixLeaf,runCompileTrace,injectDemoCheckError}
}
