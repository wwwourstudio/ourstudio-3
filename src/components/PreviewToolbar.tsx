import type { RefObject } from 'react'
import type { SitePage } from '../builderData'
import { Icon, minimalIcon } from './Icon'

export type PreviewToolbarProps = {
  protectedProject?:boolean
  onOpenSource?:()=>void
  onOpenDependencyMap?:()=>void
  onOpenTodo?:()=>void
  dependencyView?:'dependencies'|'todo'
  editMode: boolean
  editDirty: boolean
  onToggleEditMode: () => void
  pagesMenuRef: RefObject<HTMLDivElement | null>
  pagesOpen: boolean
  setPagesOpen: (updater: boolean | ((open: boolean) => boolean)) => void
  activePage: SitePage
  sitePages: SitePage[]
  onSwitchSitePage: (pageId: string) => void
  onDeleteSitePage: (pageId: string) => void
  newPageName: string
  setNewPageName: (next: string) => void
  onCreateSitePage: () => void
  deviceMenuRef: RefObject<HTMLDivElement | null>
  deviceOpen: boolean
  setDeviceOpen: (updater: boolean | ((open: boolean) => boolean)) => void
  device: 'desktop' | 'tablet' | 'mobile'
  setDevice: (next: 'desktop' | 'tablet' | 'mobile') => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  historyOpen: boolean
  onToggleHistory: () => void
  expanded: boolean
  onToggleExpanded: () => void
  hiddenElements?: {id:string;label:string}[]
  onShowHidden?: (id:string)=>void
}

