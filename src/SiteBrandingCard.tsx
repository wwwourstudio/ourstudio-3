import { useEffect, useId, useRef, useState } from 'react'
import {deriveBrandKit} from './brandKit'
import {createPortal} from 'react-dom'
import {BrandKitParameterEditor} from './components/BrandKitParameterEditor'
import type {BrandParameterDraft} from './brandKitParameters'
import './SiteDna.css'
import { Download, RefreshCw, RotateCcw, Shapes, Upload, X } from 'lucide-react'
import { createLocalLogoConcepts, LOCAL_LOGO_MOTIFS, type LocalLogoMotif } from './localLogoStudio'
import {
  applyPaletteToSite,
  BRAND_FONTS,
  BRAND_WEIGHTS,
  BRAND_PALETTES,
  contrastGrade,
  contrastRatio,
  getButtonRadiusCss,
  getCardRadiusCss,
  pickReadableText,
  type BrandFontId,
  type ButtonShape,
  type ButtonStyle,
  type RadiusScale,
} from './branding'
import type { Site } from './builderData'
import { GoogleFontPicker } from './GoogleFontPicker'
import {
  downloadLogoPng,
  downloadLogoSvg,
  getLogoFont,
  LOGO_COLORS,
  LOGO_FONTS,
  renderLogoMarkSvg,
  type CustomLogoSpec,
  type LogoFontId,
  type LogoPairRequest,
  type LogoSvgConcept,
  type LogoSvgStyle,
  type SiteLogo,
} from './logoStudio'

export type BrandingTabId = 'parameters' | 'logo' | 'colors' | 'fonts' | 'buttons' | 'layout'

type SiteBrandingCardProps = {
  site: Site
  initialTab?: BrandingTabId
  onPreviewSite: (next: Site | null) => void
  onCommitSite: (next: Site, label: string, detail?: string) => void
  onGenerateLogoPair: (request: LogoPairRequest) => void
  onUploadLogo: (file: File) => void
  onResetLogo: () => void
  onExportStatus?: (msg: string) => void
  onClose: () => void
  scopeKey?: string
  onApplyParameters?: (base: Site, draft: BrandParameterDraft) => Promise<boolean>
}

const TABS: Array<{ id: BrandingTabId; label: string }> = [
  { id: 'parameters', label: 'DNA' },
  { id: 'logo', label: 'Logo' },
  { id: 'colors', label: 'Colors' },
  { id: 'fonts', label: 'Fonts' },
  { id: 'buttons', label: 'Buttons' },
  { id: 'layout', label: 'Style' },
]

const SVG_STYLES: Array<{ id: LogoSvgStyle; label: string }> = [
  { id: 'geometric', label: 'Geometric' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'emblem', label: 'Emblem' },
  { id: 'line', label: 'Line' },
]

