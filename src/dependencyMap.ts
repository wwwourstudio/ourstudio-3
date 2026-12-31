import {componentInstances,validComponentPlacement} from './dojoComponentGraph'
import {generalPlanForSiteWithResponsiveEvidence} from './generalDojoSiteEvidence'
import {validNeoTechnique} from './neoTechnique'
import {pageTextOverride} from './pageTextOverrides'
import {automaticPreviewHero,inheritedPreviewHeroText,previewHeroContrastFailures} from './previewHeroRoles'
import {appendRequestedPreviewPages,hasRequestedPage,requestedPageRole} from './requestedPreviewPages'
import {generalPlanForSite} from './generalDojoIntent'
import {normalizeFooterSocialLinks,socialLeafId,socialPlatform,validSocialUrl} from './footerSocial'
import {deriveBrandKit} from './brandKit'
import {GENIE_SCROLL_RECIPE} from './genieScrollEffect'
import {SCROLL_VIDEO_RECIPE} from './scrollVideoEffect'
import { RESPONSIVE_LEAF_ID, responsiveKey, validResponsiveEvidence, type ResponsiveEvidence } from './responsiveVerification'
import {
  assets,
  defaultFaq,
  defaultPricing,
  defaultTestimonials,
  getReadableTextColor,
  normalizeSite,
  sectionLabels,
  type ElementStyle,
  type SectionId,
  type Site,
  type SitePage,
} from './builderData'
import { countModuleDependencies, normalizeModule, type SiteModule } from './modules'
import { DOJO_RUNTIME_NODE_ID, DOJO_UNAVAILABLE } from './dojoCapabilities'

export type DepStatus = 'ok' | 'warning' | 'error'

export type DepIssue = {
  id: string
  severity: 'error' | 'warning'
  code: string
  message: string
  fixLabel: string
}

export type DepNodeKind =
  | 'site'
  | 'group'
  | 'page'
  | 'section'
  | 'card'
  | 'leaf'
  | 'theme'
  | 'asset'

export type AccountViewId = 'signin' | 'signup' | 'reset' | 'verify' | 'profile' | 'security' | 'my-sites'

export type AccountDepContext = {
  signedIn: boolean
  email?: string | null
  displayName?: string | null
  emailVerified?: boolean
  providerLabel?: string
  isPasswordUser?: boolean
  cloudStatus?: 'idle' | 'syncing' | 'synced' | 'error'
  cloudFailureReason?: string
  cloudRetryable?: boolean
}

export type DepNode = {
  id: string
  label: string
  sublabel: string
  kind: DepNodeKind
  elementId?: string
  pageId?: string
  accountRoute?: AccountViewId
  requirementIds?: string[]
  matrixContract?: {purpose:string;inputs:string[];outputs:string[];checks:string[]}
  status: DepStatus
  ownStatus: DepStatus
  issues: DepIssue[]
  issueCount: number
  errorCount: number
  warningCount: number
  children: DepNode[]
}

export type DependencyCompileResult = {
  root: DepNode
  nodeMap: Record<string, DepNode>
  parentMap: Record<string, string | null>
  totalNodes: number
  errorCount: number
  warningCount: number
  okCount: number
  compiled: boolean
}

function parseHexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().toLowerCase()
  const match = clean.match(/^#([\da-f]{3}|[\da-f]{6})$/)
  if (!match) return null
  const raw = match[1]
  const full = raw.length === 3 ? raw.split('').map(c => c + c).join('') : raw
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

function isValidHex(color: string | undefined): boolean {
  if (!color) return true
  return /^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(color.trim()) || /^rgba?\(/.test(color.trim())
}

function relativeLuminance(rgb: [number, number, number]): number {
  const lin = (v: number) => {
    const s = Math.max(0, Math.min(255, v)) / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2])
}

export function contrastRatio(fgHex: string, bgHex: string): number | null {
  const fg = parseHexToRgb(fgHex)
  const bg = parseHexToRgb(bgHex)
  if (!fg || !bg) return null
  const l1 = relativeLuminance(fg)
  const l2 = relativeLuminance(bg)
  const bright = Math.max(l1, l2)
  const dark = Math.min(l1, l2)
  return (bright + 0.05) / (dark + 0.05)
}

function checkStyleIssues(elementId: string, style?: ElementStyle, defaultBg?: string): DepIssue[] {
  const issues: DepIssue[] = []
  if (!style) return issues

  if (style.color && !isValidHex(style.color)) {
    issues.push({
      id: `${elementId}-bad-color`,
      severity: 'error',
      code: 'INVALID_COLOR',
      message: `Invalid text color "${style.color}".`,
      fixLabel: 'Reset invalid color',
    })
  }
  if (style.backgroundColor && !isValidHex(style.backgroundColor)) {
    issues.push({
      id: `${elementId}-bad-bg`,
      severity: 'error',
      code: 'INVALID_BG',
      message: `Invalid background "${style.backgroundColor}".`,
      fixLabel: 'Reset invalid background',
    })
  }

  const effectiveBg = style.backgroundColor || defaultBg
  if (style.color && effectiveBg && isValidHex(style.color) && isValidHex(effectiveBg)) {
    const ratio = contrastRatio(style.color, effectiveBg)
    if (ratio !== null && ratio < 3.0) {
      issues.push({
        id: `${elementId}-contrast`,
        severity: 'error',
        code: 'CONTRAST_FAIL',
        message: `Unreadable contrast ${ratio.toFixed(1)}:1 (${style.color} on ${effectiveBg}).`,
        fixLabel: 'Auto-fix readable contrast',
      })
    } else if (ratio !== null && ratio < 4.5) {
      issues.push({
        id: `${elementId}-contrast-warn`,
        severity: 'warning',
        code: 'CONTRAST_LOW',
        message: `Low contrast ${ratio.toFixed(1)}:1 (${style.color} on ${effectiveBg}).`,
        fixLabel: 'Boost contrast to WCAG AA',
      })
    }
  }

  if (style.fontSize) {
    const pxMatch = style.fontSize.match(/^(\d+(?:\.\d+)?)px$/i)
    if (pxMatch) {
      const size = Number(pxMatch[1])
      if (size < 10 || size > 180) {
        issues.push({
          id: `${elementId}-fontsize`,
          severity: 'warning',
          code: 'FONT_SIZE_BOUNDS',
          message: `Font size ${size}px is outside recommended 10–180px range.`,
          fixLabel: 'Clamp font size',
        })
      }
    }
  }

  return issues
}

function checkTextLeaf(elementId: string, label: string, value: string, required = true): DepIssue[] {
  const issues: DepIssue[] = []
  if (required && !value.trim()) {
    issues.push({
      id: `${elementId}-empty`,
      severity: 'error',
      code: 'EMPTY_COPY',
      message: `${label} is empty and cannot render.`,
      fixLabel: 'Restore default copy',
    })
  }
  return issues
}

function checkMediaLeaf(site: Site, elementId: string, label: string): DepIssue[] {
  const issues: DepIssue[] = []
  const ov = site.mediaOverrides[elementId]
  if (ov) {
    const src = (ov.src || '').trim()
    if (!src) {
      issues.push({
        id: `${elementId}-empty-src`,
        severity: 'error',
        code: 'MISSING_MEDIA',
        message: `${label} has an empty media URL.`,
        fixLabel: 'Restore bundled asset',
      })
    } else if (
      !/^(https?:\/\/|data:image\/|data:video\/|blob:|\/)/i.test(src) &&
      !assets.includes(src)
    ) {
      issues.push({
        id: `${elementId}-invalid-src`,
        severity: 'error',
        code: 'INVALID_MEDIA_URL',
        message: `${label} source "${src.slice(0, 42)}" is invalid.`,
        fixLabel: 'Restore bundled asset',
      })
    }
  }
  return issues
}

function finalizeNode(
  partial: Omit<DepNode, 'status' | 'ownStatus' | 'issueCount' | 'errorCount' | 'warningCount'>,
): DepNode {
  const children = partial.children.map(child => finalizeNode(child))
  const ownErrors = partial.issues.filter(i => i.severity === 'error').length
  const ownWarnings = partial.issues.filter(i => i.severity === 'warning').length
  const ownStatus: DepStatus = ownErrors > 0 ? 'error' : ownWarnings > 0 ? 'warning' : 'ok'

  const childErrors = children.reduce((sum, c) => sum + c.errorCount, 0)
  const childWarnings = children.reduce((sum, c) => sum + c.warningCount, 0)
  const errorCount = ownErrors + childErrors
  const warningCount = ownWarnings + childWarnings
  const status: DepStatus = errorCount > 0 ? 'error' : warningCount > 0 ? 'warning' : 'ok'

  return {
    ...partial,
    children,
    ownStatus,
    status,
    errorCount,
    warningCount,
    issueCount: errorCount + warningCount,
  }
}

/** Isolated editor-service dependency, not part of a generated customer site or its compiler. */
export function buildDojoRuntimeDiagnostic(): DependencyCompileResult {
  const leaf = finalizeNode({
    id: DOJO_RUNTIME_NODE_ID, label: 'Dojo runtime', sublabel: 'Qualified private runtime required',
    kind: 'leaf', children: [], issues: [{ id: DOJO_RUNTIME_NODE_ID, severity: 'error',
      code: 'DOJO_RUNTIME_UNAVAILABLE', message: DOJO_UNAVAILABLE, fixLabel: 'Connect a qualified runtime' }],
  })
  const root = finalizeNode({ id: 'site-root', label: 'Editor services', sublabel: 'Axiom / Dojo',
    kind: 'site', issues: [], children: [leaf] })
  return { root, nodeMap: { [root.id]: root, [leaf.id]: root.children[0] },
    parentMap: { [root.id]: null, [leaf.id]: root.id }, totalNodes: 2, errorCount: 1, warningCount: 0, okCount: 0, compiled: false }
}

export function buildDependencyMap(
  rawSite: Site,
  accountContext?: AccountDepContext,
  responsiveEvidence?: ResponsiveEvidence | null,
): DependencyCompileResult {
  const site = normalizeSite(rawSite)
  const pages = site.pages ?? []
  const localPreview=site.sourceKind==='axiom.local-preview.v2'
  const populatedDraftGrid=localPreview&&Boolean(site.previewComposition)&&site.previewGraph?.some(n=>n.id==='preview-grid-layout')
  const ownerText=site.sourceKind==='axiom.local-text-site.v1'||localPreview||site.buildPhase==='awaiting-homepage-ab'||Boolean(site.buildPlan)
  const textFor = (id: string, fallback: string,pageId?:string) => pageTextOverride(site.textOverrides,pageId,id)??site.textOverrides[id] ?? (ownerText ? id==='hero-title'?site.title:id==='hero-subtitle'?site.subtitle:'' : fallback)

  const txt=(id:string,fallback:string)=>textFor(id,fallback)

  // Track duplicate slugs across pages
  const slugCounts = new Map<string, number>()
  for (const p of pages) {
    slugCounts.set(p.slug, (slugCounts.get(p.slug) ?? 0) + 1)
  }

  // Brand & Theme node
  const themeIssues: DepIssue[] = []
  if (!isValidHex(site.accent)) {
    themeIssues.push({
      id: 'theme-accent-invalid',
      severity: 'error',
      code: 'INVALID_ACCENT',
      message: `Accent "${site.accent}" is not a valid hex color.`,
      fixLabel: 'Reset accent to #e6f66a',
    })
  } else {
    const ctaText = getReadableTextColor(site.accent)
    const ratio = contrastRatio(ctaText, site.accent)
    if (ratio !== null && ratio < 4.5) {
      themeIssues.push({
        id: 'theme-accent-contrast',
        severity: 'warning',
        code: 'ACCENT_CONTRAST',
        message: `Accent contrast is ${ratio.toFixed(1)}:1 with auto text.`,
        fixLabel: 'Tune accent brightness',
      })
    }
  }

  const brandKit=deriveBrandKit(site)
  const brandGroupNode: DepNode = {
    id: 'group-theme',
    label: 'Brand & Theme',
    sublabel: `Accent ${site.accent}`,
    kind: 'group',
    status: 'ok',
    ownStatus: 'ok',
    issues: [],
    issueCount: 0,
    errorCount: 0,
    warningCount: 0,
    children: [
      {
        id: 'leaf-brand-kit',
        label: 'Brand Kit',
        sublabel: brandKit.state==='needs-input'?'Owner input required':'Declared shared tokens · browser checks separate',
        kind: 'theme',
        status: 'ok', ownStatus: 'ok', issueCount: 0, errorCount: 0, warningCount: 0, children: [],
        issues: brandKit.issues.map((issue,i)=>({id:'brand-kit-'+i,severity:issue.required?'error':'warning',code:'BRAND_KIT_INPUT',message:issue.message,fixLabel:'Review Brand Kit'})),
      },
      {
        id: 'leaf-accent',
        label: 'Accent Palette',
        sublabel: site.accent,
        kind: 'theme',
        elementId: 'body',
        status: 'ok',
        ownStatus: 'ok',
        issues: themeIssues,
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-body-style',
        label: 'Global Body',
        sublabel: 'Canvas & typography',
        kind: 'leaf',
        elementId: 'body',
        status: 'ok',
        ownStatus: 'ok',
        issues: checkStyleIssues('body', site.styles.body, '#f3f3eb'),
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-brand-logo',
        label: 'Brand Mark',
        sublabel: site.logo ? (site.logo.kind === 'upload' ? 'Uploaded logo' : 'Custom wordmark') : localPreview ? 'Owner wordmark pending review' : site.sourceKind === 'axiom.local-text-site.v1' ? 'Approved wordmark' : 'Default Northline',
        kind: 'leaf',
        elementId: 'brand',
        status: 'ok',
        ownStatus: 'ok',
        issues: [
          ...checkTextLeaf('brand', 'Brand name', txt('brand', 'NORTHLINE'), !site.logo),
          ...checkStyleIssues('brand', site.styles.brand, '#151a16'),
        ],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
    ],
  }

  // Header node
  const headerNode: DepNode = {
    id: 'group-header',
    label: 'Header & Nav',
    sublabel: `${pages.length} linked ${pages.length === 1 ? 'page' : 'pages'}`,
    kind: 'group',
    elementId: 'header',
    status: 'ok',
    ownStatus: 'ok',
    issues: checkStyleIssues('header', site.styles.header, '#151a16'),
    issueCount: 0,
    errorCount: 0,
    warningCount: 0,
    children: [
      ...pages.map(p => ({
        id: `leaf-nav-${p.id}`,
        label: `Nav · ${p.name}`,
        sublabel: `#page-${p.slug}`,
        kind: 'leaf' as const,
        elementId: `nav-page-${p.id}`,
        pageId: p.id,
        status: 'ok' as const,
        ownStatus: 'ok' as const,
        issues: [
          ...(p.slug.trim() ? [] : [{
            id: `nav-slug-${p.id}`,
            severity: 'error' as const,
            code: 'EMPTY_SLUG',
            message: `Page "${p.name}" has an empty slug.`,
            fixLabel: 'Generate valid slug',
          }]),
          ...((slugCounts.get(p.slug) ?? 0) > 1 ? [{
            id: `nav-dup-${p.id}`,
            severity: 'error' as const,
            code: 'DUPLICATE_SLUG',
            message: `Duplicate page slug "/${p.slug}".`,
            fixLabel: 'Deduplicate slug',
          }] : []),
          ...checkStyleIssues(`nav-page-${p.id}`, site.styles[`nav-page-${p.id}`], site.styles.header?.backgroundColor || '#151a16'),
        ],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      })),
      {
        id: 'leaf-header-cta',
        label: 'Header CTA',
        sublabel: txt('header-cta', 'Find a trip'),
        kind: 'leaf',
        elementId: 'header-cta',
        status: 'ok',
        ownStatus: 'ok',
        issues: [
          ...checkTextLeaf('header-cta', 'Header button', txt('header-cta', 'Find a trip')),
          ...checkStyleIssues('header-cta', site.styles['header-cta'], site.styles.header?.backgroundColor || '#151a16'),
        ],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
    ],
  }

  // Helper to build a section subtree for a page
  const buildSectionNode = (page: SitePage, sec: SectionId): DepNode => {
    const txt=(id:string,fallback:string)=>textFor(id,fallback,page.id)
    const scope = `${page.id}-${sec}`
    if (sec === 'hero') {
      const contrastFailures=previewHeroContrastFailures(site)
      const contrastIssue=(id:string):DepIssue[]=>contrastFailures.filter(x=>x.id===id).map(x=>({id:id+'-surface-contrast',severity:'error',code:'TEXT_CONTRAST_UNVERIFIED',message:x.message,fixLabel:'Review text contrast'}))
      const heroBg=site.styles['section-hero']?.backgroundColor??'#202e29'
      return {
        id: `sec-${scope}`,
        label: 'Hero Section',
        sublabel: `${site.heroOrder.length} ordered blocks`,
        kind: 'section',
        elementId: 'section-hero',
        pageId: page.id,
        status: 'ok',
        ownStatus: 'ok',
        issues: checkStyleIssues('section-hero', automaticPreviewHero(site)?{...site.styles['section-hero'],color:undefined}:site.styles['section-hero'], heroBg),
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: ([
          {
            id: `leaf-${scope}-img`,
            label: 'Hero Cover Media',
            sublabel: site.mediaOverrides['hero-img'] ? 'Custom media' : 'alpine-hero.webp',
            kind: 'asset',
            elementId: 'hero-img',
            pageId: page.id,
            status: 'ok',
            ownStatus: 'ok',
            issues: checkMediaLeaf(site, 'hero-img', 'Hero cover media'),
            issueCount: 0,
            errorCount: 0,
            warningCount: 0,
            children: [],
          },
          {
            id: `leaf-${scope}-kicker`,
            label: 'Hero Kicker',
            sublabel: txt('hero-kicker', 'The outdoors is calling'),
            kind: 'leaf',
            elementId: 'hero-kicker',
            pageId: page.id,
            status: 'ok',
            ownStatus: 'ok',
            issues: [
              ...checkTextLeaf('hero-kicker', 'Hero kicker', txt('hero-kicker', 'The outdoors is calling'), false),
              ...checkStyleIssues('hero-kicker', inheritedPreviewHeroText(site,'hero-kicker'), heroBg),
              ...contrastIssue('hero-kicker'),
            ],
            issueCount: 0,
            errorCount: 0,
            warningCount: 0,
            children: [],
          },
          {
            id: `leaf-${scope}-title`,
            label: 'Hero Headline',
            sublabel: txt('hero-title', site.title).replace(/\n/g, ' ').slice(0, 32),
            kind: 'leaf',
            elementId: 'hero-title',
            pageId: page.id,
            status: 'ok',
            ownStatus: 'ok',
            issues: [
              ...checkTextLeaf('hero-title', 'Hero headline', txt('hero-title', site.title)),
              ...checkStyleIssues('hero-title', site.styles['hero-title'], heroBg),
              ...contrastIssue('hero-title'),
            ],
            issueCount: 0,
            errorCount: 0,
            warningCount: 0,
            children: [],
          },
          {
            id: `leaf-${scope}-subtitle`,
            label: 'Hero Subtitle',
            sublabel: txt('hero-subtitle', site.subtitle).slice(0, 36),
            kind: 'leaf',
            elementId: 'hero-subtitle',
            pageId: page.id,
            status: 'ok',
            ownStatus: 'ok',
            issues: [
              ...checkTextLeaf('hero-subtitle', 'Hero subtitle', txt('hero-subtitle', site.subtitle)),
              ...checkStyleIssues('hero-subtitle', inheritedPreviewHeroText(site,'hero-subtitle'), heroBg),
              ...contrastIssue('hero-subtitle'),
            ],
            issueCount: 0,
            errorCount: 0,
            warningCount: 0,
            children: [],
          },
          {
            id: `leaf-${scope}-cta`,
            label: 'Hero CTA Button',
            sublabel: txt('hero-cta', 'Explore journeys'),
            kind: 'leaf',
            elementId: 'hero-cta',
            pageId: page.id,
            status: 'ok',
            ownStatus: 'ok',
            issues: [
              ...checkTextLeaf('hero-cta', 'Hero CTA', txt('hero-cta', 'Explore journeys')),
              ...checkStyleIssues('hero-cta', site.styles['hero-cta'], site.accent),
              ...contrastIssue('hero-cta'),
            ],
            issueCount: 0,
            errorCount: 0,
            warningCount: 0,
            children: [],
          },
        ] as DepNode[]).filter(node => !ownerText || (node.elementId === 'hero-img' ? Boolean(site.mediaOverrides['hero-img']?.src) : site.heroOrder.some(part => node.elementId === 'hero-' + part))),
      }
    }

    if (sec === 'journeys') {
      const cardNodes: DepNode[] = site.journeys.map(trip => {
        const cid = `card-${trip.id}`
        return {
          id: `card-${page.id}-${trip.id}`,
          label: trip.name || 'Untitled card',
          sublabel: trip.details,
          kind: 'card',
          elementId: cid,
          pageId: page.id,
          status: 'ok',
          ownStatus: 'ok',
          issues: checkStyleIssues(cid, site.styles[cid], '#e5e9da'),
          issueCount: 0,
          errorCount: 0,
          warningCount: 0,
          children: [
            {
              id: `leaf-${page.id}-${cid}-img`,
              label: `${trip.name} Media`,
              sublabel: site.mediaOverrides[`${cid}-img`] ? 'Custom media' : `journey-${Math.max(0, trip.imageIndex - 1)}.webp`,
              kind: 'asset',
              elementId: `${cid}-img`,
              pageId: page.id,
              status: 'ok',
              ownStatus: 'ok',
              issues: checkMediaLeaf(site, `${cid}-img`, `${trip.name} image`),
              issueCount: 0,
              errorCount: 0,
              warningCount: 0,
              children: [],
            },
            {
              id: `leaf-${page.id}-${cid}-name`,
              label: 'Card Title',
              sublabel: txt(`${cid}-name`, trip.name),
              kind: 'leaf',
              elementId: `${cid}-name`,
              pageId: page.id,
              status: 'ok',
              ownStatus: 'ok',
              issues: [
                ...checkTextLeaf(`${cid}-name`, 'Card title', txt(`${cid}-name`, trip.name)),
                ...checkStyleIssues(`${cid}-name`, site.styles[`${cid}-name`], site.styles[cid]?.backgroundColor || '#e5e9da'),
              ],
              issueCount: 0,
              errorCount: 0,
              warningCount: 0,
              children: [],
            },
            {
              id: `leaf-${page.id}-${cid}-body`,
              label: 'Card Description',
              sublabel: txt(`${cid}-body`, trip.body).slice(0, 32),
              kind: 'leaf',
              elementId: `${cid}-body`,
              pageId: page.id,
              status: 'ok',
              ownStatus: 'ok',
              issues: checkTextLeaf(`${cid}-body`, 'Card description', txt(`${cid}-body`, trip.body)),
              issueCount: 0,
              errorCount: 0,
              warningCount: 0,
              children: [],
            },
          ],
        }
      })

      return {
        id: `sec-${scope}`,
        label: 'Journeys Section',
        sublabel: populatedDraftGrid&&!site.journeys.length?'Original illustrated layout · owner images pending':`${site.journeys.length} trip cards`,
        kind: 'section',
        elementId: 'section-journeys',
        pageId: page.id,
        status: 'ok',
        ownStatus: 'ok',
        issues: [
          ...(site.journeys.length === 0 ? [{
            id: `journeys-empty-${page.id}`,
            severity: populatedDraftGrid?'warning' as const:'error' as const,
            code: populatedDraftGrid?'OWNER_COLLECTION_PENDING':'EMPTY_CARDS',
            message: populatedDraftGrid?'Illustrated collection is rendered. Add the owner’s actual photographs or collection items before publication.':'Journeys section has no trip cards.',
            fixLabel: populatedDraftGrid?'Add actual collection items':'Add default journey card',
          }] : []),
          ...checkStyleIssues('section-journeys', site.styles['section-journeys'], '#f3f3eb'),
        ],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [
          {
            id: `leaf-${scope}-title`,
            label: 'Journeys Heading',
            sublabel: txt('journeys-title', 'Out of the ordinary.'),
            kind: 'leaf',
            elementId: 'journeys-title',
            pageId: page.id,
            status: 'ok',
            ownStatus: 'ok',
            issues: [
              ...checkTextLeaf('journeys-title', 'Journeys heading', txt('journeys-title', 'Out of the ordinary.')),
              ...checkStyleIssues('journeys-title', site.styles['journeys-title'], '#f3f3eb'),
            ],
            issueCount: 0,
            errorCount: 0,
            warningCount: 0,
            children: [],
          },
          ...cardNodes,
        ],
      }
    }

    if (sec === 'about') {
      return {
        id: `sec-${scope}`,
        label: 'Our Story Section',
        sublabel: 'Editorial narrative',
        kind: 'section',
        elementId: 'section-about',
        pageId: page.id,
        status: 'ok',
        ownStatus: 'ok',
        issues: checkStyleIssues('section-about', site.styles['section-about'], '#f3f3eb'),
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [
          {
            id: `leaf-${scope}-title`,
            label: 'Story Heading',
            sublabel: txt('about-title', 'Made for the long way home.'),
            kind: 'leaf',
            elementId: 'about-title',
            pageId: page.id,
            status: 'ok',
            ownStatus: 'ok',
            issues: checkTextLeaf('about-title', 'Story heading', txt('about-title', 'Made for the long way home.')),
            issueCount: 0,
            errorCount: 0,
            warningCount: 0,
            children: [],
          },
          {
            id: `leaf-${scope}-body`,
            label: 'Story Body',
            sublabel: txt('about-body', 'Northline brings curious people together…').slice(0, 34),
            kind: 'leaf',
            elementId: 'about-body',
            pageId: page.id,
            status: 'ok',
            ownStatus: 'ok',
            issues: localPreview&&page.id==='services'&&!txt('about-body','')?[{id:'service-owner-input',severity:'warning',code:'OWNER_SERVICE_PENDING',message:'Services presentation is rendered. The owner must supply actual offered services and details.',fixLabel:'Add actual service details'}]:checkTextLeaf('about-body', 'Story body', txt('about-body', 'Northline brings curious people together for small-group journeys led by local guides.')),
            issueCount: 0,
            errorCount: 0,
            warningCount: 0,
            children: [],
          },
        ],
      }
    }

    if (sec === 'contact') {
      return finalizeNode({
        id:`sec-${scope}`,label:'Contact Section',sublabel:'Public contact details',kind:'section',pageId:page.id,elementId:'section-contact',
        issues:checkStyleIssues('section-contact',site.styles['section-contact'],'#f3f3eb'),
        children:[
          finalizeNode({id:`leaf-${scope}-title`,label:'Contact Heading',sublabel:txt('contact-title','Contact'),kind:'leaf',pageId:page.id,elementId:'contact-title',issues:checkTextLeaf('contact-title','Contact heading',txt('contact-title','Contact')),children:[]}),
          finalizeNode({id:`leaf-${scope}-body`,label:'Public Contact Details',sublabel:txt('contact-body','').slice(0,34),kind:'leaf',pageId:page.id,elementId:'contact-body',issues:localPreview&&Boolean(site.previewComposition)&&!txt('contact-body','')?[{id:'contact-owner-input',severity:'warning',code:'OWNER_CONTACT_PENDING',message:'The contact page is rendered; the owner’s public inquiry method is still needed.',fixLabel:'Add public contact details'}]:checkTextLeaf('contact-body','Public contact details',txt('contact-body','')),children:[]}),
        ],
      })
    }

    if (sec === 'pricing') {
      const plans = site.pricing ?? defaultPricing
      return {
        id: `sec-${scope}`,
        label: 'Pricing Section',
        sublabel: `${plans.length} plans`,
        kind: 'section',
        elementId: 'section-pricing',
        pageId: page.id,
        status: 'ok',
        ownStatus: 'ok',
        issues: checkStyleIssues('section-pricing', site.styles['section-pricing'], '#f3f3eb'),
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: plans.map(plan => {
          const pid = `plan-${plan.id}`
          return {
            id: `card-${page.id}-${pid}`,
            label: txt(`${pid}-name`, plan.name),
            sublabel: `${txt(`${pid}-price`, plan.price)} · ${plan.cadence}`,
            kind: 'card' as const,
            elementId: pid,
            pageId: page.id,
            status: 'ok' as const,
            ownStatus: 'ok' as const,
            issues: [
              ...checkTextLeaf(`${pid}-price`, `${plan.name} price`, txt(`${pid}-price`, plan.price)),
              ...checkStyleIssues(pid, site.styles[pid], plan.highlighted ? '#151a16' : '#e5e9da'),
            ],
            issueCount: 0,
            errorCount: 0,
            warningCount: 0,
            children: [
              {
                id: `leaf-${page.id}-${pid}-name`,
                label: 'Plan Title',
                sublabel: txt(`${pid}-name`, plan.name),
                kind: 'leaf' as const,
                elementId: `${pid}-name`,
                pageId: page.id,
                status: 'ok' as const,
                ownStatus: 'ok' as const,
                issues: checkTextLeaf(`${pid}-name`, 'Plan title', txt(`${pid}-name`, plan.name)),
                issueCount: 0,
                errorCount: 0,
                warningCount: 0,
                children: [],
              },
              {
                id: `leaf-${page.id}-${pid}-cta`,
                label: 'Plan CTA',
                sublabel: txt(`${pid}-cta`, plan.cta),
                kind: 'leaf' as const,
                elementId: `${pid}-cta`,
                pageId: page.id,
                status: 'ok' as const,
                ownStatus: 'ok' as const,
                issues: checkTextLeaf(`${pid}-cta`, 'Plan CTA', txt(`${pid}-cta`, plan.cta)),
                issueCount: 0,
                errorCount: 0,
                warningCount: 0,
                children: [],
              },
            ],
          }
        }),
      }
    }

    if (sec === 'testimonials') {
      const items = site.testimonials ?? defaultTestimonials
      return {
        id: `sec-${scope}`,
        label: 'Testimonials Section',
        sublabel: `${items.length} reviews`,
        kind: 'section',
        elementId: 'section-testimonials',
        pageId: page.id,
        status: 'ok',
        ownStatus: 'ok',
        issues: checkStyleIssues('section-testimonials', site.styles['section-testimonials'], '#f3f3eb'),
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: items.map(item => {
          const tid = `testimonial-${item.id}`
          return {
            id: `leaf-${page.id}-${tid}`,
            label: txt(`${tid}-author`, item.author),
            sublabel: txt(`${tid}-quote`, item.quote).slice(0, 32),
            kind: 'leaf' as const,
            elementId: tid,
            pageId: page.id,
            status: 'ok' as const,
            ownStatus: 'ok' as const,
            issues: [
              ...checkTextLeaf(`${tid}-quote`, `${item.author} quote`, txt(`${tid}-quote`, item.quote)),
              ...checkStyleIssues(tid, site.styles[tid], '#e5e9da'),
            ],
            issueCount: 0,
            errorCount: 0,
            warningCount: 0,
            children: [],
          }
        }),
      }
    }

    // FAQ
    const items = site.faq ?? defaultFaq
    return {
      id: `sec-${scope}`,
      label: 'FAQ Section',
      sublabel: `${items.length} questions`,
      kind: 'section',
      elementId: 'section-faq',
      pageId: page.id,
      status: 'ok',
      ownStatus: 'ok',
      issues: checkStyleIssues('section-faq', site.styles['section-faq'], '#f3f3eb'),
      issueCount: 0,
      errorCount: 0,
      warningCount: 0,
      children: items.map(item => {
        const fid = `faq-item-${item.id}`
        return {
          id: `leaf-${page.id}-${fid}`,
          label: txt(`${fid}-q`, item.question).slice(0, 34),
          sublabel: txt(`${fid}-a`, item.answer).slice(0, 34),
          kind: 'leaf' as const,
          elementId: fid,
          pageId: page.id,
          status: 'ok' as const,
          ownStatus: 'ok' as const,
          issues: [
            ...checkTextLeaf(`${fid}-q`, 'FAQ question', txt(`${fid}-q`, item.question)),
            ...checkTextLeaf(`${fid}-a`, 'FAQ answer', txt(`${fid}-a`, item.answer)),
          ],
          issueCount: 0,
          errorCount: 0,
          warningCount: 0,
          children: [],
        }
      }),
    }
  }

  // Helper to build a deep nested dependency subtree for a module-backed top-level page
  const buildModuleSubtree = (page: SitePage, rawMod: SiteModule): DepNode[] => {
    const mod = normalizeModule(rawMod)
    const prefix = `mod-${mod.id}`
    const owned = mod.ownedKeys

    const dataChildren: DepNode[] = []
    if (mod.data.kind === 'store') {
      for (const p of mod.data.products) {
        const pid = `${prefix}-prod-${p.id}`
        const issues: DepIssue[] = [
          ...checkTextLeaf(`${pid}-name`, `${p.name} title`, txt(`${pid}-name`, p.name)),
          ...(Number.isFinite(p.price) && p.price > 0
            ? []
            : [{ id: `${pid}-price-err`, severity: 'error' as const, code: 'INVALID_PRICE', message: `Product "${p.name}" has an invalid price.`, fixLabel: 'Set fallback price' }]),
          ...checkStyleIssues(pid, site.styles[pid], '#e5e9da'),
          ...checkMediaLeaf(site, `${pid}-img`, `${p.name} photo`),
        ]
        dataChildren.push({
          id: `leaf-${page.id}-${pid}`,
          label: txt(`${pid}-name`, p.name),
          sublabel: `${mod.data.currency}${p.price} · ${p.category}`,
          kind: 'card',
          elementId: pid,
          pageId: page.id,
          status: 'ok',
          ownStatus: 'ok',
          issues,
          issueCount: 0,
          errorCount: 0,
          warningCount: 0,
          children: [],
        })
      }
    } else if (mod.data.kind === 'blog') {
      for (const post of mod.data.posts) {
        const pid = `${prefix}-post-${post.id}`
        dataChildren.push({
          id: `leaf-${page.id}-${pid}`,
          label: txt(`${pid}-title`, post.title).slice(0, 34),
          sublabel: `${post.author} · ${post.category}`,
          kind: 'card',
          elementId: pid,
          pageId: page.id,
          status: 'ok',
          ownStatus: 'ok',
          issues: [
            ...checkTextLeaf(`${pid}-title`, 'Article title', txt(`${pid}-title`, post.title)),
            ...checkTextLeaf(`${pid}-excerpt`, 'Article excerpt', txt(`${pid}-excerpt`, post.excerpt)),
            ...(site.sourceKind==='ourstudio.blog.v1'&&!site.mediaOverrides[`${pid}-img`]?[]:checkMediaLeaf(site, `${pid}-img`, `${post.title} cover`)),
          ],
          issueCount: 0,
          errorCount: 0,
          warningCount: 0,
          children: [],
        })
      }
    } else if (mod.data.kind === 'booking') {
      for (const svc of mod.data.services) {
        const sid = `${prefix}-svc-${svc.id}`
        dataChildren.push({
          id: `leaf-${page.id}-${sid}`,
          label: txt(`${sid}-name`, svc.name),
          sublabel: `${svc.duration} · ${svc.price}`,
          kind: 'card',
          elementId: sid,
          pageId: page.id,
          status: 'ok',
          ownStatus: 'ok',
          issues: checkTextLeaf(`${sid}-name`, 'Service name', txt(`${sid}-name`, svc.name)),
          issueCount: 0,
          errorCount: 0,
          warningCount: 0,
          children: [],
        })
      }
    } else if (mod.data.kind === 'services') {
      for (const area of mod.data.practiceAreas) {
        const aid = `${prefix}-area-${area.id}`
        dataChildren.push({
          id: `leaf-${page.id}-${aid}`,
          label: txt(`${aid}-title`, area.title),
          sublabel: `Lead: ${area.lead}`,
          kind: 'card',
          elementId: aid,
          pageId: page.id,
          status: 'ok',
          ownStatus: 'ok',
          issues: checkTextLeaf(`${aid}-summary`, `${area.title} summary`, txt(`${aid}-summary`, area.summary)),
          issueCount: 0,
          errorCount: 0,
          warningCount: 0,
          children: [],
        })
      }
    } else if (mod.data.kind === 'app-workspace') {
      for (const item of mod.data.items) {
        const iid = `${prefix}-item-${item.id}`
        dataChildren.push({
          id: `leaf-${page.id}-${iid}`,
          label: txt(`${iid}-title`, item.title),
          sublabel: `${item.status} · ${item.tag}`,
          kind: 'leaf',
          elementId: iid,
          pageId: page.id,
          status: 'ok',
          ownStatus: 'ok',
          issues: checkTextLeaf(`${iid}-title`, 'Item title', txt(`${iid}-title`, item.title)),
          issueCount: 0,
          errorCount: 0,
          warningCount: 0,
          children: [],
        })
      }
    } else if (mod.data.kind === 'pricing') {
      for (const plan of mod.data.plans) {
        const pid = `${prefix}-plan-${plan.id}`
        dataChildren.push({
          id: `leaf-${page.id}-${pid}`,
          label: txt(`${pid}-name`, plan.name),
          sublabel: `${txt(`${pid}-price`, plan.price)} · ${plan.cadence}`,
          kind: 'card',
          elementId: pid,
          pageId: page.id,
          status: 'ok',
          ownStatus: 'ok',
          issues: checkTextLeaf(`${pid}-price`, `${plan.name} price`, txt(`${pid}-price`, plan.price)),
          issueCount: 0,
          errorCount: 0,
          warningCount: 0,
          children: [],
        })
      }
    } else if (mod.data.kind === 'faq') {
      for (const faq of mod.data.items) {
        const fid = `${prefix}-faq-${faq.id}`
        dataChildren.push({
          id: `leaf-${page.id}-${fid}`,
          label: txt(`${fid}-q`, faq.question).slice(0, 32),
          sublabel: txt(`${fid}-a`, faq.answer).slice(0, 32),
          kind: 'leaf',
          elementId: fid,
          pageId: page.id,
          status: 'ok',
          ownStatus: 'ok',
          issues: [
            ...checkTextLeaf(`${fid}-q`, 'FAQ question', txt(`${fid}-q`, faq.question)),
            ...checkTextLeaf(`${fid}-a`, 'FAQ answer', txt(`${fid}-a`, faq.answer)),
          ],
          issueCount: 0,
          errorCount: 0,
          warningCount: 0,
          children: [],
        })
      }
    } else {
      dataChildren.push({
        id: `leaf-${page.id}-newsletter-copy`,
        label: 'Subscribe Copy',
        sublabel: mod.data.cadence,
        kind: 'leaf',
        elementId: `${prefix}-heading`,
        pageId: page.id,
        status: 'ok',
        ownStatus: 'ok',
        issues: checkTextLeaf(`${prefix}-heading`, 'Newsletter heading', txt(`${prefix}-heading`, mod.data.heading)),
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      })
    }

    const viewNames: Record<SiteModule['type'], string[]> = {
      store: ['Catalog & Categories', 'Product Detail View', 'Cart State & Drawer', 'Checkout Flow'],
      blog: ['Articles Index & Filter', 'Article Reader View', 'Authors & Tags', ...(mod.capabilities.includes('subscribe-hook')?['Subscribe Form']:[])],
      booking: ['Service Selector', 'Date & Slot Grid', 'Reservation Confirmation'],
      services: ['Practice Area Cards', 'Team Directory', 'Case Highlights', 'Client Intake Form'],
      'app-workspace': ['Metrics Overview', 'Filterable Item List', 'Add & Toggle Controls', 'Onboarding Checklist'],
      newsletter: ['Email Input', 'Submit Confirmation'],
      pricing: ['Tier Grid', 'Feature Comparison'],
      faq: ['Accordion List', 'Disclosure State'],
    }

    const dataNode: DepNode = {
      id: `mod-data-${mod.id}`,
      label: 'Data Layer',
      sublabel: `${dataChildren.length} owned record${dataChildren.length === 1 ? '' : 's'}`,
      kind: 'group',
      pageId: page.id,
      status: 'ok',
      ownStatus: 'ok',
      issues: dataChildren.length === 0
        ? [{ id: `${mod.id}-empty-data`, severity: 'error', code: 'EMPTY_MODULE_DATA', message: `${mod.name} has no data records.`, fixLabel: site.sourceKind==='ourstudio.blog.v1'&&mod.id==='blog'?'Write an article':'Restore default records' }]
        : [],
      issueCount: 0,
      errorCount: 0,
      warningCount: 0,
      children: dataChildren,
    }

    const viewsNode: DepNode = {
      id: `mod-views-${mod.id}`,
      label: 'Views & Sub-Pages',
      sublabel: `${viewNames[mod.type].length} interactive views`,
      kind: 'group',
      elementId: `section-${prefix}`,
      pageId: page.id,
      status: 'ok',
      ownStatus: 'ok',
      issues: [],
      issueCount: 0,
      errorCount: 0,
      warningCount: 0,
      children: viewNames[mod.type].map((v, idx) => ({
        id: `leaf-view-${mod.id}-${idx}`,
        label: v,
        sublabel: `Mounted in /${page.slug}`,
        kind: 'leaf' as const,
        elementId: `section-${prefix}`,
        pageId: page.id,
        status: 'ok' as const,
        ownStatus: 'ok' as const,
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      })),
    }

    const hooksNode: DepNode = {
      id: `mod-hooks-${mod.id}`,
      label: 'State & Hooks',
      sublabel: `${mod.capabilities.length} runtime hook${mod.capabilities.length === 1 ? '' : 's'}`,
      kind: 'group',
      pageId: page.id,
      status: 'ok',
      ownStatus: 'ok',
      issues: [],
      issueCount: 0,
      errorCount: 0,
      warningCount: 0,
      children: mod.capabilities.map(cap => ({
        id: `leaf-hook-${mod.id}-${cap}`,
        label: cap,
        sublabel: 'Scoped runtime capability',
        kind: 'leaf' as const,
        pageId: page.id,
        status: 'ok' as const,
        ownStatus: 'ok' as const,
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      })),
    }

    const routeNode: DepNode = {
      id: `mod-route-${mod.id}`,
      label: 'Nav Route & Tokens',
      sublabel: `#page-${page.slug} · ${owned.styleKeys.length} styles`,
      kind: 'group',
      elementId: `nav-page-${page.id}`,
      pageId: page.id,
      status: 'ok',
      ownStatus: 'ok',
      issues: [
        ...(page.slug.trim() ? [] : [{ id: `slug-${page.id}`, severity: 'error' as const, code: 'EMPTY_SLUG', message: `${mod.name} route slug is empty.`, fixLabel: 'Generate valid slug' }]),
        ...((slugCounts.get(page.slug) ?? 0) > 1 ? [{ id: `dup-${page.id}`, severity: 'error' as const, code: 'DUPLICATE_SLUG', message: `Duplicate route slug "/${page.slug}".`, fixLabel: 'Deduplicate slug' }] : []),
        ...checkStyleIssues(`section-${prefix}`, site.styles[`section-${prefix}`], '#f3f3eb'),
      ],
      issueCount: 0,
      errorCount: 0,
      warningCount: 0,
      children: [
        {
          id: `leaf-owned-manifest-${mod.id}`,
          label: 'Ownership Manifest',
          sublabel: `${countModuleDependencies(mod)} cascade-deletable deps`,
          kind: 'leaf',
          pageId: page.id,
          status: 'ok',
          ownStatus: 'ok',
          issues: [],
          issueCount: 0,
          errorCount: 0,
          warningCount: 0,
          children: [],
        },
      ],
    }

    return [dataNode, viewsNode, hooksNode, routeNode]
  }

  // Footer group node (inside App Core)
  const footerNode: DepNode = {
    id: 'group-footer',
    label: 'Shared Footer',
    sublabel: txt('footer-tagline', 'Small groups. Wild places.'),
    kind: 'group',
    elementId: 'footer',
    status: 'ok',
    ownStatus: 'ok',
    issues: checkStyleIssues('footer', site.styles.footer, '#151a16'),
    issueCount: 0,
    errorCount: 0,
    warningCount: 0,
    children: [
      {
        id: 'leaf-footer-brand',
        label: 'Footer Brand',
        sublabel: txt('footer-brand', 'NORTHLINE'),
        kind: 'leaf',
        elementId: 'footer-brand',
        status: 'ok',
        ownStatus: 'ok',
        issues: checkTextLeaf('footer-brand', 'Footer brand', txt('footer-brand', 'NORTHLINE'), !site.logo),
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-footer-tagline',
        label: 'Footer Tagline',
        sublabel: txt('footer-tagline', 'Small groups. Wild places.'),
        kind: 'leaf',
        elementId: 'footer-tagline',
        status: 'ok',
        ownStatus: 'ok',
        issues: checkTextLeaf('footer-tagline', 'Footer tagline', txt('footer-tagline', 'Small groups. Wild places.'), ownerText&&!(localPreview&&pages.some(p=>p.sections.includes('contact')))),
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
    ],
  }

  for(const link of normalizeFooterSocialLinks(site.footerSocialLinks)){
    const label=socialPlatform(link.platform)!.label
    footerNode.children.push(finalizeNode({id:socialLeafId(link.platform),label:label+' URL',sublabel:validSocialUrl(link.platform,link.url)?'Owner URL · syntax checked only':'Required owner URL',kind:'leaf',elementId:'footer-social-'+link.platform,issues:validSocialUrl(link.platform,link.url)?[]:[{id:'social-url-'+link.platform,severity:'error',code:'SOCIAL_URL_REQUIRED',message:'Provide a valid HTTPS '+label+' profile URL or remove this requested link.',fixLabel:'Ask for '+label+' URL'}],children:[]}))
  }

  // Route registry node (inside App Core)
  const routeRegistryNode: DepNode = {
    id: 'group-routes',
    label: 'Route Registry',
    sublabel: `${pages.length} active route${pages.length === 1 ? '' : 's'}`,
    kind: 'group',
    status: 'ok',
    ownStatus: 'ok',
    issues: [],
    issueCount: 0,
    errorCount: 0,
    warningCount: 0,
    children: pages.map(p => ({
      id: `leaf-route-${p.id}`,
      label: `/${p.slug}`,
      sublabel: p.moduleId ? `Module · ${p.name}` : `Page · ${p.name}`,
      kind: 'leaf' as const,
      pageId: p.id,
      status: 'ok' as const,
      ownStatus: 'ok' as const,
      issues: [
        ...(p.slug.trim() ? [] : [{ id: `rt-empty-${p.id}`, severity: 'error' as const, code: 'EMPTY_SLUG', message: `Page "${p.name}" has an empty route slug.`, fixLabel: 'Generate valid slug' }]),
        ...((slugCounts.get(p.slug) ?? 0) > 1 ? [{ id: `rt-dup-${p.id}`, severity: 'error' as const, code: 'DUPLICATE_SLUG', message: `Duplicate route "/${p.slug}".`, fixLabel: 'Deduplicate slug' }] : []),
      ],
      issueCount: 0,
      errorCount: 0,
      warningCount: 0,
      children: [],
    })),
  }

  // Site DNA is a required graph branch, not a second editable copy of Site.
  // Brand evidence is owned by its existing nodes (no duplicate errors).
  // Evolution is optional and does not claim an analytics/experiment runtime.
  const evolutionNode = finalizeNode({
    id: 'leaf-evolution',
    label: 'Evolution',
    sublabel: 'Manual comparison · Auto-Evolve not connected',
    kind: 'leaf',
    issues: [],
    children: [],
  })
  const siteDnaNode = finalizeNode({
    id: 'group-site-dna',
    label: 'Site DNA',
    sublabel: 'Shared design rules · verified capabilities and pages are checked separately',
    kind: 'group',
    issues: [],
    children: [brandGroupNode, evolutionNode],
  })

  // Shared App Core node (direct sibling of every top-level page)
  const appCoreNode: DepNode = {
    id: 'group-app-core',
    label: 'App Core',
    sublabel: 'Nav · Footer · Routes',
    kind: 'group',
    status: 'ok',
    ownStatus: 'ok',
    issues: [],
    issueCount: 0,
    errorCount: 0,
    warningCount: 0,
    children: [headerNode, footerNode, routeRegistryNode],
  }

  const modulesById = new Map((site.modules ?? []).map(m => [m.id, m]))

  // Top-level pages directly beneath root (NO intermediate "Site Pages" wrapper)
  const topLevelPageNodes: DepNode[] = pages.map(page => {
    const ownedModule = page.moduleId ? modulesById.get(page.moduleId) : undefined
    if (ownedModule) {
      const modChildren = buildModuleSubtree(page, ownedModule)
      return {
        id: `page-${page.id}`,
        label: page.name,
        sublabel: `/${page.slug} · ${countModuleDependencies(ownedModule)} deps`,
        kind: 'page' as const,
        elementId: `section-mod-${ownedModule.id}`,
        pageId: page.id,
        status: 'ok' as const,
        ownStatus: 'ok' as const,
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: modChildren,
      }
    }
    return {
      id: `page-${page.id}`,
      label: page.name,
      sublabel: `/${page.slug} · ${page.sections.length} ${page.sections.length === 1 ? 'section' : 'sections'}`,
      kind: 'page' as const,
      pageId: page.id,
      status: 'ok' as const,
      ownStatus: 'ok' as const,
      issues: page.sections.length === 0
        ? [{
            id: `page-empty-${page.id}`,
            severity: 'error' as const,
            code: 'EMPTY_PAGE',
            message: `Page "${page.name}" has no sections.`,
            fixLabel: 'Add Hero section',
          }]
        : [],
      issueCount: 0,
      errorCount: 0,
      warningCount: 0,
      children: [...page.sections.map(sec => buildSectionNode(page, sec)),...(site.generatedComponents??[]).filter(p=>validComponentPlacement(p)&&p.pageId===page.id).map(p=>{
        type Instance=ReturnType<typeof componentInstances>
        function leaf(n:Instance):DepNode{const children=n.children.map(leaf),issues:DepIssue[]=n.leaf.tag==='button'?[{id:n.id+'-behavior',severity:'warning',code:'COMPONENT_BEHAVIOR_PENDING',message:'Button behavior has not been connected to an authorized capability.',fixLabel:'Review behavior'}]:[];return {id:n.id,label:n.leaf.id,sublabel:'Reusable component leaf · '+n.leaf.tag,kind:children.length?'group':'leaf',elementId:n.id,pageId:page.id,status:issues.length?'warning':'ok',ownStatus:issues.length?'warning':'ok',issues,issueCount:issues.length,errorCount:0,warningCount:issues.length,children}}
        const root=leaf(componentInstances(p));return {...root,label:p.graph.component,sublabel:'Neo-generated reusable component graph'}
      })],
    }
  })

  // First-class Account & Auth branch directly inside the main dependency graph
  const acctSignedIn = Boolean(accountContext?.signedIn)
  const acctVerified = accountContext ? Boolean(accountContext.emailVerified) : true
  const acctProvider = accountContext?.providerLabel || 'Google · GitHub · Email'
  const acctCloudStatus = accountContext?.cloudStatus ?? 'idle'

  const verifyIssues: DepIssue[] =
    acctSignedIn && !acctVerified
      ? [
          {
            id: 'acct-verify-pending',
            severity: 'warning',
            code: 'EMAIL_UNVERIFIED',
            message: 'Email address is not verified yet — cloud sync is paused until verified.',
            fixLabel: 'Open Verify Email page',
          },
        ]
      : []

  const syncIssues: DepIssue[] =
    acctSignedIn && (acctCloudStatus === 'error' || Boolean(accountContext?.cloudFailureReason))
      ? [
          {
            id: 'acct-cloud-sync-err',
            severity: 'warning',
            code: 'CLOUD_SYNC_ERROR',
            message: accountContext?.cloudFailureReason || 'Cloud project sync could not be confirmed. Review your account connection.',
            fixLabel: accountContext?.cloudRetryable ? 'Retry cloud sync' : 'Open Account settings',
          },
        ]
      : []

  const accountNode: DepNode = {
    id: 'group-account',
    label: 'Account & Auth',
    sublabel: acctSignedIn
      ? `${accountContext?.displayName || accountContext?.email || 'Signed in'} · ${acctVerified ? 'Verified' : 'Unverified'}`
      : '8 pages · Sign in · Sign up · Security',
    kind: 'group',
    accountRoute: acctSignedIn ? 'profile' : 'signin',
    status: 'ok',
    ownStatus: 'ok',
    issues: [],
    issueCount: 0,
    errorCount: 0,
    warningCount: 0,
    children: [
      {
        id: 'leaf-account-signin',
        label: 'Sign In Page',
        sublabel: '/account/signin · Email · Google · GitHub',
        kind: 'leaf',
        accountRoute: 'signin',
        status: 'ok',
        ownStatus: 'ok',
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-account-signup',
        label: 'Sign Up Page',
        sublabel: '/account/signup · Account creation & password meter',
        kind: 'leaf',
        accountRoute: 'signup',
        status: 'ok',
        ownStatus: 'ok',
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-account-reset',
        label: 'Reset Password Page',
        sublabel: '/account/reset · Email recovery flow',
        kind: 'leaf',
        accountRoute: 'reset',
        status: 'ok',
        ownStatus: 'ok',
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-account-verify',
        label: 'Verify Email Page',
        sublabel: acctSignedIn
          ? acctVerified
            ? '/account/verify · Email verified'
            : '/account/verify · Verification pending'
          : '/account/verify · Verification & resend',
        kind: 'leaf',
        accountRoute: 'verify',
        status: 'ok',
        ownStatus: 'ok',
        issues: verifyIssues,
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-account-profile',
        label: 'Profile Settings Page',
        sublabel: acctSignedIn
          ? `/account/profile · ${accountContext?.displayName || 'No display name set'}`
          : '/account/profile · Display name & identity',
        kind: 'leaf',
        accountRoute: 'profile',
        status: 'ok',
        ownStatus: 'ok',
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-account-security',
        label: 'Security & Password Page',
        sublabel: '/account/security · Password, sign out & delete',
        kind: 'leaf',
        accountRoute: 'security',
        status: 'ok',
        ownStatus: 'ok',
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-account-providers',
        label: 'OAuth Providers',
        sublabel: acctSignedIn ? `Active: ${acctProvider}` : 'Google · GitHub · Email/Password',
        kind: 'leaf',
        accountRoute: acctSignedIn ? 'security' : 'signin',
        status: 'ok',
        ownStatus: 'ok',
        issues: [],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-account-session',
        label: 'Session & Cloud Sync',
        sublabel: !acctSignedIn
          ? 'Local draft mode · Sign in to sync'
          : acctCloudStatus === 'syncing'
            ? 'Syncing projects to Firestore…'
            : acctCloudStatus === 'synced'
              ? 'Firestore cloud sync active'
              : acctCloudStatus === 'error'
                ? 'Cloud sync error'
                : 'Authenticated session ready',
        kind: 'leaf',
        accountRoute: acctSignedIn ? 'profile' : 'signin',
        status: 'ok',
        ownStatus: 'ok',
        issues: syncIssues,
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
    ],
  }

  const moduleCount = (site.modules ?? []).length
  const validLayout = validResponsiveEvidence(site, responsiveEvidence)
  const matchingEvidence = responsiveEvidence?.key === responsiveKey(site) ? responsiveEvidence : null
  const failedScreens = matchingEvidence?.screens.filter(screen => screen.issues.length) ?? []
  const layoutIssues: DepIssue[] = validLayout ? [] : failedScreens.length
    ? failedScreens.slice(0, 12).map(screen => ({
        id: `responsive-${screen.page}-${screen.width}`,
        severity: 'error', code: 'RESPONSIVE_GEOMETRY_FAIL',
        message: `${screen.width}px · ${screen.page}: ${screen.issues.slice(0,5).map(issue => issue.kind + ' at ' + issue.element).join('; ')}.`,
        fixLabel: 'Repair the affected layout and recheck',
      }))
    : [{ id: 'responsive-unverified', severity: 'error', code: 'RESPONSIVE_UNVERIFIED',
        message: 'Rendered browser checks are required for all pages at 320, 390, 768, 1024 and 1440px. No exact current layout receipt is available.',
        fixLabel: 'Run responsive browser check' }]
  const layoutNode = finalizeNode({
    id: RESPONSIVE_LEAF_ID, label: 'Responsive layout', sublabel: validLayout ? `${matchingEvidence?.screens.length} local browser checks passed` : 'Browser geometry must be verified',
    kind: 'leaf', issues: layoutIssues, children: [],
  })
  // Versioned optional visual recipe: static source availability is separate
  // from renderer/runtime measurement; no invented image or browser proof.
  const motionLeaves = Object.entries(site.styles).filter(([,style])=>style.animation?.scroll==='genie-scroll').map(([id])=>{
    const mediaId=id==='section-hero'?'hero-img':id
    const override=site.mediaOverrides[mediaId]
    const knownHero=mediaId==='hero-img'&&pages.some(p=>p.sections.includes('hero'))
    const knownCard=(site.journeys??[]).some(j=>mediaId==='card-'+j.id+'-img')&&pages.some(p=>p.sections.includes('journeys'))
    const known=(knownHero||knownCard)&&override?.kind!=='video'&&(site.sourceKind!=='axiom.local-text-site.v1'||Boolean(override?.src))
    return finalizeNode({id:'leaf-genie-'+id,label:'Genie scroll · '+id,sublabel:GENIE_SCROLL_RECIPE+' · native scroll · static fallback; runtime not measured',kind:'leaf',elementId:id,issues:known?[]:[{id:'genie-source-'+id,severity:'warning',code:'GENIE_SOURCE_UNAVAILABLE',message:'Select an existing rendered image for this optional effect. No media is invented.',fixLabel:'Review selected image'}],children:[]})
  })
  const motionNode=motionLeaves.length?finalizeNode({id:'group-genie-motion',label:'Scroll effects',sublabel:'Optional reusable image effect recipes',kind:'group',issues:[],children:motionLeaves}):null
  const videoLeaves=Object.entries(site.styles).filter(([,style])=>style.animation?.scroll==='scroll-video').map(([id])=>{
    const mediaId=id==='section-hero'?'hero-img':id,asset=site.mediaOverrides[mediaId]
    const targetExists=mediaId==='hero-img'?pages.some(p=>p.sections.includes('hero')):(site.journeys??[]).some(j=>mediaId==='card-'+j.id+'-img')&&pages.some(p=>p.sections.includes('journeys'))
    return finalizeNode({id:'leaf-scroll-video-'+id,label:'Scroll video · '+id,sublabel:SCROLL_VIDEO_RECIPE+' · muted native playhead · runtime/seam not measured',kind:'leaf',elementId:id,issues:targetExists&&asset?.kind==='video'&&asset.src?[]:[{id:'scroll-video-source-'+id,severity:'warning',code:'SCROLL_VIDEO_SOURCE_UNAVAILABLE',message:'Choose an existing approved video source. No video or poster is invented.',fixLabel:'Review selected video'}],children:[]})
  })
  const videoNode=videoLeaves.length?finalizeNode({id:'group-scroll-video',label:'Scroll video',sublabel:'Optional reusable video playhead recipes',kind:'group',issues:[],children:videoLeaves}):null
  // Functional dependencies are not visual templates or proof of an endpoint.
  const dojoGroups:DepNode[]=[]
  if(site.dojoIntent) {
    try {
      const plan=generalPlanForSiteWithResponsiveEvidence(site,responsiveEvidence)!
      const requirementId = (id: string) => 'leaf-dojo-' + id.replaceAll(':','--')
      // Start with the release checks, then link to the actual feature branches
      // on this revision. Following a link never changes qualification.
      const leaf=(n:typeof plan.nodes[number])=>{const missingPage=n.kind==='page'&&requestedPageRole(n.id)&&site.dojoIntent!.requested.includes(n.id.split(':')[1])&&!hasRequestedPage(site,n.id);return finalizeNode({
        requirementIds: n.id==='responsive'?[...n.dependsOn.map(requirementId),RESPONSIVE_LEAF_ID]:[...new Set(n.dependsOn.map(requirementId))],
        id:requirementId(n.id),label:n.id==='dashboard'?'Dashboard entry page':n.id==='release'?'Release qualification':n.id==='brand'&&site.previewArt?'Brand and art direction':n.label,
        sublabel:n.id==='responsive'&&n.state==='verified'?`${matchingEvidence?.screens.length} exact current browser checks passed`:n.kind==='page'&&n.state==='verified'?'Rendered route checked at all required widths':n.id==='brand'&&site.previewArt?[site.previewArt.typeface,site.previewArt.scale,site.previewArt.rhythm,site.previewArt.alignment,site.previewArt.source].join(' · '):n.dependsOn.length?'Requires: '+n.dependsOn.map(id=>plan.nodes.find(x=>x.id===id)?.label??id).join(' · '):'Project requirement',
        kind:'leaf',children:[],issues:n.state==='verified'?[]:[{id:'dojo-'+n.id,severity:n.kind==='release'||missingPage?'error':'warning',
          code:missingPage?'DOJO_PAGE_MISSING':n.state==='owner-input'?'DOJO_OWNER_INPUT':n.state==='declared'?'DOJO_DECLARED':n.kind==='release'?'DOJO_RELEASE_BLOCKED':'DOJO_UNQUALIFIED',
          message:missingPage?'The explicitly requested '+requestedPageRole(n.id)!.name+' route is not present. Its static layout can be added; owner content and browser checks remain separate.':n.state==='owner-input'?'Owner confirmation is needed; no facts are assumed.':n.state==='declared'?'Declared requirement; implementation has not been verified.':n.kind==='release'?'This is a layout preview. Publishing requires working features, verified services, layout checks and owner approval.':'Planned or installed requirement; not independently qualified.',fixLabel:missingPage?'Add requested page layout':'Review requirement'}]})}
      const dashboard=plan.nodes.filter(n=>n.id==='owner-auth'||n.id==='owner-data'||n.id==='dashboard'||plan.dashboardControls.includes(n.id))
      const decisionIds=new Set<string>()
      const featureParents=plan.capabilities.map(id=>{
        const feature=finalizeNode({id:'group-dojo-feature-'+id,label:plan.nodes.find(n=>n.id==='feature:'+id)!.label,sublabel:'Functional page, data and endpoint requirements',kind:'group',issues:[],children:plan.nodes.filter(n=>n.id==='feature:'+id||n.id.startsWith('feature:'+id+':')).map(leaf)})
        const decision=plan.nodes.find(n=>['intent:include:','intent:exclude:','intent:ask:','intent:required:'].some(prefix=>n.id===prefix+id))!
        decisionIds.add(decision.id)
        const d=leaf(decision)
        return finalizeNode({id:d.id,label:d.label,sublabel:'Direct decision parent · feature branches beneath',kind:'group',issues:d.issues,children:[feature]})
      })
      const pendingParents=plan.nodes.filter(n=>n.id.startsWith('pending:')).map(n=>{
        const decision=plan.nodes.find(d=>d.id===n.dependsOn[0])!;decisionIds.add(decision.id)
        const d=leaf(decision)
        return finalizeNode({id:d.id,label:d.label,sublabel:'Answer this question before activating the child',kind:'group',issues:d.issues,children:[leaf(n)]})
      })
      dojoGroups.push(finalizeNode({id:'group-general-dojo',label:'Dojo application plan',sublabel:'Functional dependencies · independent of visual design',kind:'group',issues:[],children:[
        ...plan.nodes.filter(n=>!dashboard.includes(n)&&!n.id.startsWith('feature:')&&!n.id.startsWith('pending:')&&!decisionIds.has(n.id)).map(leaf),
        ...featureParents,...pendingParents,
        finalizeNode({id:'group-owner-dashboard',label:'Owner dashboard',sublabel:'Private sign-in · content · stats · capability controls',kind:'group',issues:[],children:dashboard.map(leaf)})
      ]}))
    }catch{
      dojoGroups.push(finalizeNode({id:'leaf-dojo-invalid',label:'Dojo plan',sublabel:'Invalid or unsupported requirements',kind:'leaf',issues:[{id:'dojo-invalid',severity:'error',code:'DOJO_UNQUALIFIED',message:'The saved functional graph could not be validated.',fixLabel:'Review requirements'}],children:[]}))
    }
  }
  const root = finalizeNode({
    id: 'site-root',
    label: localPreview ? txt('brand','')||'Local preview' : txt('brand', 'Northline Site'),
    sublabel: `App Core · Account & Auth · ${pages.length} page${pages.length === 1 ? '' : 's'}${moduleCount > 0 ? ` · ${moduleCount} module${moduleCount === 1 ? '' : 's'}` : ''}`,
    kind: 'site',
    issues: [],
    children: [siteDnaNode, appCoreNode, accountNode, ...dojoGroups, ...(localPreview?[...(site.previewVisual?.status==='owner-input'?[finalizeNode({id:'leaf-preview-visual-intent',label:'Requested colors',sublabel:site.previewVisual.requested.join(' · '),kind:'leaf',issues:[{id:'preview-visual-unresolved',severity:'warning',code:'PREVIEW_VISUAL_UNRESOLVED',message:'Requested colors need exact palette review; the provisional preview does not claim to match them.',fixLabel:'Review colors'}],children:[]})]:[]),finalizeNode({id:'leaf-local-preview-qualification',label:'Local preview qualification',sublabel:'Not a qualified website build',kind:'leaf',issues:[{id:'preview-build-unqualified',severity:'error',code:'LOCAL_PREVIEW_UNQUALIFIED',message:validLayout?'Rendered layout checks passed. Owner inputs, approved build, real services and independent release qualification are still required.':'Owner inputs and an independently qualified build are required before release.',fixLabel:'Review requirements'}],children:[]}),...(site.previewGraph??[]).filter(n=>['connection:booking','connection:payments','connection:checkout','connection:subscriptions','connection:sign-in','connection:account','connection:database'].includes(n.id)).map(n=>finalizeNode({id:'leaf-preview-'+n.id.replace(':','-'),label:n.id.slice('connection:'.length),sublabel:'Requested · not connected',kind:'leaf',issues:[{id:n.id+'-unqualified',severity:'error',code:'PREVIEW_CONNECTION_UNQUALIFIED',message:'This requested capability has not been installed or qualified.',fixLabel:'Review requirements'}],children:[]}))]:[]), ...topLevelPageNodes, ...(site.neoTechnique?[finalizeNode({id:'leaf-neo-hero-trace',label:'Original hero trace technique',sublabel:'Verified numeric worker and local rendered composition',kind:'leaf',pageId:site.neoTechnique.pageId,issues:validNeoTechnique(site.neoTechnique)&&pages.some(p=>p.id===site.neoTechnique?.pageId&&p.sections.includes('hero'))?[]:[{id:'neo-trace-invalid',severity:'error',code:'NEO_TECHNIQUE_INVALID',message:'Exact verified original technique or target is unavailable.',fixLabel:'Review technique'}],children:[]})]:[]), ...(motionNode?[motionNode]:[]), ...(videoNode?[videoNode]:[]), layoutNode],
  })

  const nodeMap: Record<string, DepNode> = {}
  const parentMap: Record<string, string | null> = {}
  let totalNodes = 0
  let okCount = 0

  const indexTree = (node: DepNode, parentId: string | null) => {
    totalNodes += 1
    if (node.status === 'ok') okCount += 1
    nodeMap[node.id] = node
    parentMap[node.id] = parentId
    for (const child of node.children) {
      indexTree(child, node.id)
    }
  }
  indexTree(root, null)

  return {
    root,
    nodeMap,
    parentMap,
    totalNodes,
    errorCount: root.errorCount,
    warningCount: root.warningCount,
    okCount,
    compiled: root.errorCount === 0,
  }
}

/**
 * Returns the full path from root down to the deepest failing node (error preferred over warning).
 */
export function findFailingLeafPath(
  root: DepNode,
  includeWarnings = false,
): string[] | null {
  const matches = (s: DepStatus) => s === 'error' || (includeWarnings && s === 'warning')
  if (!matches(root.status)) return null

  const path: string[] = [root.id]
  let current = root
  while (current.children.length > 0) {
    // Prefer child with errors first, then warnings
    const errChild = current.children.find(c => c.status === 'error')
    const warnChild = includeWarnings ? current.children.find(c => c.status === 'warning') : undefined
    const next = errChild ?? warnChild
    if (!next) break
    path.push(next.id)
    current = next
  }
  return path
}

/**
 * Deterministic single-node repair used by the dependency map leaf fixer and bottom-up auto-verifier.
 */
export function requiresOwnerInput(node: DepNode): boolean {
  return node.issues.some(issue => ['DOJO_OWNER_INPUT', 'SOCIAL_URL_REQUIRED', 'EMPTY_COPY', 'MISSING_MEDIA', 'INVALID_MEDIA_URL', 'EMPTY_PAGE', 'INVALID_PRICE', 'BRAND_KIT_INPUT', 'INVALID_ACCENT', 'ACCENT_CONTRAST', 'INVALID_COLOR', 'INVALID_BG', 'EMPTY_SLUG', 'DUPLICATE_SLUG'].includes(issue.code))
}

/** Only registered deterministic local scalar repairs; no facts, colors with unknown backgrounds,
 * URLs, routes, media, integrations or credentials are invented. Verify exact leaf and all static issues. */
export function fixDependencyNode(rawSite:Site,node:DepNode):{site:Site;summary:string}{
 const before=buildDependencyMap(rawSite),actual=before.nodeMap[node.id]
 const denied={site:rawSite,summary:'No independently verified local repair; owner input or verification required.'}
 if(actual&&actual.issues.length===1&&actual.issues[0].code==='DOJO_PAGE_MISSING'&&rawSite.dojoIntent){const requirement=actual.id.replace(/^leaf-dojo-/,'').replaceAll('--',':'),route=requestedPageRole(requirement);if(route){const candidate=appendRequestedPreviewPages(rawSite,rawSite.dojoIntent,{only:[route.id]});if(candidate!==rawSite&&hasRequestedPage(candidate,requirement)&&!buildDependencyMap(candidate).nodeMap[node.id]?.issues.some(i=>i.code==='DOJO_PAGE_MISSING'))return {site:candidate,summary:'Added the explicitly requested '+route.name+' layout. Owner content, browser geometry and release checks remain separate.'}}return denied}
 if(requiresOwnerInput(node)||actual&&requiresOwnerInput(actual))return {site:rawSite,summary:'Owner input required; no default or sample data applied.'}
 if(!actual||!actual.elementId||actual.accountRoute||actual.id===RESPONSIVE_LEAF_ID||requiresOwnerInput(actual))return denied
 const id=actual.elementId,style=rawSite.styles[id]
 if(!style||!actual.issues.length)return denied
 const next={...style},fixes:string[]=[]
 for(const issue of actual.issues){
   if(issue.code==='FONT_SIZE_BOUNDS'){
     const px=style.fontSize?.match(/^(\d+(?:\.\d+)?)px$/i)
     if(!px||!Number.isFinite(Number(px[1])))return denied
     next.fontSize=String(Math.max(10,Math.min(180,Number(px[1]))))+'px'
     fixes.push('Bound explicit font size to the registered range')
   }else if(issue.code==='CONTRAST_FAIL'||issue.code==='CONTRAST_LOW'){
     // Both explicit solid colors are required; no inferred background or imagery.
     if(!style.color||!style.backgroundColor||!isValidHex(style.color)||!isValidHex(style.backgroundColor))return denied
     const bg=style.backgroundColor,a=contrastRatio('#000000',bg),b=contrastRatio('#ffffff',bg)
     if(a===null||b===null||Math.max(a,b)<4.5)return denied
     next.color=a>=b?'#000000':'#ffffff'
     fixes.push('Verified explicit declared contrast at 4.5:1 or better')
   }else return denied
 }
 if(!fixes.length||JSON.stringify(style)===JSON.stringify(next))return denied
 const candidate={...rawSite,styles:{...rawSite.styles,[id]:next}},after=buildDependencyMap(candidate)
 if(after.nodeMap[node.id]?.issues.length!==0)return denied
 const oldIssues=new Set(Object.values(before.nodeMap).flatMap(n=>n.issues.map(i=>n.id+':'+i.id+':'+i.code)))
 if(Object.values(after.nodeMap).some(n=>n.issues.some(i=>!oldIssues.has(n.id+':'+i.id+':'+i.code))))return denied
 return {site:candidate,summary:fixes.join('; ')+'; static check passed, browser evidence remains separate.'}
}

export function canRequestOwnerAnswer(node:DepNode):boolean{
 return Boolean(node.issues.length&&!node.accountRoute&&node.id!==RESPONSIVE_LEAF_ID&&node.id!==DOJO_RUNTIME_NODE_ID&&node.kind!=='group'&&node.kind!=='site'&&node.issues.every(i=>['SOCIAL_URL_REQUIRED','EMPTY_COPY','MISSING_MEDIA','INVALID_MEDIA_URL','EMPTY_PAGE','INVALID_PRICE','BRAND_KIT_INPUT','INVALID_ACCENT','ACCENT_CONTRAST','INVALID_COLOR','INVALID_BG','CONTRAST_FAIL','CONTRAST_LOW','FONT_SIZE_BOUNDS','EMPTY_SLUG','DUPLICATE_SLUG'].includes(i.code)))
}

export function getNodeAncestors(parentMap: Record<string, string | null>, nodeId: string): string[] {
  const chain: string[] = []
  let cur: string | null = nodeId
  while (cur) {
    chain.unshift(cur)
    cur = parentMap[cur] ?? null
  }
  return chain
}

export function sectionLabelForNode(sec: SectionId): string {
  return sectionLabels[sec]
}

export type DepMapAssumption = {
  depNodeId: string
  question: string
  detail: string
  options: string[]
}

export type AutoCompileReport = {
  site: Site
  compiled: DependencyCompileResult
  fixesApplied: string[]
  fixedNodeIds: string[]
  assumptions: DepMapAssumption[]
  remainingErrorNodeId?: string
  remainingWarningNodeId?: string
}

export function buildAssumptionFromNode(node:DepNode):DepMapAssumption{
 return {depNodeId:node.id,question:'What should be used for '+node.label+'?',detail:(node.issues[0]?.message??'Exact input needed')+'. No placeholder or assumed value has been applied.',options:[]}
}

/**
 * Automatically compiles a candidate Site through the Dependency Map, descending
 * to any failing leaves, repairing them, and re-compiling bottom-up until clean.
 * Populates `assumptions` only when a Dependency Map fix or warning/error occurs.
 */
export function autoCompileSite(rawSite:Site,maxPasses=16):AutoCompileReport{
 let working=rawSite
 const fixesApplied:string[]=[],fixedNodeIds:string[]=[],attempted=new Set<string>()
 const source=buildDependencyMap(rawSite)
 for(const original of Object.values(source.nodeMap)){
   if(attempted.size>=Math.max(0,Math.min(16,maxPasses)))break
   if(!original.issues.length||original.id===RESPONSIVE_LEAF_ID||original.accountRoute||original.id===DOJO_RUNTIME_NODE_ID)continue
   const live=buildDependencyMap(working).nodeMap[original.id]
   if(!live?.issues.length||!live.issues.every(i=>['FONT_SIZE_BOUNDS','CONTRAST_FAIL','CONTRAST_LOW'].includes(i.code)))continue
   const signature=live.id+':'+live.issues.map(i=>i.id+':'+i.code).join(',')
   if(attempted.has(signature))continue
   attempted.add(signature)
   const result=fixDependencyNode(working,live)
   if(result.site===working)continue
   working=result.site;fixedNodeIds.push(live.id);fixesApplied.push(live.label+': '+result.summary)
 }
 const compiled=buildDependencyMap(working)
 const assumptions=Object.values(compiled.nodeMap).filter(canRequestOwnerAnswer).map(buildAssumptionFromNode)
 return {site:working,compiled,fixesApplied,fixedNodeIds,assumptions,remainingErrorNodeId:findFailingLeafPath(compiled.root,false)?.at(-1),remainingWarningNodeId:Object.values(compiled.nodeMap).find(n=>n.issues.some(i=>i.severity==='warning'))?.id}
}
