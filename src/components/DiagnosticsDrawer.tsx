import {BrowserAxiomRuntime} from './BrowserAxiomRuntime'
import type { LogEntry, LogFilter } from '../builderData'
import { Icon } from './Icon'
import { DOJO_RUNTIME_NODE_ID } from '../dojoCapabilities'
import { AxiomFoundationDisclosure } from './AxiomFoundationDisclosure'
import { NeoSkillLibraryPanel } from './NeoSkillLibraryPanel'
import type { SiteDojoInstanceDescriptor } from '../siteDojoInstance'
import type { AxiomInstancePair } from '../axiomSiteInstance'

export type DiagnosticsDrawerProps = {
  drawerOpen: boolean
  setDrawerOpen: (open: boolean) => void
  logFilter: LogFilter
  setLogFilter: (filter: LogFilter) => void
  onToggleFilter: (filter: LogFilter) => void
  logs: LogEntry[]
  visibleLogs: LogEntry[]
  errorCount: number
  warningCount: number
  infoCount: number
  onClearLogs: () => void
  onQuickFix: (entry: LogEntry) => void
  getQuickActionLabel?: (entry:LogEntry)=>string
  canAskOwnerInput?: (entry:LogEntry)=>boolean
  onAskOwnerInput?: (entry:LogEntry)=>void
  onShowMap: (entry: LogEntry) => void
  onOpenDependencyMap?:()=>void
  onOpenTodo?:()=>void
  dependencyView?:'dependencies'|'todo'
  matrixWorkspace?:boolean
  currentVersionNumber: number
  versionLabel?:string
  responsiveStatus?: "verified" | "failed" | "pending"
  onShowResponsive?: () => void
  instanceDescriptor?: SiteDojoInstanceDescriptor | null
  hostInstancePair?: AxiomInstancePair | null
  siteInstancePair?: AxiomInstancePair | null
  onReplayTour?: () => void
}

