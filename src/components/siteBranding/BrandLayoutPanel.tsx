import type {BrandingContext} from './useSiteBrandingModel'
import {getCardRadiusCss} from '../../branding'

type Props=Pick<BrandingContext,'activeRadius'|'commitBranding'|'onCommitSite'|'onPreviewSite'|'site'|'tab'>

export function BrandLayoutPanel({activeRadius,commitBranding,onCommitSite,onPreviewSite,site,tab}:Props){
  return <>
        {tab === 'layout' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="text-[10.5px] text-muted/75">Card & panel corners</div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'sharp' as const, label: 'Sharp' },
                  { id: 'soft' as const, label: 'Soft' },
                  { id: 'plush' as const, label: 'Plush' },
                ]).map(opt => {
                  const active = activeRadius === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onMouseEnter={() =>
                        onPreviewSite({
                          ...site,
                          branding: { ...(site.branding ?? {}), radiusScale: opt.id },
                        })
                      }
                      onFocus={() =>
                        onPreviewSite({
                          ...site,
                          branding: { ...(site.branding ?? {}), radiusScale: opt.id },
                        })
                      }
                      onBlur={() => onPreviewSite(null)}
                      onClick={() =>
                        commitBranding({ radiusScale: opt.id }, `Corners: ${opt.label}`)
                      }
                      className={`flex flex-col items-center gap-2 rounded-xl p-2.5 transition-colors ${
                        active
                          ? 'bg-white/[0.12] ring-1 ring-white/25'
                          : 'bg-white/[0.03] ring-1 ring-white/[0.06] hover:bg-white/[0.07]'
                      }`}
                    >
                      <span
                        className="h-6 w-12 border border-white/30 bg-white/[0.08]"
                        style={{ borderRadius: getCardRadiusCss(opt.id) }}
                      />
                      <span className="text-[10px] font-medium text-white/85">{opt.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10.5px] text-muted/75">Hero & section density</div>
              <div className="grid grid-cols-2 gap-1.5">
                {([
                  { compact: false, label: 'Airy', desc: 'Open vertical rhythm' },
                  { compact: true, label: 'Compact', desc: 'Tighter above the fold' },
                ]).map(opt => {
                  const active = Boolean(site.compact) === opt.compact
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onMouseEnter={() => onPreviewSite({ ...site, compact: opt.compact })}
                      onFocus={() => onPreviewSite({ ...site, compact: opt.compact })}
                      onBlur={() => onPreviewSite(null)}
                      onClick={() => {
                        onPreviewSite(null)
                        onCommitSite({ ...site, compact: opt.compact }, `Spacing: ${opt.label}`, opt.desc)
                      }}
                      className={`rounded-xl px-3 py-2 text-left transition-colors ${
                        active
                          ? 'bg-white/[0.12] text-white ring-1 ring-white/25'
                          : 'bg-white/[0.03] text-muted ring-1 ring-white/[0.06] hover:bg-white/[0.07] hover:text-white'
                      }`}
                    >
                      <div className="text-[11px] font-medium text-white/95">{opt.label}</div>
                      <div className="text-[10px] text-muted/65">{opt.desc}</div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
  </>
}
