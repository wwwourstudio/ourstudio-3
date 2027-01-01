import type {InspectorPanelContext} from './useInspectorModel'
import {SWATCHES,chipClass} from './presets'
import type {ElementStyle} from '../../builderData'
import {GoogleFontPicker} from '../../GoogleFontPicker'

type Props=Pick<InspectorPanelContext,'bgTimerRef'|'colorTimerRef'|'draftBg'|'draftColor'|'draftRadius'|'draftSize'|'generatedHeroAuto'|'isButton'|'isContainer'|'onCommitStyle'|'onPreviewStyle'|'selected'|'setDraftBg'|'setDraftColor'|'setDraftRadius'|'setDraftSize'|'site'|'sourceEdit'|'styleState'|'tab'>

export function ContainerStylePanel({bgTimerRef,colorTimerRef,draftBg,draftColor,draftRadius,draftSize,generatedHeroAuto,isButton,isContainer,onCommitStyle,onPreviewStyle,selected,setDraftBg,setDraftColor,setDraftRadius,setDraftSize,site,sourceEdit,styleState,tab}:Props){
  return <>
        {tab === 'style' && (isContainer || isButton) && (
          <>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-muted/80"><span>Text contrast</span><span>{styleState.contrastMode ?? (generatedHeroAuto?'Auto':styleState.color ? 'Custom' : 'Brand')}</span></div>
              <div role="group" aria-label="Text contrast" className="flex gap-1 rounded-lg bg-white/[0.04] p-1">
                {(['auto','light','dark'] as const).map(mode => <button key={mode} type="button"
                  aria-pressed={styleState.contrastMode===mode||(generatedHeroAuto&&mode==='auto')}
                  onClick={() => onCommitStyle(selected.id, { contrastMode: mode, color: undefined }, selected.label)}
                  className={`min-h-8 flex-1 rounded-md text-[11px] capitalize ${styleState.contrastMode===mode?'bg-white/[0.12] text-white':'text-muted hover:text-white'}`}>{mode}</button>)}
              </div>
              <p className="text-[10px] text-muted/70">Auto adapts to solid fills and known local preview motifs. Images and other gradients or overlays need a separate check. Pick a text color for a custom override.</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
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
                  <div className="text-[10px] text-muted/75">Text</div>
                  <div className="truncate font-mono text-[11px] tabular-nums text-ink">{draftColor}</div>
                </div>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-white/[0.04] px-2.5 py-2 transition-colors duration-150 hover:bg-white/[0.07]">
                <input
                  type="color"
                  aria-label="Fill color"
                  value={draftBg}
                  onChange={e => {
                    const value = e.target.value
                    const patch: Partial<ElementStyle> = styleState.color && !styleState.contrastMode && !generatedHeroAuto
                      ? { backgroundColor: value } : { backgroundColor: value, contrastMode: styleState.contrastMode ?? 'auto' }
                    setDraftBg(value)
                    onPreviewStyle(selected.id, patch)
                    if (bgTimerRef.current) window.clearTimeout(bgTimerRef.current)
                    bgTimerRef.current = window.setTimeout(() => {
                      onCommitStyle(selected.id, patch, selected.label)
                    }, 350)
                  }}
                  className="size-4 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] text-muted/75">Fill</div>
                  <div className="truncate font-mono text-[11px] tabular-nums text-ink">{draftBg}</div>
                </div>
              </label>
            </div>
            <div className="flex items-center gap-1.5">
              {SWATCHES.map(hex => (
                <button
                  key={hex}
                  type="button"
                  title={`Apply ${hex} fill (auto contrast)`}
                  aria-label={`Set fill to ${hex}`}
                  onClick={() => {
                    setDraftBg(hex)
                    onCommitStyle(selected.id, styleState.color && !styleState.contrastMode && !generatedHeroAuto
                      ? { backgroundColor: hex } : { backgroundColor: hex, contrastMode: styleState.contrastMode ?? 'auto' }, selected.label)
                  }}
                  style={{ backgroundColor: hex }}
                  className="h-5 flex-1 rounded-md ring-1 ring-white/10 transition-transform duration-150 hover:scale-110 hover:ring-white/60"
                />
              ))}
            </div>
            <label className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-[11px] text-muted/80">Radius</span>
              <input
                type="range"
                min={0}
                max={isButton ? 48 : 36}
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
            <div className="space-y-2.5 border-t border-white/[0.06] pt-2.5">
              <GoogleFontPicker
                disabled={Boolean(sourceEdit)}
                label="Font"
                value={styleState.fontFamily}
                defaultFamily={site.branding?.bodyFontName || 'Manrope'}
                suggestKind="body"
                onPreviewFont={cssStack => onPreviewStyle(selected.id, { fontFamily: cssStack ?? undefined, fontSource: undefined })}
                onCommitFont={cssStack => onCommitStyle(selected.id, { fontFamily: cssStack, fontSource: 'google-selected' }, selected.label)}
                onResetFont={() => onCommitStyle(selected.id, { fontFamily: undefined, fontSource: undefined }, selected.label)}
              />
              <label className="flex items-center gap-3">
                <span className="w-12 shrink-0 text-[11px] text-muted/80">Size</span>
                <input
                  type="range"
                  min={11}
                  max={isButton ? 28 : 48}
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
            </div>
          </>
        )}
  </>
}
