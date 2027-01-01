import {useEffect,useId,useRef,useState} from 'react'
import {deriveBrandKit} from '../../brandKit'
import {GENERAL_CAPABILITIES} from '../../generalDojoGraph'
import {createLocalLogoConcepts,type LocalLogoMotif} from '../../localLogoStudio'
import {contrastGrade,contrastRatio,pickReadableText,type BrandFontId,type ButtonShape,type ButtonStyle,type RadiusScale} from '../../branding'
import type {Site} from '../../builderData'
import {getLogoFont,type CustomLogoSpec,type LogoFontId,type LogoSvgConcept,type LogoSvgStyle,type SiteLogo} from '../../logoStudio'
import type {BrandingTabId,SiteBrandingCardProps} from './types'

/** Shared modal lifecycle, unsaved previews and owner-supplied commit callbacks. */
export function useSiteBrandingModel({site,initialTab='logo',onPreviewSite:previewRenderer,onCommitSite,onClose,onUploadLogo:uploadLogo,scopeKey}:SiteBrandingCardProps){
  const [tab, setTabValue] = useState<BrandingTabId>(initialTab)
  const logoUpload=useRef<AbortController|null>(null)
  const cancelLogoUpload=()=>{logoUpload.current?.abort();logoUpload.current=null}
  const setTab=(next:BrandingTabId)=>{if(next!=='logo')cancelLogoUpload();setTabValue(next)}
  const onUploadLogo=(file:File)=>{cancelLogoUpload();const controller=new AbortController();logoUpload.current=controller;uploadLogo(file,controller.signal)}
  useEffect(()=>cancelLogoUpload,[scopeKey])
  const dialogRef=useRef<HTMLDialogElement>(null)
  const tabId=useId()
  const closeRef=useRef<HTMLButtonElement>(null)
  const [hoverSite,setHoverSite]=useState<Site|null>(null)
  const [parameterPreview,setParameterPreview]=useState<Site|null>(null)
  const onPreviewSite=(next:Site|null)=>{setHoverSite(next);previewRenderer(next)}
  useEffect(()=>{
    const dialog=dialogRef.current
    const trigger=document.activeElement instanceof HTMLElement?document.activeElement:null
    if(dialog&&!dialog.open)dialog.showModal()
    closeRef.current?.focus({preventScroll:true})
    return()=>{cancelLogoUpload();if(dialog?.open)dialog.close();if(trigger?.isConnected)trigger.focus({preventScroll:true})}
  },[])
  const closeReview=()=>{cancelLogoUpload();onPreviewSite(null);onClose()}
  const shown=hoverSite??(tab==='parameters'?parameterPreview:null)??site
  const dna=deriveBrandKit(shown)
  const tokens=dna.tokens
  const actualTitle=shown.textOverrides['hero-title']?.trim()||shown.title?.trim()||''
  const actualBrand=(shown.logo?.kind==='custom'||shown.logo?.kind==='upload'?shown.logo.text?.trim():'')||shown.textOverrides.brand?.trim()||''
  const actualSubtitle=shown.textOverrides['hero-subtitle']?.trim()||shown.subtitle?.trim()||''
  const actualButton=shown.textOverrides['hero-cta']?.trim()||'Button preview'
  const pages=site.pages?.length?site.pages:[{id:'home',name:'Home',slug:'home',sections:site.sections}]
  const modules=site.modules??[]
  const featureLabel=(id:string)=>GENERAL_CAPABILITIES.find(c=>c.id===id)?.label||id
  const moduleIds=new Set<string>(modules.map(m=>m.type==='app-workspace'?'workspace':m.type))
  const declaredInstalled=(site.dojoIntent?.installed??[]).filter(id=>!moduleIds.has(id))
  const installedIds=new Set([...moduleIds,...declaredInstalled])
  const planned=(site.dojoIntent?.requested??[]).filter(id=>!installedIds.has(id))
  const fontLabel=(value:string)=>value.split(',')[0].replace(/^['"]|['"]$/g,'').trim()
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

  return {tab,setTab,dialogRef,tabId,closeRef,hoverSite,parameterPreview,setParameterPreview,onPreviewSite,onUploadLogo,closeReview,shown,dna,tokens,actualTitle,actualBrand,actualSubtitle,actualButton,pages,modules,featureLabel,declaredInstalled,planned,fontLabel,fileRef,currentLogo,logoText,setLogoText,logoFont,setLogoFont,logoAccent,setLogoAccent,logoTextColor,setLogoTextColor,svgMotif,setSvgMotif,svgVariation,svgStyle,setSvgStyle,svgError,setSvgError,svgConcepts,setSvgConcepts,headerBg,bodyBg,bodyText,accent,activeDisplayFont,activeBtnShape,activeBtnStyle,activeRadius,ctaText,bodyContrast,bodyGrade,activeLogoFontObj,commitBranding,buildSpecFromConcept,syncCustomLogoField,handleGenerateSvgConcepts,previewLogoSpec}
}

export type BrandingContext=Omit<SiteBrandingCardProps,'onUploadLogo'> & ReturnType<typeof useSiteBrandingModel>
