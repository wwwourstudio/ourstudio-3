import type {BrandingContext} from './useSiteBrandingModel'
import {applyPaletteToSite,BRAND_PALETTES,pickReadableText} from '../../branding'

type Props=Pick<BrandingContext,'accent'|'bodyBg'|'bodyContrast'|'bodyGrade'|'headerBg'|'onCommitSite'|'onPreviewSite'|'site'|'tab'>

export function BrandColorPanel({accent,bodyBg,bodyContrast,bodyGrade,headerBg,onCommitSite,onPreviewSite,site,tab}:Props){
  return <>
        {tab === 'colors' && (
          <>
            <details className="os-dna-advanced-logo os-dna-preset-palettes"><summary>Preset palettes</summary><div className="os-dna-palette-grid mt-2">
              {BRAND_PALETTES.map(palette => {
                const active =
                  site.branding?.paletteId === palette.id ||
                  (bodyBg.toLowerCase() === palette.bodyBg.toLowerCase() &&
                    accent.toLowerCase() === palette.accent.toLowerCase())
                return (
                  <button
                    key={palette.id}
                    type="button"
                    onMouseEnter={() => onPreviewSite(applyPaletteToSite(site, palette))}
                    onFocus={() => onPreviewSite(applyPaletteToSite(site, palette))}
                    onBlur={() => onPreviewSite(null)}
                    onClick={() => {
                      const next = applyPaletteToSite(site, palette)
                      onPreviewSite(null)
                      onCommitSite(next, `Palette: ${palette.name}`, palette.summary)
                    }}
                    className={`os-dna-palette-card ${
                      active
                        ? 'bg-white/[0.12] text-white ring-1 ring-white/25'
                        : 'bg-white/[0.03] text-muted ring-1 ring-white/[0.06] hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-5 w-12 shrink-0 overflow-hidden rounded-md ring-1 ring-white/15"
                      >
                        <span className="h-full w-1/3" style={{ backgroundColor: palette.bodyBg }} />
                        <span className="h-full w-1/3" style={{ backgroundColor: palette.headerBg }} />
                        <span className="h-full w-1/3" style={{ backgroundColor: palette.accent }} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-medium text-white/95">
                          {palette.name}
                        </span>

                      </span>
                    </div>
                    <span className="os-dna-palette-state">{active ? 'Active' : 'Apply'}</span>
                  </button>
                )
              })}
            </div></details>

            <div className="os-dna-custom-colors">
              <div className="flex min-w-0 flex-wrap items-center gap-3">
                {[
                  {
                    label: 'Canvas',
                    value: bodyBg,
                    onChange: (val: string) =>
                      onCommitSite(
                        {
                          ...site,
                          styles: {
                            ...site.styles,
                            body: { ...(site.styles.body ?? {}), backgroundColor: val, color: pickReadableText(val) },
                          },
                        },
                        'Updated canvas color',
                      ),
                  },
                  {
                    label: 'Header',
                    value: headerBg,
                    onChange: (val: string) =>
                      onCommitSite(
                        {
                          ...site,
                          styles: {
                            ...site.styles,
                            header: { ...(site.styles.header ?? {}), backgroundColor: val, color: pickReadableText(val) },
                            footer: { ...(site.styles.footer ?? {}), backgroundColor: val, color: pickReadableText(val) },
                          },
                        },
                        'Updated header color',
                      ),
                  },
                  {
                    label: 'Accent',
                    value: accent,
                    onChange: (val: string) => onCommitSite({ ...site, accent: val }, 'Updated accent color'),
                  },
                ].map(item => (
                  <label key={item.label} className="inline-flex cursor-pointer items-center gap-1.5 text-[10px] text-muted/80">
                    <input
                      type="color"
                      value={/^#[\da-f]{6}$/i.test(item.value) ? item.value : '#e6f66a'}
                      onChange={e => item.onChange(e.target.value)}
                      aria-label={`Custom ${item.label.toLowerCase()} color`}
                      className="size-4 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
              <span className="shrink-0 text-[10px] tabular-nums text-muted/70">
                Contrast {bodyContrast.toFixed(1)}:1 · {bodyGrade}
              </span>
            </div>
          </>
        )}
  </>
}
