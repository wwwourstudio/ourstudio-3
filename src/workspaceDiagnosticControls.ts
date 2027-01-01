import type {Dispatch,SetStateAction} from 'react'
import type {LogEntry,LogFilter} from './builderData'
type Set<T>=Dispatch<SetStateAction<T>>
type Scope={logs:LogEntry[];logFilter:LogFilter;drawerOpen:boolean;drawerView:'logs'|'map';setDrawerOpen:Set<boolean>;setLogFilter:Set<LogFilter>;setDrawerView:Set<'logs'|'map'>}

/** Project current diagnostic counts and preserve the exact log drawer toggle. */
export function workspaceDiagnosticControls({logs,logFilter,drawerOpen,drawerView,setDrawerOpen,setLogFilter,setDrawerView}:Scope){
  const errorCount = logs.filter(entry => entry.level === 'error').length
  const warningCount = logs.filter(entry => entry.level === 'warning').length
  const infoCount = logs.filter(entry => entry.level === 'info').length
  const visibleLogs = logFilter === 'all' ? logs : logs.filter(entry => entry.level === logFilter)

  function toggleLogFilter(filter: LogFilter) {
    if (drawerOpen && drawerView === 'logs' && logFilter === filter) {
      setDrawerOpen(false)
    } else {
      setLogFilter(filter)
      setDrawerView('logs')
      setDrawerOpen(true)
    }
  }

  return {errorCount,warningCount,infoCount,visibleLogs,toggleLogFilter}
}
