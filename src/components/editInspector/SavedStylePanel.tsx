import type {InspectorPanelContext} from './useInspectorModel'
import {Bookmark,RefreshCw,X} from 'lucide-react'

type Props=Pick<InspectorPanelContext,'onApplySavedStyle'|'onDeleteSavedStyle'|'onPreviewStyle'|'onRemixAB'|'onSaveCurrentStyle'|'savedStyles'|'selected'|'styleState'|'tab'>

export function SavedStylePanel({onApplySavedStyle,onDeleteSavedStyle,onPreviewStyle,onRemixAB,onSaveCurrentStyle,savedStyles,selected,styleState,tab}:Props){
  return <>
        {tab === 'style' && (onSaveCurrentStyle || onRemixAB || savedStyles.length > 0) && (
          <div className="space-y-2 border-t border-white/10 pt-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-white/70">
                Saved &amp; A/B{savedStyles.length > 0 ? ` (${savedStyles.length})` : ''}
              </span>
              <div className="flex items-center gap-1">
                {onSaveCurrentStyle && (
                  <button
                    type="button"
                    onClick={() => onSaveCurrentStyle(selected.id, selected.label, { ...styleState })}
                    className="inline-flex h-6 items-center gap-1 rounded border border-white/20 bg-black px-2 text-[10px] font-medium text-white transition-colors hover:bg-white hover:text-black"
                  >
                    <Bookmark className="size-2.5" />
                    <span>Save</span>
                  </button>
                )}
                {onRemixAB && (
                  <button
                    type="button"
                    onClick={() => onRemixAB(selected.id, selected.label)}
                    className="inline-flex h-6 items-center gap-1 rounded bg-white px-2 text-[10px] font-semibold text-black transition-opacity hover:opacity-85"
                  >
                    <RefreshCw className="size-2.5" />
                    <span>Remix A/B</span>
                  </button>
                )}
              </div>
            </div>
            {savedStyles.length > 0 ? (
              <div className="grid grid-cols-2 gap-1.5" onMouseLeave={() => onPreviewStyle(selected.id, styleState)}>
                {savedStyles.map(item => (
                  <div
                    key={item.id}
                    className="group relative flex items-center gap-1 rounded border border-white/15 bg-black px-2 py-1.5 transition-colors hover:bg-white hover:text-black"
                  >
                    <button
                      type="button"
                      onMouseEnter={() => onPreviewStyle(selected.id, item.style)}
                      onClick={() => onApplySavedStyle?.(selected.id, item.style, item.title)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate text-[10.5px] font-medium text-white group-hover:text-black">
                        {item.title}
                      </div>
                      <div className="truncate text-[9px] uppercase tracking-[0.06em] text-white/50 group-hover:text-black/60">
                        {item.source === 'ab' ? 'A/B' : item.source === 'remix' ? 'Remix' : 'Saved'}
                      </div>
                    </button>
                    {onDeleteSavedStyle && (
                      <button
                        type="button"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => onDeleteSavedStyle(item.id)}
                        className="shrink-0 rounded p-0.5 text-white/40 opacity-0 transition-opacity hover:bg-black/15 hover:text-black focus:opacity-100 group-hover:opacity-100"
                      >
                        <X className="size-2.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-white/45">
                No saved looks yet. Save this style or click Remix A/B.
              </p>
            )}
          </div>
        )}
  </>
}