export function DiagnosticsDrawer({
  drawerOpen,
  setDrawerOpen,
  logFilter,
  setLogFilter,
  onToggleFilter,
  logs,
  visibleLogs,
  errorCount,
  warningCount,
  infoCount,
  onClearLogs,
  onQuickFix,
  getQuickActionLabel,
  canAskOwnerInput,
  onAskOwnerInput,
  onShowMap,
  onOpenDependencyMap,onOpenTodo,dependencyView,matrixWorkspace=false,
  currentVersionNumber,
  versionLabel,
  responsiveStatus,
  onShowResponsive,
  instanceDescriptor,
  hostInstancePair,
  siteInstancePair,
  onReplayTour,
}: DiagnosticsDrawerProps) {
  return (
    <div className="shrink-0 border-t border-line bg-panel">
      <div
        aria-hidden={!drawerOpen}
        inert={!drawerOpen}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          drawerOpen ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-shell px-3 py-1.5 sm:px-4">
            <div role="tablist" aria-label="Filter diagnostics" className="flex items-center gap-1">
              {([
                { id: 'all', label: 'All', count: logs.length, dot: '' },
                { id: 'error', label: 'Errors', count: errorCount, dot: 'bg-red-400' },
                { id: 'warning', label: 'Warnings', count: warningCount, dot: 'bg-white/45' },
                { id: 'info', label: 'Info', count: infoCount, dot: 'bg-sky-400' },
              ] as const).map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={logFilter === tab.id}
                  onClick={() => setLogFilter(tab.id)}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors ${
                    logFilter === tab.id ? 'bg-raised text-white' : 'text-muted hover:bg-raised/60 hover:text-ink'
                  }`}
                >
                  {tab.dot && <span aria-hidden="true" className={`size-1.5 rounded-full ${tab.dot}`} />}
                  <span>{tab.label}</span>
                  <span className="tabular-nums text-[11px] opacity-75">{tab.count}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!logs.length}
                onClick={onClearLogs}
                title="Clear messages"
                aria-label="Clear messages"
                className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs text-muted transition-colors hover:bg-raised hover:text-white disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted"
              >
                <Icon name="trash" size={13} />
                <span className="hidden sm:inline">Clear</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                title="Close panel"
                aria-label="Close diagnostics panel"
                className="inline-flex size-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-raised hover:text-white"
              >
                <Icon name="close" size={14} />
              </button>
            </div>
          </div>
          <div
            role="log"
            aria-label="Diagnostics messages"
            className="max-h-52 min-h-24 divide-y divide-line/60 overflow-y-auto bg-shell/60 text-xs"
          >
            {visibleLogs.length === 0 ? (
              <p className="px-4 py-6 text-center text-muted">
                {logFilter === 'all' ? 'No diagnostics recorded yet.' : `No ${logFilter} messages recorded.`}
              </p>
            ) : (
              visibleLogs.map(entry => {
                const tone =
                  entry.level === 'error'
                    ? 'text-red-400'
                    : entry.level === 'warning'
                      ? 'text-white/70'
                      : 'text-sky-400'
                return (
                  <div key={entry.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 px-3 py-2 sm:flex-nowrap sm:px-4">
                    <span className={`shrink-0 ${tone}`}>
                      <Icon name={entry.level} size={14} />
                    </span>
                    <div className="min-w-0 flex-1 basis-[calc(100%-2rem)] leading-relaxed text-ink sm:basis-auto">
                      <span className="mr-2 font-medium text-muted">{entry.source}</span>
                      <span className="wrap-break-word">{entry.message}</span>
                    </div>
                    {(entry.level === 'error' || entry.level === 'warning') && (
                      <button
                        type="button"
                        onClick={() => onQuickFix(entry)}
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md bg-white px-2 text-[11px] font-semibold text-black transition-colors hover:bg-white/90 sm:h-6"
                      >
                        <Icon name="check" size={11} />
                        <span>{getQuickActionLabel?.(entry)??(entry.depNodeId === DOJO_RUNTIME_NODE_ID ? 'Inspect' : entry.depNodeId==='leaf-account-session'?'Review sync':'Review')}</span>
                      </button>
                    )}
                    {canAskOwnerInput?.(entry)&&<button type="button" onClick={()=>onAskOwnerInput?.(entry)} className="min-h-8 rounded-md border border-line px-2 text-[11px] text-white">Answer in chat</button>}
                    <button
                      type="button"
                      onClick={() => onShowMap(entry)}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-line bg-panel px-2 text-[11px] font-medium text-muted transition-colors hover:border-white/40 hover:text-white sm:h-6"
                    >
                      <Icon name="map" size={11} />
                      <span>Show map</span>
                    </button>
                    <time className="ml-auto shrink-0 tabular-nums text-[11px] text-muted sm:ml-0">{entry.time}</time>
                  </div>
                )
              })
            )}
          </div>
          {drawerOpen&&<BrowserAxiomRuntime/>}
          {drawerOpen&&siteInstancePair&&<NeoSkillLibraryPanel pair={siteInstancePair}/>}
          <AxiomFoundationDisclosure
            active={drawerOpen}
            instanceDescriptor={instanceDescriptor}
            hostInstancePair={hostInstancePair}
            siteInstancePair={siteInstancePair}
            onReplayTour={onReplayTour}
          />
        </div>
      </div>
      <footer data-diagnostics-footer="true" className="flex min-h-9 shrink-0 items-center justify-between gap-2 px-3 text-xs text-muted sm:px-4">
        <div data-diagnostics-counts="true" className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleFilter('error')}
            aria-expanded={drawerOpen}
            aria-label={`${errorCount} errors`}
            title="Show errors"
            className={`inline-flex h-7 items-center gap-1 rounded-md px-1.5 transition-colors hover:bg-raised ${
              drawerOpen && logFilter === 'error'
                ? 'bg-raised text-red-400'
                : errorCount > 0
                  ? 'text-red-400'
                  : 'text-muted hover:text-ink'
            }`}
          >
            <Icon name="error" size={14} />
            <span className="tabular-nums">{errorCount}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleFilter('warning')}
            aria-expanded={drawerOpen}
            aria-label={`${warningCount} warnings`}
            title="Show warnings"
            className={`inline-flex h-7 items-center gap-1 rounded-md px-1.5 transition-colors hover:bg-raised ${
              drawerOpen && logFilter === 'warning'
                ? 'bg-raised text-white/70'
                : warningCount > 0
                  ? 'text-white/70'
                  : 'text-muted hover:text-ink'
            }`}
          >
            <Icon name="warning" size={14} />
            <span className="tabular-nums">{warningCount}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleFilter('info')}
            aria-expanded={drawerOpen}
            aria-label={`${infoCount} info messages`}
            title="Show info messages"
            className={`inline-flex h-7 items-center gap-1 rounded-md px-1.5 transition-colors hover:bg-raised ${
              drawerOpen && logFilter === 'info'
                ? 'bg-raised text-sky-400'
                : infoCount > 0
                  ? 'text-sky-400'
                  : 'text-muted hover:text-ink'
            }`}
          >
            <Icon name="info" size={14} />
            <span className="tabular-nums">{infoCount}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleFilter(drawerOpen ? logFilter : 'all')}
            aria-expanded={drawerOpen}
            aria-label={drawerOpen ? 'Collapse diagnostics panel' : 'Expand diagnostics panel'}
            title={drawerOpen ? 'Collapse panel' : 'Open errors, warnings & info'}
            className="ml-0.5 inline-flex h-7 items-center justify-center rounded-md px-1.5 text-muted transition-colors hover:bg-raised hover:text-white"
          >
            <span className={`inline-flex transition-transform duration-200 ${drawerOpen ? '' : 'rotate-180'}`}>
              <Icon name="chevron" size={14} />
            </span>
          </button>
          {!matrixWorkspace&&onOpenDependencyMap&&<button type="button" title="Dependency map" aria-label="Dependency map" aria-pressed={dependencyView==='dependencies'} onClick={onOpenDependencyMap} className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-1.5 text-[11px] text-muted hover:bg-raised hover:text-white aria-pressed:bg-raised aria-pressed:text-white"><Icon name="map" size={14}/><span className="sr-only xl:not-sr-only">Map</span></button>}
          {!matrixWorkspace&&onOpenTodo&&<button type="button" title="Project to-do list" aria-label="Project to-do list" aria-pressed={dependencyView==='todo'} onClick={onOpenTodo} className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-1.5 text-[11px] text-muted hover:bg-raised hover:text-white aria-pressed:bg-raised aria-pressed:text-white"><Icon name="checklist" size={14}/><span className="sr-only xl:not-sr-only">To-do</span></button>}
          {responsiveStatus && (!matrixWorkspace || responsiveStatus==="failed") && <button type="button" data-responsive-status={responsiveStatus} aria-label="Responsive layout check" title={responsiveStatus === 'verified' ? 'Open responsive dependency map' : responsiveStatus === 'failed' ? 'Responsive layout failed' : 'Responsive layout pending'} onClick={onShowResponsive} className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-1.5 text-[11px] hover:bg-raised ${responsiveStatus === 'verified' ? 'text-muted hover:text-white' : responsiveStatus === 'failed' ? 'text-red-300' : 'text-white/70'}`}>
            <Icon name={responsiveStatus === 'verified' ? 'map' : 'warning'} size={14} />
            {responsiveStatus !== 'verified' && <span className="sr-only xl:not-sr-only">{responsiveStatus === 'failed' ? 'Responsive layout failed' : 'Responsive layout pending'}</span>}
          </button>}
        </div>
        {matrixWorkspace&&onOpenDependencyMap?<button type="button" title="Dependency map" aria-label="Dependency map" aria-pressed={Boolean(dependencyView)} onClick={onOpenDependencyMap} className="ml-auto inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted hover:bg-raised hover:text-white aria-pressed:bg-raised aria-pressed:text-white"><Icon name="map" size={15}/><span>Map</span></button>:<span className="min-w-0 truncate text-right tabular-nums" aria-label={versionLabel??`Version ${currentVersionNumber} · Local session`}>
          <span className="sm:hidden" aria-hidden="true">{versionLabel??("V"+currentVersionNumber)}</span><span className="hidden sm:inline" aria-hidden="true">{versionLabel??("Version "+currentVersionNumber+" · Local session")}</span>
        </span>}
      </footer>
    </div>
  )
}
