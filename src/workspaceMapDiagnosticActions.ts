import type {RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site,Message,Version,SelectedElement,LogEntry,LogLevel} from './builderData'
import type {Set,ComparisonMutationScope} from './workspaceComparisonTypes'
import {auth} from './firebase'
import {buildDependencyMap} from './dependencyMap'
import {findFailingLeafPath,type AccountViewId} from './dependencyMap'
import {getActivePage,getElementLabel} from './builderData'
import {RESPONSIVE_LEAF_ID,type ResponsiveEvidence} from './responsiveVerification'
import {DOJO_RUNTIME_NODE_ID,DOJO_UNAVAILABLE} from './dojoCapabilities'
import {mapLeafAction} from './mapLeafAction'
import {repairApprovedGraphLeaf,GRAPH_RECIPE_VERSION} from './graphSiteCompiler'
import {discoverPrivateDojoStage,executePrivateDojoStage} from './privateDojoStageClient'
import {runLocalRepair} from './localCompute'
import {graphSelectionShape} from './selectedElementRole'
import {buildElementGraph} from './elementGraph'
import type {ContextMenuTab,ContextMenuMediaTab} from './PreviewContextMenu'
import type {workspaceSiteDagActions} from './workspaceSiteDagActions'

type Scope=Pick<ComparisonMutationScope,'siteRef'|'currentRef'|'activeProjectIdRef'|'commitSite'|'setNotice'|'setMobilePanel'>&{
 switchProject:(projectId:string)=>unknown;hasDraft:boolean;openAuthModal:(view:AccountViewId)=>void;setMapInitialTodo:Set<boolean>;setIsolatedDepNodeId:Set<string|null>;setMapFocusKey:Set<number>;setDrawerOpen:Set<boolean>;setDrawerView:Set<'logs'|'map'>;responsiveEvidenceRef:RefObject<ResponsiveEvidence|null>;setResponsiveRecheck:Set<number>;guest:boolean;messages:Message[];openMapBrandReview:(id:string)=>void;openMapOwnerInput:(id:string)=>void;authUser:User|null;directHosting:boolean;activeProjectId:string;ownerStageToken:()=>Promise<string>;acknowledgedCloud:RefObject<Map<string,string>>;commitVerifiedLocalRepair:(base:Site,next:Site,label:string,nodeIds:string[])=>boolean;executeSiteNeoDag:ReturnType<typeof workspaceSiteDagActions>['executeSiteNeoDag'];
 hoverPreviewSite:Site|null;switchSitePage:(pageId:string)=>unknown;mapPreviewFocusRef:RefObject<{projectId:string;version:number;pageId:string;elementId:string}|null>;selectedItemsRef:RefObject<SelectedElement[]>;iframeRef:RefObject<HTMLIFrameElement|null>;setEditMode:Set<boolean>;setToolsOpen:Set<boolean>;setLogoStudioOpen:Set<boolean>;setInspectorFocus:Set<{tab?:ContextMenuTab;mediaTab?:ContextMenuMediaTab;token:number}>;setSelectedSingle:(next:SelectedElement|null)=>void
}
export function workspaceMapDiagnosticActions({switchProject,hasDraft,openAuthModal,setMapInitialTodo,setIsolatedDepNodeId,setMapFocusKey,setMobilePanel,setDrawerOpen,setDrawerView,siteRef,responsiveEvidenceRef,setNotice,setResponsiveRecheck,guest,messages,openMapBrandReview,openMapOwnerInput,currentRef,authUser,directHosting,activeProjectId,ownerStageToken,acknowledgedCloud,activeProjectIdRef,commitSite,commitVerifiedLocalRepair,executeSiteNeoDag,hoverPreviewSite,switchSitePage,mapPreviewFocusRef,selectedItemsRef,iframeRef,setEditMode,setToolsOpen,setLogoStudioOpen,setInspectorFocus,setSelectedSingle}:Scope){
  function openSiteTodo(projectId?:string){if(projectId)switchProject(projectId);else if(!hasDraft){openAuthModal('my-sites');return}setMapInitialTodo(true);setIsolatedDepNodeId('site-root');setMapFocusKey(k=>k+1);setMobilePanel('preview');setDrawerOpen(false);setDrawerView('map')}

  function openDepMapForNode(entry?: Pick<LogEntry, 'level' | 'depNodeId'>) {
    setMapInitialTodo(false)
    let targetNodeId = entry?.depNodeId
    if (!targetNodeId && (entry?.level === 'error' || entry?.level === 'warning')) {
      const compiled = buildDependencyMap(siteRef.current, undefined, responsiveEvidenceRef.current)
      const failPath = findFailingLeafPath(compiled.root, entry.level === 'warning')
      targetNodeId = failPath ? failPath[failPath.length - 1] : 'site-root'
    }
    setIsolatedDepNodeId(targetNodeId ?? 'site-root')
    setMapFocusKey(k => k + 1)
    setMobilePanel('preview')
    setDrawerOpen(false)
    setDrawerView('map')
  }

  async function handleQuickFixFromLog(entry: LogEntry,stayInChat=false) {
    const review=(entry:Parameters<typeof openDepMapForNode>[0])=>{if(!stayInChat)openDepMapForNode(entry)}
    if(entry.depNodeId==='leaf-account-session'){
      review(entry)
      return
    }
    if(entry.depNodeId==='leaf-account-verify'){openAuthModal('verify');return}
    if (entry.depNodeId === DOJO_RUNTIME_NODE_ID) {
      setNotice(DOJO_UNAVAILABLE)
      review(entry)
      return
    }
    if (siteRef.current.buildPhase === 'awaiting-clarification') {
      setNotice('Complete the plan before applying website repairs.')
      return
    }
    const compiled = buildDependencyMap(siteRef.current, undefined, responsiveEvidenceRef.current)
    let targetNode = entry.depNodeId ? compiled.nodeMap[entry.depNodeId] : undefined
    if(entry.depNodeId&&(!targetNode||!targetNode.issues.length)){
      setNotice('This recorded issue is no longer a current failing leaf. Review the current map; no different dependency was changed.')
      review({level:'info',depNodeId:targetNode?.id??'site-root'});return
    }
    if (!targetNode || targetNode.issues.length === 0) {
      const failPath = findFailingLeafPath(compiled.root, entry.level === 'warning')
      if (failPath) targetNode = compiled.nodeMap[failPath[failPath.length - 1]]
    }
    if (targetNode?.id === RESPONSIVE_LEAF_ID) { setResponsiveRecheck(n=>n+1); review({level:'error',depNodeId:RESPONSIVE_LEAF_ID}); return }
    const targetAction=targetNode&&mapLeafAction(siteRef.current,targetNode,{local:guest&&!auth.currentUser,approved:siteRef.current.sourceKind===GRAPH_RECIPE_VERSION&&messages.some(m=>m.localBuildPlan&&m.localBuildReceipt)})
    if(targetNode&&targetAction?.kind==='brand'){openMapBrandReview(targetNode.id);return}
    if(targetNode&&targetAction?.kind==='answer'){openMapOwnerInput(targetNode.id);return}
    if (targetNode && targetAction?.kind==='restore' && siteRef.current.sourceKind===GRAPH_RECIPE_VERSION) {
      const leaf=targetNode.elementId
      const message=[...messages].reverse().find(m=>m.localBuildPlan&&m.localBuildReceipt)
      if((leaf!=='about-body'&&leaf!=='footer-tagline')||!message?.localBuildPlan||!message.localBuildReceipt){
        review({level:entry.level,depNodeId:targetNode.id});setNotice('This dependency requires separate verification; no defaults inserted.');return
      }
      const p=message.localBuildPlan,base=siteRef.current,version=currentRef.current
      try{
        let result
        if(authUser&&!directHosting){
          const stage=await discoverPrivateDojoStage(activeProjectId,ownerStageToken)
          if(!stage||stage.index!==version||stage.planSeal!==p.seal||stage.revision!==acknowledgedCloud.current.get(activeProjectId))throw Error('This owner repair requires a saved current graph and qualified private staging. No change applied.')
          result=await executePrivateDojoStage(stage,ownerStageToken,'repair',leaf,true)
          const checked=await repairApprovedGraphLeaf(base,p,{projectId:activeProjectId,baseVersion:p.baseVersion,planSeal:p.seal,explicit:true},leaf,message.localBuildReceipt)
          if(JSON.stringify(checked.site)!==JSON.stringify(result.site)||JSON.stringify(checked.receipt)!==JSON.stringify(result.receipt)||auth.currentUser?.uid!==authUser.uid)throw Error('Independent current leaf readback failed.')
        }else result=(await runLocalRepair(base,p,{projectId:activeProjectId,baseVersion:p.baseVersion,planSeal:p.seal,explicit:true},leaf,message.localBuildReceipt)).result
        if(activeProjectIdRef.current!==activeProjectId||currentRef.current!==version||JSON.stringify(siteRef.current)!==JSON.stringify(base))return
        const after=buildDependencyMap(result.site)
        if(after.nodeMap[targetNode.id]?.issues.length)throw new Error('The exact leaf remains unresolved.')
        if ((auth.currentUser?.uid ?? null) !== (authUser?.uid ?? null)) return
        if(authUser){commitSite(result.site,'Restored approved '+targetNode.label,'Dojo repair',directHosting?'Verified on this device. Account sync is separate.':'Verified private staging result; account sync is separate.',targetNode.id)}
        else commitVerifiedLocalRepair(base,result.site,'Restored approved '+targetNode.label,[targetNode.id])
      }catch(e){setNotice(e instanceof Error?e.message:'The graph leaf remains blocked.')}
      return
    }
    if(targetNode&&targetAction){
      if(targetAction.kind==='local'){
        await executeSiteNeoDag('repair',{source:stayInChat?'chat':'map',text:'Repair '+targetNode.label,nodeIds:[targetNode.id]});return
      }
      setNotice(targetAction.detail);review({level:entry.level,depNodeId:targetNode.id});return
    }
    if(stayInChat){setNotice('No independently qualified repair for this exact dependency.');return}
    await executeSiteNeoDag('repair',{source:'map',text:'Check & Fix'})
  }

  function handleInspectFromDepMap(elementId: string, pageId?: string, tab?:ContextMenuTab, mediaTab?:ContextMenuMediaTab) {
    let actualShape:ReturnType<typeof graphSelectionShape>=null;try{actualShape=graphSelectionShape(buildElementGraph(siteRef.current),elementId,pageId??getActivePage(siteRef.current).id)}catch{}
    if(!actualShape||hoverPreviewSite||siteRef.current.hiddenElements?.[pageId??getActivePage(siteRef.current).id]?.includes(elementId)){setNotice('This exact element is unavailable in the current draft. Reopen the task.');return}
    const exactPage=pageId??getActivePage(siteRef.current).id,pageChanged=exactPage!==getActivePage(siteRef.current).id
    if(pageChanged)switchSitePage(exactPage)
    const focus={projectId:activeProjectIdRef.current,version:currentRef.current,pageId:exactPage,elementId};mapPreviewFocusRef.current=focus
    if(!pageChanged)requestAnimationFrame(()=>{if(mapPreviewFocusRef.current===focus&&focus.projectId===activeProjectIdRef.current&&focus.version===currentRef.current&&selectedItemsRef.current.some(item=>item.id===elementId)){iframeRef.current?.contentWindow?.postMessage({type:'os-focus-element',id:elementId},'*')}})
    setDrawerView('logs')
    setDrawerOpen(false)
    setEditMode(true);setToolsOpen(true);setLogoStudioOpen(false);setMobilePanel('chat');setInspectorFocus(prev=>({tab:tab??'content',mediaTab,token:prev.token+1}))
    setSelectedSingle({
      id: elementId,
      tag:actualShape.tag,
      label: getElementLabel(elementId),
      kind:actualShape.kind,
      mediaKind:actualShape?.mediaKind,
      text: siteRef.current.textOverrides[elementId] ?? '',
      color: siteRef.current.styles[elementId]?.color ?? '',
      backgroundColor: siteRef.current.styles[elementId]?.backgroundColor ?? '',
    })
  }

  return {openSiteTodo,openDepMapForNode,handleQuickFixFromLog,handleInspectFromDepMap}
}