export function SiteBrandingCard({
  site,
  initialTab = 'logo',
  onPreviewSite: previewRenderer,
  onCommitSite,
  onGenerateLogoPair,
  onUploadLogo,
  onResetLogo,
  onExportStatus,
  onClose,
  scopeKey,
  onApplyParameters,
}: SiteBrandingCardProps) {
  const [tab, setTab] = useState<BrandingTabId>(initialTab)
  const dialogRef=useRef<HTMLDialogElement>(null)
  const tabId=useId()
  const closeRef=useRef<HTMLButtonElement>(null)
  const [hoverSite,setHoverSite]=useState<Site|null>(null)
  const onPreviewSite=(next:Site|null)=>{setHoverSite(next);previewRenderer(next)}
  useEffect(()=>{
    const dialog=dialogRef.current
    const trigger=document.activeElement instanceof HTMLElement?document.activeElement:null
    if(dialog&&!dialog.open)dialog.showModal()
    closeRef.current?.focus({preventScroll:true})
    return()=>{if(dialog?.open)dialog.close();if(trigger?.isConnected)trigger.focus({preventScroll:true})}
  },[])
  const closeReview=()=>{onPreviewSite(null);onClose()}
  const shown=hoverSite??site
  const dna=deriveBrandKit(shown)
  const tokens=dna.tokens
  const actualTitle=shown.title?.trim()||''
  const actualBrand=shown.textOverrides.brand?.trim()||(shown.logo?.kind==='custom'?shown.logo.text.trim():'')||actualTitle
  const fileRef = useRef<HTMLInputElement>(null)
  const currentLogo: SiteLogo | null = site.logo ?? null

  const [logoText, setLogoText] = useState(
    currentLogo?.kind === 'custom' ? currentLogo.text : site.textOverrides.brand || site.title || '',
  )
  const [logoFont, setLogoFont] = useState<LogoFontId>(
    currentLogo?.kind === 'custom' ? currentLogo.font : 'manrope',
  )
  const [logoAccent, setLogoAccent] = useState(
    currentLogo?.kind === 'custom' ? currentLogo.accent : site.accent || '#e6f66a',
  )
  const [logoTextColor, setLogoTextColor] = useState(
    currentLogo?.kind === 'custom' ? currentLogo.textColor : '#ffffff',
  )

  const [svgMotif, setSvgMotif] = useState<LocalLogoMotif>('ring')
  const [svgVariation, setSvgVariation] = useState(0)
  const [svgStyle, setSvgStyle] = useState<LogoSvgStyle>('geometric')
  const [svgError, setSvgError] = useState<string | null>(null)
  const [svgConcepts, setSvgConcepts] = useState<LogoSvgConcept[]>([])

  const headerBg = site.styles.header?.backgroundColor || '#111512'
  const bodyBg = site.styles.body?.backgroundColor || '#f3f3eb'
  const bodyText = site.styles.body?.color || '#1d221c'
  const accent = site.accent || '#e6f66a'
  const activeDisplayFont: BrandFontId = site.branding?.displayFont ?? 'manrope'
  const activeBtnShape: ButtonShape = site.branding?.buttonShape ?? 'rounded'
  const activeBtnStyle: ButtonStyle = site.branding?.buttonStyle ?? 'solid'
  const activeRadius: RadiusScale = site.branding?.radiusScale ?? 'soft'
  const ctaText = pickReadableText(accent)
  const bodyContrast = contrastRatio(bodyBg, bodyText)
  const bodyGrade = contrastGrade(bodyContrast)
  const activeLogoFontObj = getLogoFont(logoFont)

  const commitBranding = (
    patch: NonNullable<Site['branding']>,
    label: string,
    detail?: string,
  ) => {
    onPreviewSite(null)
    onCommitSite(
      {
        ...site,
        branding: {
          ...(site.branding ?? {}),
          ...patch,
        },
      },
      label,
      detail,
    )
  }

  const buildSpecFromConcept = (concept: LogoSvgConcept): CustomLogoSpec => ({
    kind: 'custom',
    text: logoText.trim() || site.textOverrides.brand || site.title || '',
    font: logoFont,
    accent: logoAccent,
    textColor: logoTextColor,
    mark: 'alpine',
    layout: concept.layout,
    name: concept.name,
    subtitle: concept.subtitle,
    aiShapes: concept.shapes,
    shapeSource: 'local-geometry',
  })

  const syncCustomLogoField = (patch: Partial<CustomLogoSpec>) => {
    if (currentLogo?.kind !== 'custom') return
    const nextLogo: CustomLogoSpec = { ...currentLogo, ...patch }
    onCommitSite({ ...site, logo: nextLogo }, 'Updated Brand Kit logo')
  }

  const handleGenerateSvgConcepts = (variation = 0) => {
    onPreviewSite(null)
    setSvgError(null)
    try {
      if (!logoText.trim() || logoText.trim().length > 24) throw Error('Set your wordmark text first (1–24 characters).')
      if (![logoAccent, logoTextColor].every(color => /^#[0-9a-f]{6}$/i.test(color))) throw Error('Select valid wordmark and mark colors.')
      setSvgVariation(variation)
      setSvgConcepts(createLocalLogoConcepts(svgMotif, svgStyle, variation))
    } catch (error) {
      setSvgConcepts([])
      setSvgError(error instanceof Error ? error.message : 'Could not create local vector marks.')
    }
  }

  const previewLogoSpec: CustomLogoSpec | null =
    currentLogo?.kind === 'custom'
      ? {
          ...currentLogo,
          text: logoText.trim() || currentLogo.text,
          font: logoFont,
          accent: logoAccent,
          textColor: logoTextColor,
        }
      : null

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-label="Site DNA"
      className="os-site-dna fixed inset-0 m-auto overflow-hidden rounded-2xl border border-white/15 bg-[#111112] p-0 text-white shadow-2xl backdrop:bg-black/70 open:flex open:flex-col"
      onCancel={event=>{event.preventDefault();closeReview()}}
      onClick={event=>{if(event.target===event.currentTarget){const r=event.currentTarget.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeReview()}}}
      onMouseLeave={() => onPreviewSite(null)}
      onKeyDown={event=>event.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="truncate font-semibold text-white/95">Site DNA</span>
          <span aria-hidden="true" className="text-muted/35">
            ·
          </span>
          <span className="truncate text-[10px] text-muted/70">All pages</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {site.branding && (
            <button
              type="button"
              onClick={() => {
                onPreviewSite(null)
                onCommitSite({ ...site, branding: site.branding?.wordmarkOnly?{wordmarkOnly:true}:undefined }, 'Reset Brand Kit', 'Restored default typography, buttons, and corners.')
              }}
              title="Reset Brand Kit styles"
              className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[10px] font-medium text-muted/75 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <RotateCcw className="size-3" />
              <span>Reset</span>
            </button>
          )}
          <button
            type="button"
            onClick={closeReview}
            ref={closeRef}
            title="Close Site DNA"
            aria-label="Close Site DNA"
            className="inline-flex size-10 items-center justify-center rounded-md text-muted/80 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="size-5" />
          </button>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Site DNA sections"
        className="os-dna-tabs grid items-center gap-1 border-b border-white/[0.06] px-3 py-2 sm:px-6"
        onKeyDown={event=>{const at=TABS.findIndex(t=>t.id===tab);const next=event.key==='ArrowRight'?(at+1)%TABS.length:event.key==='ArrowLeft'?(at+TABS.length-1)%TABS.length:event.key==='Home'?0:event.key==='End'?TABS.length-1:-1;if(next<0)return;event.preventDefault();onPreviewSite(null);setTab(TABS[next].id);dialogRef.current?.querySelector<HTMLButtonElement>('[data-brand-tab="'+TABS[next].id+'"]')?.focus()}}
      >
        {TABS.map(t => {
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              id={tabId+'-'+t.id}
              aria-controls={tabId+'-panel'}
              data-brand-tab={t.id}
              tabIndex={active?0:-1}
              onClick={() => {onPreviewSite(null);setTab(t.id)}}
              className={`min-h-9 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium transition-colors duration-150 ${
                active
                  ? 'bg-white/[0.12] text-white'
                  : 'text-muted/70 hover:bg-white/[0.05] hover:text-white/90'
              }`}
            >
              {t.label}
            </button>
          )
        })}
      </div>

      <div className="os-dna-body min-h-0 overflow-y-auto overscroll-contain text-xs">
        <section aria-label="Brand DNA preview" className="os-dna-preview min-w-0 rounded-xl bg-[#1a1a1d] p-3 text-white">
          <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">Preview</h3><span className="text-[10px] text-white/65">{hoverSite?'Preview · not saved':'Saved style'}</span></div>
          <div className="min-w-0 overflow-hidden rounded-lg border border-black/10" style={{borderRadius:tokens.cardRadius,backgroundColor:tokens.colors.bodyBg,color:tokens.colors.bodyText,fontFamily:tokens.bodyFamily}}>
            <div className="flex min-w-0 items-center gap-2 px-2 py-1.5" style={{backgroundColor:tokens.colors.headerBg,color:tokens.colors.headerText}}>
              {shown.logo?.kind==='upload'?<img src={shown.logo.src} alt="Saved brand mark" referrerPolicy="no-referrer" className="max-h-7 max-w-24 object-contain"/>:shown.logo?.kind==='custom'?<span className="shrink-0" aria-hidden="true" dangerouslySetInnerHTML={{__html:renderLogoMarkSvg(shown.logo,22,tokens.colors.headerBg)}}/>:null}
              <span className="min-w-0 truncate text-xs font-semibold">{actualBrand||'Site name needed'}</span>{actualTitle&&actualTitle!==actualBrand&&<span className="min-w-0 truncate text-[10px]">{actualTitle}</span>}
            </div>
            <div className="flex min-w-0 items-center justify-between gap-2 p-2" style={{backgroundColor:tokens.colors.heroBg,color:tokens.colors.heroText}}>
              <span className="min-w-0 truncate font-semibold" style={{fontFamily:tokens.displayFamily,fontWeight:tokens.displayWeight,fontSize:Math.round(18*tokens.scale),fontStyle:shown.branding?.displayItalic?'italic':'normal'}}>Aa · Typography</span>
              <span className="shrink-0 px-2 py-1 text-[10px] font-bold" style={{background:tokens.cta.background,color:tokens.cta.color,border:tokens.cta.border,borderRadius:tokens.btnRadius}}>Button</span>
            </div>
          </div>
          <div className="mt-2 flex min-w-0 items-center gap-1" aria-label="Actual brand swatches">{Object.entries(tokens.colors).map(([key,color])=><span key={key} title={key+': '+color} className="h-4 min-w-0 flex-1 rounded-sm border border-black/10" style={{backgroundColor:color}}/>)}</div>
          <p className="mt-3 text-[11px] text-white/60">Shared across every page.</p>
        </section>
        <div id={tabId+'-panel'} role="tabpanel" aria-labelledby={tabId+'-'+tab} className="min-w-0 space-y-3">
        {tab === 'parameters' && (
          onApplyParameters
            ? <BrandKitParameterEditor key={scopeKey} site={site} onApply={onApplyParameters}/>
            : <p role="status" className="rounded-lg bg-white/[0.06] p-3 text-white/75">Site DNA saving is available once your private draft has synced. Your current styles are preserved.</p>
        )}
        {tab === 'logo' && (
          <>
            <button type="button" disabled={!logoText.trim()} className="rounded-lg border border-line px-3 py-2 text-white disabled:opacity-40" onClick={()=>{
              const text=logoText.trim();if(!text)return;onPreviewSite(null);
              onCommitSite({...site,logo:null,branding:{...site.branding,wordmarkOnly:true},textOverrides:{...site.textOverrides,brand:text,'footer-brand':text}},'Use owner-confirmed wordmark')
            }}>Use this name as wordmark</button>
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
                  placeholder="NORTHLINE"
                  aria-label="Logo brand text"
                  className="h-8 w-full rounded-lg bg-white/[0.04] px-2.5 text-[11.5px] font-medium tracking-wide text-white outline-none ring-1 ring-white/[0.07] transition-colors placeholder:text-muted/40 focus-visible:bg-white/[0.07] "
                />
              </label>

              <div className="grid grid-cols-3 gap-1">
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
                {([{key:'displayWeight',label:'Heading weight',value:tokens.displayWeight},{key:'bodyWeight',label:'Body weight',value:tokens.bodyWeight}] as const).map(control=><label key={control.key} className="min-w-0 space-y-1 text-xs text-white/70"><span>{control.label}</span><select value={control.value} onChange={event=>commitBranding({[control.key]:Number(event.target.value)},control.label+': '+event.target.value)} className="block min-h-9 w-full rounded-lg border border-white/10 bg-[#161619] px-2 text-white">{BRAND_WEIGHTS.map(weight=><option key={weight} value={weight}>{weight}</option>)}</select></label>)}
              </div>
              <p className="text-[10px] text-white/55">CSS weights; the actual font may use an available fallback face.</p>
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
            </div>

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
              <p className="text-[10px] text-muted/70">Choose geometry and style to create editable SVG options on this device. AI illustration is not connected.</p>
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

            <button
              type="button"
              onClick={() =>
                onGenerateLogoPair({
                  text: logoText.trim() || 'NORTHLINE',
                  font: logoFont,
                  accent: logoAccent,
                  textColor: logoTextColor,
                })
              }
              className="flex h-7 w-full items-center justify-center rounded-lg bg-white/[0.04] text-[10.5px] font-medium text-muted/85 ring-1 ring-white/[0.07] transition-colors hover:bg-white/[0.09] hover:text-white"
            >
              Compare 2 preset logos in chat
            </button>
          </>
        )}

        {tab === 'colors' && (
          <>
            <div className="space-y-1.5">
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
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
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
                        <span className="block truncate text-[10px] text-muted/65">
                          {palette.summary}
                        </span>
                      </span>
                    </div>
                    <span className="shrink-0 text-[10px] font-medium text-muted/70">
                      {active ? 'Active' : 'Apply'}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
              <div className="flex items-center gap-3">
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
        </div>
      </div>
    </dialog>,
    document.body
  )
}
