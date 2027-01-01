import type {BrandingContext} from './useSiteBrandingModel'
import {getButtonRadiusCss} from '../../branding'

type Props=Pick<BrandingContext,'accent'|'activeBtnShape'|'activeBtnStyle'|'commitBranding'|'ctaText'|'onPreviewSite'|'site'|'tab'>

export function BrandButtonPanel({accent,activeBtnShape,activeBtnStyle,commitBranding,ctaText,onPreviewSite,site,tab}:Props){
  return <>
        {tab === 'buttons' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="text-[10.5px] text-muted/75">Button shape</div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'sharp' as const, label: 'Sharp' },
                  { id: 'rounded' as const, label: 'Rounded' },
                  { id: 'pill' as const, label: 'Pill' },
                ]).map(opt => {
                  const active = activeBtnShape === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onMouseEnter={() =>
                        onPreviewSite({
                          ...site,
                          branding: { ...(site.branding ?? {}), buttonShape: opt.id },
                        })
                      }
                      onFocus={() =>
                        onPreviewSite({
                          ...site,
                          branding: { ...(site.branding ?? {}), buttonShape: opt.id },
                        })
                      }
                      onBlur={() => onPreviewSite(null)}
                      onClick={() =>
                        commitBranding({ buttonShape: opt.id }, `Buttons: ${opt.label}`)
                      }
                      className={`flex flex-col items-center gap-2 rounded-xl p-2.5 transition-colors ${
                        active
                          ? 'bg-white/[0.12] ring-1 ring-white/25'
                          : 'bg-white/[0.03] ring-1 ring-white/[0.06] hover:bg-white/[0.07]'
                      }`}
                    >
                      <span
                        className="inline-flex h-6 items-center px-3 text-[9.5px] font-bold"
                        style={{
                          backgroundColor: accent,
                          color: ctaText,
                          borderRadius: getButtonRadiusCss(opt.id),
                        }}
                      >
                        CTA
                      </span>
                      <span className="text-[10px] font-medium text-white/85">{opt.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10.5px] text-muted/75">Button style</div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'solid' as const, label: 'Solid' },
                  { id: 'outline' as const, label: 'Outline' },
                  { id: 'contrast' as const, label: 'Contrast' },
                ]).map(opt => {
                  const active = activeBtnStyle === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onMouseEnter={() =>
                        onPreviewSite({
                          ...site,
                          branding: { ...(site.branding ?? {}), buttonStyle: opt.id },
                        })
                      }
                      onFocus={() =>
                        onPreviewSite({
                          ...site,
                          branding: { ...(site.branding ?? {}), buttonStyle: opt.id },
                        })
                      }
                      onBlur={() => onPreviewSite(null)}
                      onClick={() =>
                        commitBranding({ buttonStyle: opt.id }, `Button style: ${opt.label}`)
                      }
                      className={`flex flex-col items-center gap-2 rounded-xl p-2.5 transition-colors ${
                        active
                          ? 'bg-white/[0.12] ring-1 ring-white/25'
                          : 'bg-white/[0.03] ring-1 ring-white/[0.06] hover:bg-white/[0.07]'
                      }`}
                    >
                      <span
                        className="inline-flex h-6 items-center px-3 text-[9.5px] font-bold"
                        style={{
                          borderRadius: getButtonRadiusCss(activeBtnShape),
                          ...(opt.id === 'outline'
                            ? {
                                backgroundColor: 'transparent',
                                color: accent,
                                border: `1.5px solid ${accent}`,
                              }
                            : opt.id === 'contrast'
                              ? { backgroundColor: '#f5f7f0', color: '#111512' }
                              : { backgroundColor: accent, color: ctaText }),
                        }}
                      >
                        CTA
                      </span>
                      <span className="text-[10px] font-medium text-white/85">{opt.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
  </>
}
