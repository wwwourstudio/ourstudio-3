import type {InspectorPanelContext} from './useInspectorModel'

type Props=Pick<InspectorPanelContext,'availableTabs'|'canMoveDown'|'canMoveUp'|'hasMotion'|'hasOverrides'|'onClearSelection'|'onMove'|'onReplayAnimation'|'onResetElement'|'onResetGeometry'|'onSelectParent'|'parentLabel'|'selected'|'setTab'|'site'|'sourceEdit'|'tab'|'typeBadge'>

export function InspectorHeader({availableTabs,canMoveDown,canMoveUp,hasMotion,hasOverrides,onClearSelection,onMove,onReplayAnimation,onResetElement,onResetGeometry,onSelectParent,parentLabel,selected,setTab,site,sourceEdit,tab,typeBadge}:Props){
  return <>
      {/* Header row */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 rounded-md bg-white/[0.1] px-1.5 py-0.5 font-mono text-[10px] font-medium text-white/90">
            &lt;{selected.tag}&gt;
          </span>
          <span className="truncate text-[12px] font-medium text-white">{selected.label}</span>
          <span className="hidden shrink-0 text-[10px] text-muted/55 sm:inline">· {typeBadge}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {parentLabel && (
            <button
              type="button"
              onClick={onSelectParent}
              title={`Select parent (${parentLabel})`}
              aria-label={`Select parent ${parentLabel}`}
              className="inline-flex size-7 items-center justify-center rounded-lg text-muted/80 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white"
            >
              <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 19V5m-6 6 6-6 6 6" />
              </svg>
            </button>
          )}
          {(canMoveUp || canMoveDown) && (
            <>
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={() => onMove(-1)}
                title="Move earlier"
                aria-label={`Move ${selected.label} earlier`}
                className="inline-flex size-7 items-center justify-center rounded-lg text-muted/80 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-muted/80"
              >
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m7 14 5-5 5 5" />
                </svg>
              </button>
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={() => onMove(1)}
                title="Move later"
                aria-label={`Move ${selected.label} later`}
                className="inline-flex size-7 items-center justify-center rounded-lg text-muted/80 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-muted/80"
              >
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m7 10 5 5 5-5" />
                </svg>
              </button>
            </>
          )}
          {Boolean(site.styles[selected.id]?.width || site.styles[selected.id]?.height || site.styles[selected.id]?.transform) && onResetGeometry && (
            <button
              type="button"
              onClick={onResetGeometry}
              title="Reset size and position"
              aria-label={`Reset size and position for ${selected.label}`}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#e6f66a]/14 px-2 text-[10px] font-semibold text-[#e6f66a] transition-colors duration-150 hover:bg-[#e6f66a]/22"
            >
              Reset size
            </button>
          )}
          {hasOverrides && (
            <button
              type="button"
              onClick={onResetElement}
              title="Reset element overrides"
              aria-label={`Reset ${selected.label}`}
              className="inline-flex size-7 items-center justify-center rounded-lg text-muted/80 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white"
            >
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5" />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={onClearSelection}
            aria-label={sourceEdit?"Collapse element inspector":"Clear selected element"}
            title={sourceEdit?"Collapse inspector; keep selection":"Edit entire page instead (Esc)"}
            className="inline-flex size-7 items-center justify-center rounded-lg text-muted/80 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white"
          >
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-1.5">
        <div role="tablist" aria-label="Element inspector" className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
          {availableTabs.map(item => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              onClick={() => setTab(item)}
              className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors duration-150 ${tab === item ? 'bg-white/[0.12] text-white' : 'text-muted/75 hover:text-white'}`}
            >
              {item}
            </button>
          ))}
        </div>
        {tab === 'motion' && hasMotion && (
          <button
            type="button"
            onClick={() => onReplayAnimation(selected.id)}
            className="shrink-0 whitespace-nowrap rounded-md bg-white/[0.07] px-2 py-1 text-[10px] font-medium text-white transition-colors duration-150 hover:bg-white/[0.14]"
          >
            Replay
          </button>
        )}
      </div>


  </>
}
