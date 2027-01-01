import type {RefObject,Dispatch,SetStateAction} from 'react'
import type {User} from 'firebase/auth'
import {auth} from '../firebase'
import {ProjectGraphMapSurface} from '../project-graph/ProjectGraphSurface'
import type {ProjectGraphWorkspace} from '../project-graph/useProjectGraphWorkspace'
import {DependencyMapView} from '../DependencyMapView'
import type {DependencyMapViewProps} from '../dependency-map-view/types'
import {buildDependencyMap,getNodeAncestors,type AccountDepContext,type AccountViewId} from '../dependencyMap'
import {mapLeafAction} from '../mapLeafAction'
import {GRAPH_RECIPE_VERSION} from '../graphSiteCompiler'
import {neoDagSummary,type NeoDagMapRun} from '../neoDagPresentation'
import {responsiveGeometryCandidates} from '../responsiveGeometryRepair'
import type {ResponsiveEvidence} from '../responsiveVerification'
import type {Site,Message,LogEntry} from '../builderData'
import type {workspaceSiteDagActions} from '../workspaceSiteDagActions'
import type {workspaceTypedGraphEditActions} from '../workspaceTypedGraphEditActions'
import type {ComparisonMutationScope} from '../workspaceComparisonTypes'

type Set<T>=Dispatch<SetStateAction<T>>
type Scope={
 drawerView:'logs'|'map';projectGraphWorkspace:ProjectGraphWorkspace;prompt:string;setNotice:Set<string>;setDrawerView:Set<'logs'|'map'>;setDrawerOpen:Set<boolean>;setMobilePanel:Set<'chat'|'preview'>;setPrompt:Set<string>
 isolatedDepNodeId:string|null;mapFocusKey:number;site:Site;accountDepContext:AccountDepContext;responsiveEvidence:ResponsiveEvidence|null;setResponsiveEvidence:Set<ResponsiveEvidence|null>;setResponsiveRecheck:Set<number>
 repairExactResponsiveLayout:NonNullable<DependencyMapViewProps['onRepairResponsive']>;retryCloudSync:NonNullable<DependencyMapViewProps['onRetryCloudSync']>;openMapOwnerInput:NonNullable<DependencyMapViewProps['onRequestOwnerInput']>;openMapBrandReview:NonNullable<DependencyMapViewProps['onReviewBrand']>
 goalPassOwnerReady:(owner:string|null)=>boolean;neoDagMapRun:NeoDagMapRun|null;activeProjectId:string;current:number;messages:Message[];neoBindings:{projectId:string;owner:string|null;ids:Record<string,string>}|null;authUser:User|null
 executeSiteNeoDag:ReturnType<typeof workspaceSiteDagActions>['executeSiteNeoDag'];siteRef:RefObject<Site>;responsiveEvidenceRef:RefObject<ResponsiveEvidence|null>;setMessages:Set<Message[]>;guest:boolean;verifiedAccountReady:boolean;cloudStatus:'idle'|'syncing'|'synced'|'error'
 automaticRepairBlocked:{projectId:string;revision:number;ids:string[]}|null;layoutKey:string;switchSitePage:(id:string)=>void;setEditMode:Set<boolean>;commitVerifiedLocalRepair:(base:Site,next:Site,label:string,ids:string[])=>boolean
 executeTypedGraphEdit:ReturnType<typeof workspaceTypedGraphEditActions>['executeTypedGraphEdit'];handleQuickFixFromLog:(entry:LogEntry)=>Promise<void>;formatTime:()=>string;mapInitialTodo:boolean
 commitSite:ComparisonMutationScope['commitSite'];handleInspectFromDepMap:DependencyMapViewProps['onInspectElement'];openAuthModal:(view?:AccountViewId)=>void;addLog:DependencyMapViewProps['onLog']
}

/** Ordinary site's rendered and planned graph views. The caller supplies only
 * the authorized project state, existing owner-scoped operations and live refs. */
