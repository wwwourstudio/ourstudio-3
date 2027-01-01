import type {BrandingContext} from './useSiteBrandingModel'
import {Download,Upload} from 'lucide-react'
import {BRAND_WEIGHTS} from '../../branding'
import {downloadLogoPng,downloadLogoSvg,LOGO_COLORS,LOGO_FONTS,renderLogoMarkSvg} from '../../logoStudio'

type Props=Pick<BrandingContext,'activeLogoFontObj'|'commitBranding'|'currentLogo'|'fileRef'|'headerBg'|'logoAccent'|'logoFont'|'logoText'|'logoTextColor'|'onCommitSite'|'onExportStatus'|'onPreviewSite'|'onResetLogo'|'onUploadLogo'|'previewLogoSpec'|'setLogoAccent'|'setLogoFont'|'setLogoText'|'setLogoTextColor'|'site'|'syncCustomLogoField'|'tokens'>

export function LogoIdentityPanel({activeLogoFontObj,commitBranding,currentLogo,fileRef,headerBg,logoAccent,logoFont,logoText,logoTextColor,onCommitSite,onExportStatus,onPreviewSite,onResetLogo,onUploadLogo,previewLogoSpec,setLogoAccent,setLogoFont,setLogoText,setLogoTextColor,site,syncCustomLogoField,tokens}:Props){
  return <>

            <div
              className="flex h-16 w-full items-center justify-center rounded-xl px-4 ring-1 ring-white/[0.08]"
              style={{ backgroundColor: headerBg }}
            >
              {currentLogo?.kind === 'upload' ? (
                <img
                  src={currentLogo.src}
                  alt={currentLogo.text || currentLogo.fileName || logoText}
                  referrerPolicy="no-referrer"
                  className="max-h-9 max-w-[180px] object-contain"
                />
              ) : previewLogoSpec ? (
                <div className="inline-flex max-w-full items-center gap-2.5">
                  <span
                    className="shrink-0 leading-none"
                    dangerouslySetInnerHTML={{ __html: renderLogoMarkSvg(previewLogoSpec, 24, headerBg) }}
                  />
                  <span
                    className="truncate text-[14px] leading-none"
                    style={{
                      fontFamily: activeLogoFontObj.family,
                      fontWeight: activeLogoFontObj.weight,
                      letterSpacing: activeLogoFontObj.letterSpacing,
                      color: previewLogoSpec.textColor,
                    }}
                  >
                    {previewLogoSpec.text}
                  </span>
                </div>
              ) : (
                <span
                  className="truncate text-[14px] leading-none"
                  style={{
                    fontFamily: activeLogoFontObj.family,
                    fontWeight: activeLogoFontObj.weight,
                    letterSpacing: activeLogoFontObj.letterSpacing,
                    color: logoTextColor,
                  }}
                >
                  {logoText.trim() || site.textOverrides.brand || site.title || ''}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/[0.05] px-2.5 text-[10.5px] font-medium text-white/90 ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.1]"
              >
                <Upload className="size-3" />
                <span>Upload logo</span>
              </button>
              {currentLogo && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      downloadLogoSvg(currentLogo)
                      onExportStatus?.('Downloaded logo SVG.')
                    }}
                    className="inline-flex h-7 items-center gap-1 rounded-lg bg-white/[0.05] px-2 text-[10px] font-medium text-white/85 ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.11]"
                  >
                    <Download className="size-3" />
                    <span>SVG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void downloadLogoPng(currentLogo)
                        .then(() => onExportStatus?.('Downloaded logo PNG (3x).'))
                        .catch(() => onExportStatus?.('Could not export PNG. Try SVG instead.'))
                    }}
                    className="inline-flex h-7 items-center rounded-lg bg-white/[0.05] px-2 text-[10px] font-medium text-white/85 ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.11]"
                  >
                    PNG
                  </button>
                  <button
                    type="button"
                    onClick={onResetLogo}
                    className="inline-flex h-7 items-center rounded-lg px-2 text-[10px] font-medium text-muted/70 transition-colors hover:bg-white/[0.07] hover:text-amber-300"
                  >
                    Reset
                  </button>
                </>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*,.svg"
                aria-label="Upload custom logo"
                className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (file) onUploadLogo(file)
                }}
              />
            </div>

            <div className="space-y-2.5">
              <label className="block space-y-1">
                <span className="text-[10px] font-medium text-muted/70">Wordmark text</span>
                <input
                  type="text"
                  value={logoText}
                  maxLength={24}
                  onChange={e => setLogoText(e.target.value)}
                  onBlur={() => {
                    const clean = logoText.trim()
                    if (currentLogo?.kind === 'custom' && clean && clean !== currentLogo.text) {
                      syncCustomLogoField({ text: clean })
                    }
                  }}
                  placeholder="Your site name"
                  aria-label="Logo brand text"
                  className="h-8 w-full rounded-lg bg-white/[0.04] px-2.5 text-[11.5px] font-medium tracking-wide text-white outline-none ring-1 ring-white/[0.07] transition-colors placeholder:text-muted/40 focus-visible:bg-white/[0.07] "
                />
              </label>

            <button type="button" disabled={!logoText.trim()} className="os-dna-secondary w-full" onClick={()=>{
              const text=logoText.trim();if(!text)return;onPreviewSite(null);
              onCommitSite({...site,logo:null,branding:{...site.branding,wordmarkOnly:true},textOverrides:{...site.textOverrides,brand:text,'footer-brand':text}},'Use owner-confirmed wordmark')
            }}>Use this name as wordmark</button>
              <details className="os-dna-advanced-logo"><summary>Wordmark typography & colors</summary><div className="space-y-2 pt-2">              <div className="grid grid-cols-3 gap-1">
                {LOGO_FONTS.map(opt => {
                  const active = logoFont === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setLogoFont(opt.id)
                        syncCustomLogoField({ font: opt.id })
                      }}
                      style={{ fontFamily: opt.family }}
                      className={`h-7 truncate rounded-lg px-2 text-[10.5px] font-semibold transition-colors ${
                        active
                          ? 'bg-white/[0.12] text-white'
                          : 'bg-white/[0.04] text-muted/80 hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {([{key:'displayWeight',label:'Heading weight',value:tokens.displayWeight},{key:'bodyWeight',label:'Body weight',value:tokens.bodyWeight}] as const).map(control=><label key={control.key} className="os-dna-setting"><span>{control.label}</span><select value={control.value} onChange={event=>commitBranding({[control.key]:Number(event.target.value)},control.label+': '+event.target.value)} className="os-dna-field">{BRAND_WEIGHTS.map(weight=><option key={weight} value={weight}>{weight}</option>)}</select></label>)}
              </div>
              <p className="text-[10px] text-muted">Available font faces may vary.</p>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1.5">
                  {LOGO_COLORS.slice(0, 6).map(swatch => {
                    const active = logoAccent.toLowerCase() === swatch.toLowerCase()
                    return (
                      <button
                        key={swatch}
                        type="button"
                        aria-label={`Set logo mark color ${swatch}`}
                        aria-pressed={active}
                        onClick={() => {
                          setLogoAccent(swatch)
                          syncCustomLogoField({ accent: swatch })
                        }}
                        className="os-focus-swatch size-4.5 rounded-full transition-transform hover:scale-110"
                        style={{ backgroundColor: swatch }}
                      />
                    )
                  })}
                </div>
                <div className="inline-flex items-center gap-1">
                  {(['#ffffff', '#e6f66a', '#09090b'] as const).map(col => (
                    <button
                      key={col}
                      type="button"
                      aria-label={`Set logo text color ${col}`}
                      aria-pressed={logoTextColor.toLowerCase()===col}
                      onClick={() => {
                        setLogoTextColor(col)
                        syncCustomLogoField({ textColor: col })
                      }}
                      className="os-focus-swatch size-4 rounded-sm transition-transform hover:scale-105"
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>
              </div></details>
            </div>
  </>
}
