import type {BrandingContext} from './useSiteBrandingModel'
import {RefreshCw,Shapes} from 'lucide-react'
import {renderLogoMarkSvg} from '../../logoStudio'
import {LOCAL_LOGO_MOTIFS} from '../../localLogoStudio'
import {SVG_STYLES} from './presets'
import type {LocalLogoMotif} from '../../localLogoStudio'

type Props=Pick<BrandingContext,'activeLogoFontObj'|'buildSpecFromConcept'|'currentLogo'|'handleGenerateSvgConcepts'|'headerBg'|'logoAccent'|'logoFont'|'logoText'|'logoTextColor'|'onCommitSite'|'onExportStatus'|'onGenerateLogoPair'|'onPreviewSite'|'setSvgConcepts'|'setSvgError'|'setSvgMotif'|'setSvgStyle'|'site'|'svgConcepts'|'svgError'|'svgMotif'|'svgStyle'|'svgVariation'>

export function LogoConceptPanel({activeLogoFontObj,buildSpecFromConcept,currentLogo,handleGenerateSvgConcepts,headerBg,logoAccent,logoFont,logoText,logoTextColor,onCommitSite,onExportStatus,onGenerateLogoPair,onPreviewSite,setSvgConcepts,setSvgError,setSvgMotif,setSvgStyle,site,svgConcepts,svgError,svgMotif,svgStyle,svgVariation}:Props){
  return <>
            <div className="space-y-2 border-t border-white/[0.06] pt-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-white/90">
                  <Shapes className="size-3 text-muted/80" />
                  <span>Local vector logo mark</span>
                </span>
                {svgConcepts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleGenerateSvgConcepts((svgVariation + 1) % 4)}
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-muted/75 transition-colors hover:bg-white/[0.07] hover:text-white"
                  >
                    <RefreshCw className="size-2.5" />
                    <span>More variations</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Vector mark geometry"
                  value={svgMotif}
                  onChange={e => { onPreviewSite(null); setSvgMotif(e.target.value as LocalLogoMotif);setSvgConcepts([]);setSvgError(null) }}
                  className="h-8 min-w-0 flex-1 rounded-lg bg-[#101012] px-2.5 text-[11px] text-white outline-none ring-1 ring-white/[0.07]"
                >
                  {LOCAL_LOGO_MOTIFS.map(motif=><option key={motif} value={motif}>{motif[0].toUpperCase()+motif.slice(1)}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => handleGenerateSvgConcepts()}
                  className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-white/[0.14] px-2.5 text-[10.5px] font-medium text-white ring-1 ring-white/25 transition-colors hover:bg-white/[0.2]"
                >
                  <Shapes className="size-3" />
                  <span>Generate SVG</span>
                </button>
              </div>

              <div className="flex items-center gap-1">
                {SVG_STYLES.map(opt => {
                  const active = svgStyle === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => { onPreviewSite(null);setSvgStyle(opt.id);setSvgConcepts([]);setSvgError(null) }}
                      className={`flex-1 rounded-md px-1.5 py-1 text-[10px] font-medium transition-colors ${
                        active
                          ? 'bg-white/[0.12] text-white'
                          : 'bg-white/[0.03] text-muted/75 hover:bg-white/[0.07] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>

              {svgError && (
                <div
                  role="alert"
                  className="flex items-start justify-between gap-2 rounded-lg bg-red-500/10 px-2.5 py-2 text-[10px] text-red-200 ring-1 ring-red-400/25"
                >
                  <span className="min-w-0 leading-relaxed">{svgError}</span>
                  <button
                    type="button"
                    onClick={() => handleGenerateSvgConcepts()}
                    className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md bg-white px-2 text-[10px] font-semibold text-black transition-colors hover:bg-white/90 disabled:opacity-50"
                  >
                    <RefreshCw className="size-2.5" />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              {svgConcepts.length > 0 && (
                <div className="grid grid-cols-2 gap-1.5">
                  {svgConcepts.map(concept => {
                    const spec = buildSpecFromConcept(concept)
                    const isApplied =
                      currentLogo?.kind === 'custom' &&
                      currentLogo.name === concept.name &&
                      currentLogo.shapeSource === 'local-geometry' && Boolean(currentLogo.aiShapes?.length)
                    return (
                      <button
                        key={concept.name}
                        type="button"
                        onMouseEnter={() => onPreviewSite({ ...site, logo: spec })}
                        onFocus={() => onPreviewSite({ ...site, logo: spec })}
                        onBlur={() => onPreviewSite(null)}
                        onClick={() => {
                          onPreviewSite(null)
                          onCommitSite(
                            { ...site, logo: spec },
                            `Logo: ${concept.name}`,
                            concept.subtitle,
                          )
                          onExportStatus?.(`Applied vector logo: ${concept.name}`)
                        }}
                        className={`flex flex-col items-center gap-2 rounded-xl px-2.5 py-2.5 text-center transition-colors ${
                          isApplied
                            ? 'bg-white/[0.12] ring-1 ring-white/25'
                            : 'bg-white/[0.03] ring-1 ring-white/[0.07] hover:bg-white/[0.07] hover:ring-white/[0.16]'
                        }`}
                      >
                        <div
                          className="flex h-10 w-full items-center justify-center gap-2 rounded-lg px-2 ring-1 ring-white/[0.06]"
                          style={{ backgroundColor: headerBg }}
                        >
                          <span
                            className="shrink-0 leading-none"
                            dangerouslySetInnerHTML={{ __html: renderLogoMarkSvg(spec, 22, headerBg) }}
                          />
                          <span
                            className="truncate text-[10.5px] leading-none"
                            style={{
                              fontFamily: activeLogoFontObj.family,
                              fontWeight: activeLogoFontObj.weight,
                              color: spec.textColor,
                            }}
                          >
                            {spec.text}
                          </span>
                        </div>
                        <div className="min-w-0 max-w-full">
                          <div className="truncate text-[10.5px] font-medium text-white/95">
                            {concept.name}
                          </div>
                          <div className="truncate text-[9.5px] text-muted/65">
                            {isApplied ? 'Active' : concept.subtitle}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <details className="os-dna-advanced-logo"><summary>Preset logo comparison</summary><div className="pt-2">
            <button
              type="button" disabled={!logoText.trim()}
              onClick={() =>
                onGenerateLogoPair({
                  text: logoText.trim() || site.textOverrides.brand?.trim() || site.title?.trim() || '',
                  font: logoFont,
                  accent: logoAccent,
                  textColor: logoTextColor,
                })
              }
              className="flex h-7 w-full items-center justify-center rounded-lg bg-white/[0.04] text-[10.5px] font-medium text-muted/85 ring-1 ring-white/[0.07] transition-colors hover:bg-white/[0.09] hover:text-white"
            >
              Compare 2 preset logos in chat
            </button>
            </div></details>
  </>
}