export function WorkspaceSiteMap({scope}:{scope:Scope}){
 const {drawerView,projectGraphWorkspace,prompt,setNotice,setDrawerView,setDrawerOpen,setMobilePanel,setPrompt,isolatedDepNodeId,mapFocusKey,site,accountDepContext,responsiveEvidence,setResponsiveEvidence,setResponsiveRecheck,repairExactResponsiveLayout,retryCloudSync,openMapOwnerInput,openMapBrandReview,goalPassOwnerReady,neoDagMapRun,activeProjectId,current,messages,neoBindings,authUser,executeSiteNeoDag,siteRef,responsiveEvidenceRef,setMessages,guest,verifiedAccountReady,cloudStatus,automaticRepairBlocked,layoutKey,switchSitePage,setEditMode,commitVerifiedLocalRepair,executeTypedGraphEdit,handleQuickFixFromLog,formatTime,mapInitialTodo,commitSite,handleInspectFromDepMap,openAuthModal,addLog}=scope
 return <ProjectGraphMapSurface active={drawerView==='map'} workspace={projectGraphWorkspace} onPlan={parent=>{if(prompt.trim()){setNotice('Finish the current prompt first.');return}setDrawerView('logs');setDrawerOpen(false);setMobilePanel('chat');setPrompt('Plan a workflow for [name] under '+parent)}}>
            <DependencyMapView
              key={`${isolatedDepNodeId ?? 'site-root'}-${mapFocusKey}`}
              site={site}
              active={drawerView === 'map'}
              accountContext={accountDepContext}
              responsiveEvidence={responsiveEvidence}
              onRecheckResponsive={() => { setResponsiveEvidence(null); setResponsiveRecheck(n => n+1) }}
              onRepairResponsive={responsiveGeometryCandidates(site,responsiveEvidence).length?repairExactResponsiveLayout:undefined}
              onRetryCloudSync={retryCloudSync}
              onRequestOwnerInput={openMapOwnerInput}
              onReviewBrand={openMapBrandReview}
              localRepairAvailable={goalPassOwnerReady(auth.currentUser?.uid??null)}
              neoDagRun={neoDagMapRun?.projectId===activeProjectId&&(neoDagMapRun.running&&neoDagMapRun.baseVersion===current||!neoDagMapRun.running&&neoDagMapRun.resultVersion===current)?neoDagMapRun:(()=>{const e=[...messages].reverse().find(m=>m.neoDagExecution?.scope.projectId===activeProjectId&&m.neoDagExecution.resultVersion===current)?.neoDagExecution;return e?{projectId:activeProjectId,baseVersion:e.scope.baseVersion,resultVersion:current,running:false,nodes:Object.fromEntries(e.nodes.map(n=>[n.nodeId,n])),summary:neoDagSummary(e),execution:e}:null})()}
              neoBindings={neoBindings?.projectId===activeProjectId&&neoBindings.owner===(authUser?.uid??null)?neoBindings.ids:undefined}
              onRunNeoDag={(mode,nodeIds)=>executeSiteNeoDag(mode,{source:'map',text:mode==='repair'?'Fix current dependencies':'Compile current dependencies',nodeIds})}
              onAskDojoLeaf={id=>{setDrawerView('logs');setDrawerOpen(false);setMobilePanel('chat');const graph=buildDependencyMap(siteRef.current,undefined,responsiveEvidenceRef.current),node=graph.nodeMap[id];if(!node||node.accountRoute){setNotice('This dependency requires the current account or site context.');return}const ids=Object.values(graph.nodeMap).filter(n=>!n.accountRoute&&n.issues.length&&(n.id===id||getNodeAncestors(graph.parentMap,n.id).includes(id))).map(n=>n.id);if(!ids.length){setMessages(prev=>[...prev,{prompt:'Review '+node.label,reply:'No current direct issue was recorded on this branch. Rendered and service checks are separate.'}]);setMobilePanel('chat');return}const action=mapLeafAction(siteRef.current,node,{local:guest&&!auth.currentUser,approved:siteRef.current.sourceKind===GRAPH_RECIPE_VERSION});if(action?.kind==='answer'){openMapOwnerInput(id);return}if(action?.kind==='brand'){openMapBrandReview(id);return}void executeSiteNeoDag('repair',{source:'chat',text:'Fix '+node.label+' ['+id+']',nodeIds:ids,scopeLabel:node.label})}}
              humanWork={{automaticRepairEnabled:guest&&!auth.currentUser||Boolean(authUser&&verifiedAccountReady&&cloudStatus==='synced'),automaticRepairBlocked:automaticRepairBlocked?.projectId===activeProjectId&&automaticRepairBlocked.revision===current?automaticRepairBlocked.ids:[],responsiveUnavailable:responsiveEvidence?.key===layoutKey&&responsiveEvidence.state==='unknown',approved:site.sourceKind===GRAPH_RECIPE_VERSION&&messages.some(m=>m.localBuildPlan&&m.localBuildReceipt)}}
              onReviewPage={(pageId)=>{switchSitePage(pageId);setDrawerView('logs');setDrawerOpen(false);setMobilePanel('preview');setEditMode(true);setNotice('Viewing the exact page. No content was changed.')}}
              onApplyVerifiedRepair={(next,label,ids)=>commitVerifiedLocalRepair(site,next,label,ids)}
              onEditGraphLeaf={async(plan,expected)=>{if(plan.kind!=='style'||siteRef.current.styles[plan.id]?.[plan.key]!==expected)return false;const result=await executeTypedGraphEdit(siteRef.current,plan,'Edit dependency leaf '+plan.id+' · '+plan.key);return result.ok}}

              onRestoreApprovedLeaf={site.sourceKind===GRAPH_RECIPE_VERSION && messages.some(m=>m.localBuildPlan&&m.localBuildReceipt)? (nodeId)=>handleQuickFixFromLog({id:0,level:'error',source:'Dependency Map',message:'Restore exact approved value',time:formatTime(),depNodeId:nodeId}) : undefined}
              initialFocusNodeId={isolatedDepNodeId} initialTodo={mapInitialTodo}
              onBackToSite={() => setDrawerView('logs')}
              onApplySite={(nextSite, label, source, depNodeId) => {
                if (siteRef.current.buildPhase === 'awaiting-clarification') {
                  setNotice('Complete the plan before applying website repairs.')
                  return
                }
                commitSite(nextSite, label, source, undefined, depNodeId)
              }}
              onInspectElement={handleInspectFromDepMap}
              onOpenAccountView={view => openAuthModal(view)}
              onLog={addLog}
            />
          </ProjectGraphMapSurface>
}
