import type {RefObject,Dispatch,SetStateAction} from 'react'
import {auth} from '../firebase'
import {DiagnosticsDrawer,type DiagnosticsDrawerProps} from './DiagnosticsDrawer'
import {buildDependencyMap,type AccountDepContext} from '../dependencyMap'
import {mapLeafAction} from '../mapLeafAction'
import {GRAPH_RECIPE_VERSION} from '../graphSiteCompiler'
import {DOJO_RUNTIME_NODE_ID} from '../dojoCapabilities'
import {RESPONSIVE_LEAF_ID,type ResponsiveEvidence} from '../responsiveVerification'
import type {LogEntry,Message,Site} from '../builderData'

type Scope=Pick<DiagnosticsDrawerProps,'drawerOpen'|'setDrawerOpen'|'logFilter'|'setLogFilter'|'logs'|'visibleLogs'|'errorCount'|'warningCount'|'infoCount'|'hostInstancePair'|'siteInstancePair'>&{
 toggleLogFilter:DiagnosticsDrawerProps['onToggleFilter'];setLogs:Dispatch<SetStateAction<LogEntry[]>>;handleQuickFixFromLog:DiagnosticsDrawerProps['onQuickFix'];siteRef:RefObject<Site>
 accountDepContext:AccountDepContext;responsiveEvidenceRef:RefObject<ResponsiveEvidence|null>;guest:boolean;messages:Message[]
 openDepMapForNode:(entry?:Pick<LogEntry,'level'|'depNodeId'>)=>void;openSiteTodo:()=>void;drawerView:'logs'|'map';mapInitialTodo:boolean;current:number;hasDraft:boolean;layoutVerified:boolean;responsiveEvidence:ResponsiveEvidence|null;layoutKey:string;setTourOpen:Dispatch<SetStateAction<boolean>>
}
/** Render existing ordinary diagnostic rows and route exact actions through the
 * same scoped map/repair ports. This is not the protected Matrix console. */
export function WorkspaceSiteDiagnostics({scope}:{scope:Scope}){
 const {drawerOpen,setDrawerOpen,logFilter,setLogFilter,toggleLogFilter,logs,visibleLogs,errorCount,warningCount,infoCount,setLogs,handleQuickFixFromLog,siteRef,accountDepContext,responsiveEvidenceRef,guest,messages,openDepMapForNode,openSiteTodo,drawerView,mapInitialTodo,current,hasDraft,layoutVerified,responsiveEvidence,layoutKey,hostInstancePair,siteInstancePair,setTourOpen}=scope
 return <DiagnosticsDrawer
          drawerOpen={drawerOpen}
          setDrawerOpen={setDrawerOpen}
          logFilter={logFilter}
          setLogFilter={setLogFilter}
          onToggleFilter={toggleLogFilter}
          logs={logs}
          visibleLogs={visibleLogs}
          errorCount={errorCount}
          warningCount={warningCount}
          infoCount={infoCount}
          onClearLogs={() => setLogs([])}
          onQuickFix={handleQuickFixFromLog}
          getQuickActionLabel={entry=>{
            if(entry.depNodeId===DOJO_RUNTIME_NODE_ID)return 'Inspect'
            const node=entry.depNodeId?buildDependencyMap(siteRef.current,accountDepContext,responsiveEvidenceRef.current).nodeMap[entry.depNodeId]:undefined
            return node?mapLeafAction(siteRef.current,node,{local:guest&&!auth.currentUser,approved:siteRef.current.sourceKind===GRAPH_RECIPE_VERSION&&messages.some(m=>m.localBuildPlan&&m.localBuildReceipt)})?.label??'Review':'Review'
          }}

          onShowMap={openDepMapForNode}
          onOpenDependencyMap={()=>openDepMapForNode()} onOpenTodo={()=>openSiteTodo()} dependencyView={drawerView==='map'?mapInitialTodo?'todo':'dependencies':undefined}
          currentVersionNumber={current + 1}
          responsiveStatus={hasDraft ? layoutVerified ? 'verified' : responsiveEvidence?.key === layoutKey && responsiveEvidence.state === 'failed' ? 'failed' : 'pending' : undefined}
          onShowResponsive={() => openDepMapForNode({level:layoutVerified ? 'info' : 'error',depNodeId:RESPONSIVE_LEAF_ID})}
          hostInstancePair={hostInstancePair}
          siteInstancePair={siteInstancePair}
          onReplayTour={() => setTourOpen(true)}
        />
}
