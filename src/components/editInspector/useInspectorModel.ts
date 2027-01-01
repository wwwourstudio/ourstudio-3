import {Fragment,useEffect,useRef,useState} from 'react'
import {automaticPreviewHero} from '../../previewHeroRoles'
import type {ElementAnimation,SectionId} from '../../builderData'
import type {EditInspectorProps,Tab,SavedElementStyle} from './types'

function toHexColor(value: string, fallback: string): string {
  if (/^#[\da-f]{6}$/i.test(value)) return value
  const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (!match) return fallback
  const hex = (n: string) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0')
  return `#${hex(match[1])}${hex(match[2])}${hex(match[3])}`
}

function parseNum(value: string | undefined, fallback: number): number {
  if (!value) return fallback
  const match = value.match(/-?\d+(?:\.\d+)?/)
  return match ? Number(match[0]) : fallback
}

 /** Keep all draft state, timers and selected-element reset semantics in the shared inspector lifecycle. */
export function useInspectorModel({selected,site,requestedTab,requestedTabToken,sourceEdit,onPreviewAnimation,onCommitStyle,onReplayAnimation}:EditInspectorProps){
  const isMedia = selected.kind === 'media'
  const isContainer = selected.kind === 'container'
  const isButton = selected.id.includes('cta') || selected.tag === 'button'
  const isLink =
    isButton ||
    selected.tag === 'a' ||
    selected.id === 'brand' ||
    selected.id.startsWith('nav-page-') ||
    selected.id === 'journeys-all' ||
    selected.id === 'footer-top'
  const isPlainText = selected.kind === 'text' && !isButton
  const isSection = selected.id.startsWith('section-') || selected.tag === 'section'
  const showContentTab = Boolean(sourceEdit) || isPlainText || isButton || isLink || isMedia || selected.id === 'section-hero'

  const sitePages = site.pages ?? []
  const defaultLinkFor = (id: string): string => {
    if (id.startsWith('nav-page-')) return `page:${id.slice('nav-page-'.length)}`
    if (id === 'brand') return `page:${sitePages[0]?.id ?? 'home'}`
    if (id === 'header-cta' || id.endsWith('-cta') && id.startsWith('plan-')) return '#contact'
    if (id === 'hero-cta') return '#journeys'
    if (id === 'journeys-all') return '#trip-list'
    if (id === 'footer-top') return '#top'
    return '#top'
  }
  const activeLinkOverride = site.linkOverrides?.[selected.id]
  const effectiveLink = (activeLinkOverride ?? defaultLinkFor(selected.id)).trim()
  const parseLinkMode = (val: string): 'page' | 'section' | 'url' => {
    if (val.startsWith('page:') || val.startsWith('#page-')) return 'page'
    if (val.startsWith('#')) return 'section'
    return 'url'
  }
  const parsePageTarget = (val: string): string => {
    if (val.startsWith('page:')) return val.slice(5)
    if (val.startsWith('#page-')) {
      const slug = val.slice(6)
      return sitePages.find(p => p.slug === slug)?.id ?? sitePages[0]?.id ?? 'home'
    }
    return sitePages[0]?.id ?? 'home'
  }

  const [tab, setTab] = useState<Tab>(requestedTab ?? (showContentTab ? 'content' : 'layout'))
  const [draftText, setDraftText] = useState(sourceEdit?.text??selected.text)
  const [draftSourceClass,setDraftSourceClass]=useState(sourceEdit?.classValue??'')
  const [linkMode, setLinkMode] = useState<'page' | 'section' | 'url'>(() => parseLinkMode(effectiveLink))
  const [draftUrl, setDraftUrl] = useState(() => (parseLinkMode(effectiveLink) === 'url' ? effectiveLink : ''))
  const styleState = site.styles[selected.id] ?? {}
  const generatedHeroAuto=selected.id==='section-hero'&&automaticPreviewHero(site)
  const animState: ElementAnimation = styleState.animation ?? {}
  const mediaTargetId = selected.id === 'section-hero' ? 'hero-img' : selected.id
  const colorTimerRef = useRef<number | null>(null)
  const bgTimerRef = useRef<number | null>(null)
  const textTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (colorTimerRef.current) window.clearTimeout(colorTimerRef.current)
      if (bgTimerRef.current) window.clearTimeout(bgTimerRef.current)
      if (textTimerRef.current) window.clearTimeout(textTimerRef.current)
    }
  }, [])

  const [draftColor, setDraftColor] = useState(toHexColor(styleState.color || selected.color, '#ffffff'))
  const [draftBg, setDraftBg] = useState(toHexColor(styleState.backgroundColor || selected.backgroundColor, '#151a16'))
  const [draftRadius, setDraftRadius] = useState(Math.round(parseNum(styleState.borderRadius, isContainer ? 8 : 6)))
  const [draftSize, setDraftSize] = useState(Math.round(parseNum(styleState.fontSize, selected.tag === 'h1' ? 56 : selected.tag === 'h2' ? 32 : 14)))
  const [draftTracking, setDraftTracking] = useState(parseNum(styleState.letterSpacing, 0))
  const [draftLineHeight, setDraftLineHeight] = useState(parseNum(styleState.lineHeight, selected.tag === 'h1' ? 1.0 : 1.5))
  const [draftOpacity, setDraftOpacity] = useState(Math.round(parseNum(styleState.opacity, 1) * 100))
  const [draftShaderIntensity, setDraftShaderIntensity] = useState(Math.round((animState.shaderIntensity ?? 0.65) * 100))

  useEffect(() => {
    const cs = site.styles[selected.id] ?? {}
    const ca = cs.animation ?? {}
    const linkVal = (site.linkOverrides?.[selected.id] ?? defaultLinkFor(selected.id)).trim()
    const nextMode = parseLinkMode(linkVal)
    setDraftText(sourceEdit?.text??selected.text)
    setDraftSourceClass(sourceEdit?.classValue??'')
    setLinkMode(nextMode)
    setDraftUrl(nextMode === 'url' ? linkVal : '')
    setDraftColor(toHexColor(cs.color || selected.color, '#ffffff'))
    setDraftBg(toHexColor(cs.backgroundColor || selected.backgroundColor, '#151a16'))
    setDraftRadius(Math.round(parseNum(cs.borderRadius, selected.kind === 'container' ? 8 : 6)))
    setDraftSize(Math.round(parseNum(cs.fontSize, selected.tag === 'h1' ? 56 : selected.tag === 'h2' ? 32 : 14)))
    setDraftTracking(parseNum(cs.letterSpacing, 0))
    setDraftLineHeight(parseNum(cs.lineHeight, selected.tag === 'h1' ? 1.0 : 1.5))
    setDraftOpacity(Math.round(parseNum(cs.opacity, 1) * 100))
    setDraftShaderIntensity(Math.round((ca.shaderIntensity ?? 0.65) * 100))
    const nextHasContent =
      selected.kind === 'text' ||
      selected.kind === 'media' ||
      selected.tag === 'a' ||
      selected.tag === 'button' ||
      selected.id === 'brand' ||
      selected.id === 'section-hero'
    setTab(requestedTab ?? (nextHasContent ? 'content' : 'layout'))
  }, [selected.id, selected.kind])

  useEffect(() => {
    if (!requestedTab) return
    if (requestedTab === 'content' && !showContentTab) return
    setTab(requestedTab)
  }, [requestedTab, requestedTabToken, showContentTab])

  const selectedGridCols = selected.id === 'journeys-grid' ? styleState.gridColumns || '3' : null
  const hasAbout = site.sections.includes('about' as SectionId) && site.about
  const TabControls=sourceEdit?'fieldset':Fragment
  const availableTabs: Tab[] = ['motion', 'style', 'layout', ...(showContentTab ? (['content'] as Tab[]) : [])]

  function updateAnim(patch: Partial<ElementAnimation>, replay = false) {
    const nextAnim: ElementAnimation = { ...animState, ...patch }
    onPreviewAnimation(selected.id, nextAnim)
    onCommitStyle(selected.id, { animation: nextAnim }, selected.label)
    if (replay) {
      window.setTimeout(() => onReplayAnimation(selected.id), 40)
    }
  }

  const hasMotion =
    (animState.scroll && animState.scroll !== 'none') ||
    (animState.hover && animState.hover !== 'none') ||
    (animState.shader && animState.shader !== 'none')

  const typeBadge = isMedia ? 'media' : isButton ? 'button' : selected.id === 'body' ? 'page' : isContainer ? 'section' : 'text'

  return {isMedia,isContainer,isButton,isLink,isPlainText,isSection,showContentTab,sitePages,defaultLinkFor,activeLinkOverride,effectiveLink,parseLinkMode,parsePageTarget,tab,setTab,draftText,setDraftText,draftSourceClass,setDraftSourceClass,linkMode,setLinkMode,draftUrl,setDraftUrl,styleState,generatedHeroAuto,animState,mediaTargetId,colorTimerRef,bgTimerRef,textTimerRef,draftColor,setDraftColor,draftBg,setDraftBg,draftRadius,setDraftRadius,draftSize,setDraftSize,draftTracking,setDraftTracking,draftLineHeight,setDraftLineHeight,draftOpacity,setDraftOpacity,draftShaderIntensity,setDraftShaderIntensity,selectedGridCols,hasAbout,TabControls,availableTabs,updateAnim,hasMotion,typeBadge}
}

export type InspectorPanelContext=EditInspectorProps & ReturnType<typeof useInspectorModel> & {savedStyles:SavedElementStyle[]}
