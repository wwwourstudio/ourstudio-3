import type {RefObject,ComponentProps} from 'react'
import type {Site,SitePage,LogEntry,SelectedElement} from '../builderData'
import type {Set} from '../workspaceComparisonTypes'
import {WorkspaceSelectionMenu} from './WorkspaceSelectionMenu'
import type {ContextMenuTab,ContextMenuMediaTab} from '../PreviewContextMenu'
import {getActivePage} from '../builderData'
import {buildDependencyMap} from '../dependencyMap'
import {buildElementGraph} from '../elementGraph'
import {resolvePreviewDependency} from '../todoContext'

type Props=Pick<ComponentProps<typeof WorkspaceSelectionMenu>,'contextMenu'|'selected'|'site'|'parentLabel'|'hasSelectedOverrides'|'moveMeta'|'hoverPreviewSite'|'selectionGraph'|'setDraftElementVisibility'|'duplicateJourneyCard'|'duplicatePricingPlan'|'duplicateTestimonial'|'duplicateFaqItem'|'moveSelectedElement'|'selectParentElement'|'resetElementOverrides'|'resetElementGeometry'|'deleteContextElement'>&{activePage:SitePage;activeRun:unknown;localBuildBusy:boolean;setContextMenu:Set<{x:number;y:number;elementId:string}|null>;setToolsOpen:Set<boolean>;setInspectorFocus:Set<{tab?:ContextMenuTab;mediaTab?:ContextMenuMediaTab;token:number}>;setMobilePanel:Set<'chat'|'preview'>;currentRef:RefObject<number>;current:number;activeProjectIdRef:RefObject<string>;activeProjectId:string;siteRef:RefObject<Site>;setNotice:Set<string>;openDepMapForNode:(entry?:Pick<LogEntry,'level'|'depNodeId'>)=>void;startGraphPair:(text:string,items:SelectedElement[],fromComposer:boolean)=>Promise<void>}
export function WorkspaceSelectionActionsMenu({contextMenu,selected,site,activePage,parentLabel,hasSelectedOverrides,moveMeta,hoverPreviewSite,selectionGraph,activeRun,localBuildBusy,setContextMenu,setToolsOpen,setInspectorFocus,setMobilePanel,currentRef,current,activeProjectIdRef,activeProjectId,siteRef,setNotice,openDepMapForNode,startGraphPair,setDraftElementVisibility,duplicateJourneyCard,duplicatePricingPlan,duplicateTestimonial,duplicateFaqItem,moveSelectedElement,selectParentElement,resetElementOverrides,resetElementGeometry,deleteContextElement}:Props){
  return <WorkspaceSelectionMenu contextMenu={contextMenu} selected={selected} site={site} pageId={activePage.id} parentLabel={parentLabel}
      hasSelectedOverrides={hasSelectedOverrides} moveMeta={moveMeta} hoverPreviewSite={hoverPreviewSite} selectionGraph={selectionGraph}
      busy={Boolean(activeRun||localBuildBusy)} onClose={()=>setContextMenu(null)}
      onOpenTab={(tab,mediaTab)=>{setToolsOpen(true);setInspectorFocus(prev=>({tab,mediaTab,token:prev.token+1}));setMobilePanel('chat')}}
      onViewDependency={expectedId=>{if(!selected)return;if(currentRef.current!==current||activeProjectIdRef.current!==activeProjectId||getActivePage(siteRef.current).id!==activePage.id){setNotice('Selection changed. Reopen the current element menu.');return}let live=null;try{live=resolvePreviewDependency(buildDependencyMap(siteRef.current),buildElementGraph(siteRef.current),selected,activePage.id)}catch{}if(!live||live.id!==expectedId){setNotice('The selected dependency is no longer uniquely available.');return}openDepMapForNode({level:'info',depNodeId:live.id})}}
      onAskAiPair={()=>{if(selected)void startGraphPair('Compare A/B styles for '+selected.label,[selected],false)}}
      setDraftElementVisibility={setDraftElementVisibility} duplicateJourneyCard={duplicateJourneyCard} duplicatePricingPlan={duplicatePricingPlan}
      duplicateTestimonial={duplicateTestimonial} duplicateFaqItem={duplicateFaqItem} moveSelectedElement={moveSelectedElement}
      selectParentElement={selectParentElement} resetElementOverrides={resetElementOverrides} resetElementGeometry={resetElementGeometry}
      deleteContextElement={deleteContextElement}/>
}
