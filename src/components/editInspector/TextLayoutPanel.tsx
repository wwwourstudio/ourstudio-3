import type {InspectorPanelContext} from './useInspectorModel'
import {PADDING_PRESETS,MARGIN_PRESETS,chipClass} from './presets'
import {SpacingControl} from './SpacingControl'

type Props=Pick<InspectorPanelContext,'draftLineHeight'|'draftSize'|'isPlainText'|'onCommitStyle'|'onPreviewStyle'|'selected'|'setDraftLineHeight'|'setDraftSize'|'styleState'|'tab'>

export function TextLayoutPanel({draftLineHeight,draftSize,isPlainText,onCommitStyle,onPreviewStyle,selected,setDraftLineHeight,setDraftSize,styleState,tab}:Props){
  return <>
        {tab === 'layout' && isPlainText && (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted/80">Align</span>
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5" role="group" aria-label="Text alignment">
                {(['left', 'center', 'right'] as const).map(align => (
                  <button
                    key={align}
                    type="button"
                    aria-pressed={styleState.textAlign === align}
                    onClick={() => onCommitStyle(selected.id, { textAlign: align }, selected.label)}
                    className={`capitalize ${chipClass(styleState.textAlign === align)}`}
                  >
                    {align}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-[11px] text-muted/80">Size</span>
              <input
                type="range"
                min={10}
                max={96}
                value={draftSize}
                onInput={e => {
                  const val = Number((e.target as HTMLInputElement).value)
                  setDraftSize(val)
                  onPreviewStyle(selected.id, { fontSize: `${val}px` })
                }}
                onMouseUp={() => onCommitStyle(selected.id, { fontSize: `${draftSize}px` }, selected.label)}
                onTouchEnd={() => onCommitStyle(selected.id, { fontSize: `${draftSize}px` }, selected.label)}
                onKeyUp={() => onCommitStyle(selected.id, { fontSize: `${draftSize}px` }, selected.label)}
                className="h-1 flex-1 cursor-pointer accent-white"
              />
              <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftSize}px</span>
            </label>
            <label className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-[11px] text-muted/80">Leading</span>
              <input
                type="range"
                min={0.85}
                max={2.1}
                step={0.05}
                value={draftLineHeight}
                onInput={e => {
                  const val = Number((e.target as HTMLInputElement).value)
                  setDraftLineHeight(val)
                  onPreviewStyle(selected.id, { lineHeight: String(val) })
                }}
                onMouseUp={() => onCommitStyle(selected.id, { lineHeight: String(draftLineHeight) }, selected.label)}
                onTouchEnd={() => onCommitStyle(selected.id, { lineHeight: String(draftLineHeight) }, selected.label)}
                onKeyUp={() => onCommitStyle(selected.id, { lineHeight: String(draftLineHeight) }, selected.label)}
                className="h-1 flex-1 cursor-pointer accent-white"
              />
              <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftLineHeight.toFixed(2)}</span>
            </label>
            <SpacingControl
              label="Padding"
              value={styleState.padding}
              presets={PADDING_PRESETS}
              elementId={selected.id}
              onPreview={css => onPreviewStyle(selected.id, { padding: css })}
              onCommit={css => onCommitStyle(selected.id, { padding: css }, selected.label)}
              onReset={() => onCommitStyle(selected.id, { padding: undefined }, selected.label)}
            />
            <SpacingControl
              label="Margin"
              value={styleState.margin}
              presets={MARGIN_PRESETS}
              elementId={selected.id}
              onPreview={css => onPreviewStyle(selected.id, { margin: css })}
              onCommit={css => onCommitStyle(selected.id, { margin: css }, selected.label)}
              onReset={() => onCommitStyle(selected.id, { margin: undefined }, selected.label)}
            />
          </>
        )}
  </>
}
