import type {InspectorPanelContext} from './useInspectorModel'
import {SWATCHES,FONT_WEIGHTS,chipClass} from './presets'
import {GoogleFontPicker} from '../../GoogleFontPicker'

type Props=Pick<InspectorPanelContext,'colorTimerRef'|'draftColor'|'draftSize'|'draftTracking'|'isPlainText'|'onCommitStyle'|'onPreviewStyle'|'selected'|'setDraftColor'|'setDraftSize'|'setDraftTracking'|'site'|'sourceEdit'|'styleState'|'tab'>

export function TypographyStylePanel({colorTimerRef,draftColor,draftSize,draftTracking,isPlainText,onCommitStyle,onPreviewStyle,selected,setDraftColor,setDraftSize,setDraftTracking,site,sourceEdit,styleState,tab}:Props){
  return <>
        {tab === 'style' && isPlainText && (
          <>
            <GoogleFontPicker
              disabled={Boolean(sourceEdit)}
              label="Font"
              value={styleState.fontFamily}
              defaultFamily={selected.tag === 'h1' || selected.tag === 'h2' ? site.branding?.displayFontName || 'Manrope' : site.branding?.bodyFontName || 'Manrope'}
              suggestKind={selected.tag === 'h1' || selected.tag === 'h2' || selected.tag === 'h3' ? 'display' : 'body'}
              onPreviewFont={cssStack => onPreviewStyle(selected.id, { fontFamily: cssStack ?? undefined, fontSource: undefined })}
              onCommitFont={cssStack => onCommitStyle(selected.id, { fontFamily: cssStack, fontSource: 'google-selected' }, selected.label)}
              onResetFont={() => onCommitStyle(selected.id, { fontFamily: undefined, fontSource: undefined }, selected.label)}
            />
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
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted/80">Weight</span>
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
                {FONT_WEIGHTS.map(w => (
                  <button
                    key={w.value}
                    type="button"
                    aria-pressed={styleState.fontWeight === w.value}
                    onClick={() => onCommitStyle(selected.id, { fontWeight: w.value }, selected.label)}
                    className={chipClass(styleState.fontWeight === w.value)}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted/80">Style</span>
              <div className="flex items-center gap-1.5">
                <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5" role="group" aria-label="Font style">
                  {([
                    { value: 'normal' as const, label: 'Normal', cls: '' },
                    { value: 'italic' as const, label: 'Italic', cls: 'italic' },
                  ]).map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={(styleState.fontStyle || 'normal') === opt.value}
                      onClick={() => onCommitStyle(selected.id, { fontStyle: opt.value }, selected.label)}
                      className={`${chipClass((styleState.fontStyle || 'normal') === opt.value)} ${opt.cls}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5" role="group" aria-label="Text case">
                  {([
                    { value: 'none' as const, label: 'Aa' },
                    { value: 'uppercase' as const, label: 'AA' },
                    { value: 'lowercase' as const, label: 'aa' },
                  ]).map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={(styleState.textTransform || 'none') === opt.value}
                      onClick={() => onCommitStyle(selected.id, { textTransform: opt.value }, selected.label)}
                      className={chipClass((styleState.textTransform || 'none') === opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <label className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-[11px] text-muted/80">Tracking</span>
              <input
                type="range"
                min={-0.08}
                max={0.28}
                step={0.01}
                value={draftTracking}
                onInput={e => {
                  const val = Number((e.target as HTMLInputElement).value)
                  setDraftTracking(val)
                  onPreviewStyle(selected.id, { letterSpacing: `${val}em` })
                }}
                onMouseUp={() => onCommitStyle(selected.id, { letterSpacing: `${draftTracking}em` }, selected.label)}
                onTouchEnd={() => onCommitStyle(selected.id, { letterSpacing: `${draftTracking}em` }, selected.label)}
                onKeyUp={() => onCommitStyle(selected.id, { letterSpacing: `${draftTracking}em` }, selected.label)}
                className="h-1 flex-1 cursor-pointer accent-white"
              />
              <span className="w-11 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftTracking.toFixed(2)}em</span>
            </label>
            <div className="space-y-2 border-t border-white/[0.06] pt-2.5">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-white/[0.04] px-2.5 py-2 transition-colors duration-150 hover:bg-white/[0.07]">
                <input
                  type="color"
                  aria-label="Text color"
                  value={draftColor}
                  onChange={e => {
                    const value = e.target.value
                    setDraftColor(value)
                    onPreviewStyle(selected.id, { color: value })
                    if (colorTimerRef.current) window.clearTimeout(colorTimerRef.current)
                    colorTimerRef.current = window.setTimeout(() => {
                      onCommitStyle(selected.id, { color: value, contrastMode: undefined }, selected.label)
                    }, 350)
                  }}
                  className="size-4 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] text-muted/75">Text color</div>
                  <div className="truncate font-mono text-[11px] tabular-nums text-ink">{draftColor}</div>
                </div>
              </label>
              <div className="flex items-center gap-1.5">
                {SWATCHES.map(hex => (
                  <button
                    key={hex}
                    type="button"
                    title={`Apply ${hex} to text`}
                    aria-label={`Set text color to ${hex}`}
                    onClick={() => {
                      setDraftColor(hex)
                      onCommitStyle(selected.id, { color: hex, contrastMode: undefined }, selected.label)
                    }}
                    style={{ backgroundColor: hex }}
                    className="h-5 flex-1 rounded-md ring-1 ring-white/10 transition-transform duration-150 hover:scale-110 hover:ring-white/60"
                  />
                ))}
              </div>
            </div>
          </>
        )}
  </>
}
