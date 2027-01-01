import type {ComponentProps,Dispatch,SetStateAction} from 'react'
import type {useSystemEditorScope} from '../useSystemEditorScope'
import type {LogEntry,LogFilter} from '../builderData'
import {DiagnosticsDrawer} from './DiagnosticsDrawer'

type Props={
 systemScope:ReturnType<typeof useSystemEditorScope>
 sourceDrawerOpen:boolean
 setSourceDrawerOpen:Dispatch<SetStateAction<boolean>>
 sourceLogFilter:LogFilter
 setSourceLogFilter:(filter:LogFilter)=>void
 sourceLogs:LogEntry[]
 openSystemLogComponent:(entry:LogEntry)=>void
 focusedGraphName:string
 setMobilePanel:(panel:'chat'|'preview')=>void
 hostInstancePair:ComponentProps<typeof DiagnosticsDrawer>['hostInstancePair']
 siteInstancePair:ComponentProps<typeof DiagnosticsDrawer>['siteInstancePair']
}

/** Project diagnostics delegate to exact owner-scoped graph callbacks. */
export function WorkspaceSystemDiagnostics({systemScope,sourceDrawerOpen,setSourceDrawerOpen,sourceLogFilter,setSourceLogFilter,sourceLogs,openSystemLogComponent,focusedGraphName,setMobilePanel,hostInstancePair,siteInstancePair}:Props){
 return <DiagnosticsDrawer matrixWorkspace
          drawerOpen={sourceDrawerOpen} setDrawerOpen={setSourceDrawerOpen} logFilter={sourceLogFilter} setLogFilter={setSourceLogFilter}
          onToggleFilter={filter=>{setSourceDrawerOpen(open=>!(open&&sourceLogFilter===filter));setSourceLogFilter(filter)}}
          logs={sourceLogs} visibleLogs={sourceLogFilter==='all'?sourceLogs:sourceLogs.filter(l=>l.level===sourceLogFilter)}
          errorCount={sourceLogs.filter(l=>l.level==='error').length} warningCount={sourceLogs.filter(l=>l.level==='warning').length} infoCount={sourceLogs.filter(l=>l.level==='info').length}
          onClearLogs={()=>{systemScope.setSourceDiagnostics(null)}} onQuickFix={entry=>{if(entry.depNodeId){openSystemLogComponent(entry)}else if(entry.level==='error'){systemScope.askDojo(systemScope.faultElement?'Repair broken leaf':'Fix the code');setMobilePanel('chat')}}}
          getQuickActionLabel={entry=>entry.depNodeId?'Inspect component':entry.level==='error'?'Fix with Dojo':'Inspect'} onShowMap={openSystemLogComponent} onOpenDependencyMap={()=>{systemScope.selectElement('');systemScope.navigate('dependencies');setSourceDrawerOpen(false)}} dependencyView={systemScope.view==='dependencies'||systemScope.view==='todo'?systemScope.view:undefined} focusedGraphName={focusedGraphName} currentVersionNumber={1} versionLabel={systemScope.sourceStatus?.candidate?.revision.slice(0,8)??'Matrix'} responsiveStatus="pending" onShowResponsive={()=>systemScope.navigate('dependencies')} hostInstancePair={hostInstancePair} siteInstancePair={siteInstancePair} />
}
