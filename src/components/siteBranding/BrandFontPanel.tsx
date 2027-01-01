import type {BrandingContext} from './useSiteBrandingModel'
import {BRAND_FONTS} from '../../branding'
import {GoogleFontPicker} from '../../GoogleFontPicker'

type Props=Pick<BrandingContext,'activeDisplayFont'|'commitBranding'|'onPreviewSite'|'site'|'tab'>

export function BrandFontPanel({activeDisplayFont,commitBranding,onPreviewSite,site,tab}:Props){
  return <>
        {tab === 'fonts' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-muted/60">
                Suggested pairings
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {BRAND_FONTS.map(font => {
                  const active =
                    !site.branding?.displayFontName &&
                    !site.branding?.bodyFontName &&
                    activeDisplayFont === font.id
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onMouseEnter={() =>
                        onPreviewSite({
                          ...site,
                          branding: {
                            ...(site.branding ?? {}),
                            displayFont: font.id,
                            displayFontName: undefined,
                            bodyFontName: undefined,
                          },
                        })
                      }
                      onFocus={() =>
                        onPreviewSite({
                          ...site,
                          branding: {
                            ...(site.branding ?? {}),
                            displayFont: font.id,
                            displayFontName: undefined,
                            bodyFontName: undefined,
                          },
                        })
                      }
                      onBlur={() => onPreviewSite(null)}
                      onClick={() =>
                        commitBranding(
                          {
                            displayFont: font.id,
                            displayFontName: undefined,
                            bodyFontName: undefined,
                          },
                          `Typography: ${font.label}`,
                          font.pairing,
                        )
                      }
                      className={`rounded-xl px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'bg-white/[0.12] text-white ring-1 ring-white/25'
                          : 'bg-white/[0.03] text-muted ring-1 ring-white/[0.06] hover:bg-white/[0.07] hover:text-white'
                      }`}
                    >
                      <div
                        className="truncate text-[13.5px] leading-tight font-bold text-white/95"
                        style={{ fontFamily: font.displayFamily }}
                      >
                        Aa · {font.label}
                      </div>
                      <div className="mt-0.5 truncate text-[9.5px] text-muted/65">
                        {font.pairing.split('·')[1]?.trim() || 'Pairing'}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-2 border-t border-white/[0.06] pt-2.5">
              <GoogleFontPicker
                label="Heading font (Google Fonts)"
                value={site.branding?.displayFontName}
                defaultFamily={BRAND_FONTS.find(f => f.id === activeDisplayFont)?.label || 'Manrope'}
                suggestKind="display"
                onPreviewFont={(_, family) => {
                  if (!family) {
                    onPreviewSite(null)
                    return
                  }
                  onPreviewSite({
                    ...site,
                    branding: { ...(site.branding ?? {}), displayFontName: family },
                  })
                }}
                onCommitFont={(_, family) =>
                  commitBranding({ displayFontName: family }, `Heading font: ${family}`)
                }
                onResetFont={() =>
                  commitBranding({ displayFontName: undefined }, 'Reset heading font')
                }
              />

              <GoogleFontPicker
                label="Body font (Google Fonts)"
                value={site.branding?.bodyFontName}
                defaultFamily="Manrope"
                suggestKind="body"
                onPreviewFont={(_, family) => {
                  if (!family) {
                    onPreviewSite(null)
                    return
                  }
                  onPreviewSite({
                    ...site,
                    branding: { ...(site.branding ?? {}), bodyFontName: family },
                  })
                }}
                onCommitFont={(_, family) =>
                  commitBranding({ bodyFontName: family }, `Body font: ${family}`)
                }
                onResetFont={() =>
                  commitBranding({ bodyFontName: undefined }, 'Reset body font')
                }
              />

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <label className="flex flex-1 items-center gap-2.5">
                  <span className="shrink-0 text-[10.5px] text-muted/75">Size</span>
                  <input
                    type="range"
                    min={0.85}
                    max={1.3}
                    step={0.05}
                    value={site.branding?.displayScale ?? 1}
                    onInput={e => {
                      const scale = Number((e.target as HTMLInputElement).value)
                      onPreviewSite({
                        ...site,
                        branding: { ...(site.branding ?? {}), displayScale: scale },
                      })
                    }}
                    onMouseUp={e => {
                      const scale = Number((e.target as HTMLInputElement).value)
                      commitBranding({ displayScale: scale }, `Heading scale: ${Math.round(scale * 100)}%`)
                    }}
                    onTouchEnd={e => {
                      const scale = Number((e.target as HTMLInputElement).value)
                      commitBranding({ displayScale: scale }, `Heading scale: ${Math.round(scale * 100)}%`)
                    }}
                    className="h-1 flex-1 cursor-pointer accent-white"
                  />
                  <span className="w-8 shrink-0 text-right font-mono text-[10px] tabular-nums text-muted">
                    {Math.round((site.branding?.displayScale ?? 1) * 100)}%
                  </span>
                </label>
                <div className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-white/[0.04] p-0.5 ring-1 ring-white/[0.06]">
                  {([
                    { italic: false, label: 'Norm', cls: '' },
                    { italic: true, label: 'Ital', cls: 'italic' },
                  ]).map(opt => {
                    const active = Boolean(site.branding?.displayItalic) === opt.italic
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          commitBranding(
                            { displayItalic: opt.italic },
                            `Heading style: ${opt.italic ? 'Italic' : 'Normal'}`,
                          )
                        }
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${opt.cls} ${
                          active
                            ? 'bg-white/[0.12] text-white'
                            : 'text-muted/75 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
  </>
}