export function PreviewToolbar({
  protectedProject=false,
  onOpenSource,
  onOpenDependencyMap,onOpenTodo,dependencyView,
  editMode,
  editDirty,
  onToggleEditMode,
  pagesMenuRef,
  pagesOpen,
  setPagesOpen,
  activePage,
  sitePages,
  onSwitchSitePage,
  onDeleteSitePage,
  newPageName,
  setNewPageName,
  onCreateSitePage,
  deviceMenuRef,
  deviceOpen,
  setDeviceOpen,
  device,
  setDevice,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  historyOpen,
  onToggleHistory,
  expanded,
  onToggleExpanded,
  hiddenElements = [],
  onShowHidden,
}: PreviewToolbarProps) {
  return (
    <div className="os-preview-toolbar relative z-30 flex shrink-0 items-center justify-between gap-1.5 border-b border-line bg-panel px-2.5 py-2 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:px-3">
      <div className="flex min-w-0 items-center gap-1 justify-self-start">{onOpenSource&&<button type="button" onClick={onOpenSource} title="Open source code" className="inline-flex h-7 shrink-0 items-center rounded-md px-2 text-[11px] text-muted hover:bg-white/10 hover:text-white">Code</button>}
        <button
          type="button"
          aria-pressed={editMode}
          title={editMode && editDirty
              ? 'Save changes and exit edit mode'
              : editMode
                ? 'Exit edit mode'
                : 'Edit elements, swap media, and drag sections/cards/rows'
          }
          onClick={onToggleEditMode}
          className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold transition-all duration-150 ${
            editMode && editDirty
              ? 'bg-white text-black shadow-[0_1px_12px_rgba(255,255,255,0.22)] ring-1 ring-white/40 hover:bg-white/90'
              : editMode
                ? 'bg-white text-black shadow-[0_1px_10px_rgba(255,255,255,0.16)] hover:bg-white/90'
                : 'bg-white/[0.12] text-white/90 hover:bg-white/[0.18] hover:text-white'
          }`}
        >
          {editMode && editDirty ? (
            <Icon name="check" size={13} />
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="13"
              height="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
            >
              <path d="m5 3 14 10-6.4 1.4L9.7 20 5 3Z" />
            </svg>
          )}
          <span>{editMode && editDirty ? 'Save' : 'Edit'}</span>
        </button>
        {hiddenElements.length > 0 && onShowHidden && <details className="relative shrink-0">
          <summary aria-label={`Hidden elements (${hiddenElements.length})`} className="flex h-7 cursor-pointer list-none items-center rounded-md px-1.5 text-[10px] text-muted hover:bg-white/10 [&::-webkit-details-marker]:hidden">Hidden {hiddenElements.length}</summary>
          <div className="absolute top-full left-0 z-40 mt-1 max-h-[45vh] w-[min(220px,calc(100vw-20px))] overflow-y-auto rounded-xl border border-line bg-panel p-2 shadow-xl">
            <p className="mb-1 px-1 text-[10px] text-muted">Hidden on this page</p>
            {hiddenElements.map(item=><button type="button" key={item.id} aria-label={`Show ${item.label}`} onClick={()=>onShowHidden(item.id)} className="block min-h-8 w-full rounded px-2 text-left text-xs break-words hover:bg-white/10 ">Show {item.label}</button>)}
          </div>
        </details>}
        <div ref={pagesMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setPagesOpen(o => !o)}
            aria-expanded={pagesOpen}
            aria-haspopup="menu"
            className="inline-flex h-7 items-center gap-1 rounded-md bg-transparent px-2 text-[11px] font-medium text-muted transition-colors hover:bg-white/10 hover:text-white aria-expanded:bg-white/10 aria-expanded:text-white"
          >
            <span className="max-w-[84px] truncate">{activePage.name}</span>
            <Icon name="chevron" size={12} />
          </button>
          {pagesOpen && (
            <div
              role="menu"
              aria-label="Site pages"
              className="absolute top-full left-0 z-40 mt-1.5 w-56 rounded-xl bg-[#1a1a1c]/95 p-2 shadow-[0_18px_50px_rgba(0,0,0,0.68)] backdrop-blur-xl"
            >
              <div className="mb-1.5 flex items-center justify-between px-1.5">
                <span className="text-[10px] font-semibold tracking-wider text-muted/75 uppercase">Pages</span>
                <span className="text-[10px] text-muted/60 tabular-nums">{sitePages.length}</span>
              </div>
              <div className="space-y-0.5">
                {sitePages.map(p => {
                  const isCurrent = p.id === activePage.id
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center gap-1 rounded-lg px-2 py-1.5 ${
                        isCurrent ? 'bg-white/[0.12] text-white' : 'text-muted hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <button
                        type="button"
                        aria-current={isCurrent ? 'page' : undefined}
                        onClick={() => onSwitchSitePage(p.id)}
                        className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-[11px] font-medium"
                      >
                        <span className="truncate">{p.name}</span>
                        {isCurrent && <Icon name="check" size={11} />}
                      </button>
                      {!protectedProject&&sitePages.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteSitePage(p.id)}
                          aria-label={`Delete ${p.name} page`}
                          className="inline-flex size-5 items-center justify-center rounded text-white/45 hover:bg-white/[0.1] hover:text-white"
                        >
                          <Icon name="trash" size={11} />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
              {!protectedProject&&<form
                onSubmit={e => {
                  e.preventDefault()
                  onCreateSitePage()
                }}
                className="mt-2 flex items-center gap-1.5 border-t border-white/[0.06] pt-2"
              >
                <input
                  type="text"
                  value={newPageName}
                  onChange={e => setNewPageName(e.target.value)}
                  placeholder="Add page…"
                  aria-label="New page name"
                  className="h-7 min-w-0 flex-1 rounded-md bg-white/[0.05] px-2 text-[11px] text-white outline-none placeholder:text-muted/50"
                />
                <button
                  type="submit"
                  className="h-7 shrink-0 rounded-md bg-white px-2 text-[11px] font-semibold text-black hover:bg-white/90"
                >
                  Add
                </button>
              </form>}
            </div>
          )}
        </div>
      </div>
      <div ref={deviceMenuRef} className="relative inline-flex items-center">
        <button
          type="button"
          onClick={() => setDeviceOpen(o => !o)}
          aria-expanded={deviceOpen}
          aria-haspopup="menu"
          aria-label={`Preview device: ${device}`}
          title={`Preview device (${device})`}
          className="inline-flex h-7 items-center gap-1 rounded-md bg-transparent px-2 text-muted/80 transition-colors hover:bg-white/10 hover:text-white aria-expanded:bg-white/10 aria-expanded:text-white"
        >
          <Icon name={device === 'desktop' ? 'monitor' : device === 'tablet' ? 'tablet' : 'phone'} size={15} />
          <Icon name="chevron" size={11} />
        </button>
        {deviceOpen && (
          <div
            role="menu"
            aria-label="Preview device"
            className="os-fade-in absolute top-full left-1/2 z-40 mt-1.5 w-36 -translate-x-1/2 rounded-xl bg-[#1a1a1c]/95 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.68)] backdrop-blur-xl"
          >
            {([
              { id: 'desktop' as const, label: 'Desktop', icon: 'monitor' as const },
              { id: 'tablet' as const, label: 'Tablet', icon: 'tablet' as const },
              { id: 'mobile' as const, label: 'Mobile', icon: 'phone' as const },
            ]).map(opt => {
              const active = device === opt.id
              return (
                <button
                  type="button"
                  key={opt.id}
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    setDevice(opt.id)
                    setDeviceOpen(false)
                  }}
                  className={`flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left text-[11px] font-medium transition-colors ${
                    active ? 'bg-white/[0.12] text-white' : 'text-muted hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Icon name={opt.icon} size={14} />
                  <span className="flex-1">{opt.label}</span>
                  {active && <Icon name="check" size={12} />}
                </button>
              )
            })}
          </div>
        )}
      </div>
      <div role="group" aria-label="Preview actions" className="flex items-center gap-1 justify-self-end">
        <button
          type="button"
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
          disabled={!canUndo}
          onClick={onUndo}
          className={`${minimalIcon} disabled:opacity-30`}
        >
          <Icon name="undo" size={15} />
        </button>
        <button
          type="button"
          aria-label="Redo"
          title="Redo (Ctrl+Shift+Z)"
          disabled={!canRedo}
          onClick={onRedo}
          className={`${minimalIcon} disabled:opacity-30`}
        >
          <Icon name="redo" size={15} />
        </button>
        {onOpenDependencyMap&&<button type="button" title="Dependency map" aria-label="Dependency map" aria-pressed={dependencyView==='dependencies'} onClick={onOpenDependencyMap} className="inline-flex h-7 items-center rounded-md px-2 text-[11px] text-muted hover:bg-white/10 hover:text-white aria-pressed:bg-white/10 aria-pressed:text-white">Map</button>}
        {onOpenTodo&&<button type="button" title="Project to-do list" aria-label="Project to-do list" aria-pressed={dependencyView==='todo'} onClick={onOpenTodo} className="inline-flex h-7 items-center rounded-md px-2 text-[11px] text-muted hover:bg-white/10 hover:text-white aria-pressed:bg-white/10 aria-pressed:text-white">To-do</button>}
        <button
          type="button"
          aria-label="History changelog"
          title="History changelog"
          aria-expanded={historyOpen}
          aria-pressed={historyOpen}
          className={minimalIcon}
          onClick={onToggleHistory}
        >
          <Icon name="history" size={16} />
        </button>
        <button
          type="button"
          aria-label={expanded ? 'Exit expanded preview' : 'Expand preview'}
          title={expanded ? 'Exit expanded preview' : 'Expand preview'}
          aria-pressed={expanded}
          className={`${minimalIcon} hidden lg:inline-flex`}
          onClick={onToggleExpanded}
        >
          <Icon name={expanded ? 'collapse' : 'expand'} size={16} />
        </button>
      </div>
    </div>
  )
}
