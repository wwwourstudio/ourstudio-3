import type {InspectorPanelContext} from './useInspectorModel'
import {FILTER_PRESETS,chipClass} from './presets'

type Props=Pick<InspectorPanelContext,'draftOpacity'|'draftRadius'|'isMedia'|'onCommitStyle'|'onPreviewStyle'|'selected'|'setDraftOpacity'|'setDraftRadius'|'styleState'|'tab'>

export function MediaStylePanel({draftOpacity,draftRadius,isMedia,onCommitStyle,onPreviewStyle,selected,setDraftOpacity,setDraftRadius,styleState,tab}:Props){
  return <>
        {tab === 'style' && isMedia && (
          <>
            <div className="space-y-1.5">
              <div className="text-[11px] text-muted/80">Filter</div>
              <div className="flex flex-wrap gap-1">
                {FILTER_PRESETS.map(preset => (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={(styleState.filter || 'none') === preset.value}
                    onClick={() => onCommitStyle(selected.id, { filter: preset.value }, selected.label)}
                    className={chipClass((styleState.filter || 'none') === preset.value)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-[11px] text-muted/80">Radius</span>
              <input
                type="range"
                min={0}
                max={36}
                value={draftRadius}
                onInput={e => {
                  const val = Number((e.target as HTMLInputElement).value)
                  setDraftRadius(val)
                  onPreviewStyle(selected.id, { borderRadius: `${val}px` })
                }}
                onMouseUp={() => onCommitStyle(selected.id, { borderRadius: `${draftRadius}px` }, selected.label)}
                onTouchEnd={() => onCommitStyle(selected.id, { borderRadius: `${draftRadius}px` }, selected.label)}
                onKeyUp={() => onCommitStyle(selected.id, { borderRadius: `${draftRadius}px` }, selected.label)}
                className="h-1 flex-1 cursor-pointer accent-white"
              />
              <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftRadius}px</span>
            </label>
            <label className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-[11px] text-muted/80">Opacity</span>
              <input
                type="range"
                min={15}
                max={100}
                value={draftOpacity}
                onInput={e => {
                  const val = Number((e.target as HTMLInputElement).value)
                  setDraftOpacity(val)
                  onPreviewStyle(selected.id, { opacity: String(val / 100) })
                }}
                onMouseUp={() => onCommitStyle(selected.id, { opacity: String(draftOpacity / 100) }, selected.label)}
                onTouchEnd={() => onCommitStyle(selected.id, { opacity: String(draftOpacity / 100) }, selected.label)}
                onKeyUp={() => onCommitStyle(selected.id, { opacity: String(draftOpacity / 100) }, selected.label)}
                className="h-1 flex-1 cursor-pointer accent-white"
              />
              <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftOpacity}%</span>
            </label>
          </>
        )}
  </>
}
