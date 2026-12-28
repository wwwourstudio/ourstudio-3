import {deriveBrandKit} from './brandKit'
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
}

export type DepNode = {
  id: string
  label: string
  sublabel: string
  kind: DepNodeKind
  elementId?: string
  pageId?: string
  accountRoute?: AccountViewId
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
  const txt = (id: string, fallback: string) => site.textOverrides[id] ?? (site.sourceKind === 'axiom.local-text-site.v1' ? id==='hero-title'?site.title:id==='hero-subtitle'?site.subtitle:'' : fallback)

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
        sublabel: site.logo ? (site.logo.kind === 'upload' ? 'Uploaded logo' : 'Custom wordmark') : site.sourceKind === 'axiom.local-text-site.v1' ? 'Approved wordmark' : 'Default Northline',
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
    const scope = `${page.id}-${sec}`
    if (sec === 'hero') {
      return {
        id: `sec-${scope}`,
        label: 'Hero Section',
        sublabel: `${site.heroOrder.length} ordered blocks`,
        kind: 'section',
        elementId: 'section-hero',
        pageId: page.id,
        status: 'ok',
        ownStatus: 'ok',
        issues: checkStyleIssues('section-hero', site.styles['section-hero'], '#202e29'),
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
              ...checkStyleIssues('hero-kicker', site.styles['hero-kicker'], '#202e29'),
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
              ...checkStyleIssues('hero-title', site.styles['hero-title'], '#202e29'),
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
              ...checkStyleIssues('hero-subtitle', site.styles['hero-subtitle'], '#202e29'),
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
            ],
            issueCount: 0,
            errorCount: 0,
            warningCount: 0,
            children: [],
          },
        ] as DepNode[]).filter(node => site.sourceKind !== 'axiom.local-text-site.v1' || (node.elementId === 'hero-img' ? Boolean(site.mediaOverrides['hero-img']?.src) : site.heroOrder.some(part => node.elementId === 'hero-' + part))),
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
        sublabel: `${site.journeys.length} trip cards`,
        kind: 'section',
        elementId: 'section-journeys',
        pageId: page.id,
        status: 'ok',
        ownStatus: 'ok',
        issues: [
          ...(site.journeys.length === 0 ? [{
            id: `journeys-empty-${page.id}`,
            severity: 'error' as const,
            code: 'EMPTY_CARDS',
            message: 'Journeys section has no trip cards.',
            fixLabel: 'Add default journey card',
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
            issues: checkTextLeaf('about-body', 'Story body', txt('about-body', 'Northline brings curious people together for small-group journeys led by local guides.')),
            issueCount: 0,
            errorCount: 0,
            warningCount: 0,
            children: [],
          },
        ],
      }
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
            ...checkMediaLeaf(site, `${pid}-img`, `${post.title} cover`),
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
      blog: ['Articles Index & Filter', 'Article Reader View', 'Authors & Tags', 'Subscribe Form'],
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
        ? [{ id: `${mod.id}-empty-data`, severity: 'error', code: 'EMPTY_MODULE_DATA', message: `${mod.name} has no data records.`, fixLabel: 'Restore default records' }]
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
        issues: checkTextLeaf('footer-tagline', 'Footer tagline', txt('footer-tagline', 'Small groups. Wild places.'), site.sourceKind === 'axiom.local-text-site.v1'),
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
    ],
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

  // Shared App Core node (direct sibling of every top-level page)
  const appCoreNode: DepNode = {
    id: 'group-app-core',
    label: 'App Core',
    sublabel: 'Theme · Nav · Footer · Routes',
    kind: 'group',
    status: 'ok',
    ownStatus: 'ok',
    issues: [],
    issueCount: 0,
    errorCount: 0,
    warningCount: 0,
    children: [brandGroupNode, headerNode, footerNode, routeRegistryNode],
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
      children: page.sections.map(sec => buildSectionNode(page, sec)),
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
    acctSignedIn && acctCloudStatus === 'error'
      ? [
          {
            id: 'acct-cloud-sync-err',
            severity: 'warning',
            code: 'CLOUD_SYNC_ERROR',
            message: 'Cloud project sync reported an error. Check your account verification or connection.',
            fixLabel: 'Open Account settings',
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
  const root = finalizeNode({
    id: 'site-root',
    label: txt('brand', 'Northline Site'),
    sublabel: `App Core · Account & Auth · ${pages.length} page${pages.length === 1 ? '' : 's'}${moduleCount > 0 ? ` · ${moduleCount} module${moduleCount === 1 ? '' : 's'}` : ''}`,
    kind: 'site',
    issues: [],
    children: [appCoreNode, accountNode, ...topLevelPageNodes, layoutNode],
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
  return node.issues.some(issue => ['EMPTY_COPY', 'MISSING_MEDIA', 'INVALID_MEDIA_URL', 'EMPTY_PAGE', 'INVALID_PRICE', 'BRAND_KIT_INPUT'].includes(issue.code))
}

export function fixDependencyNode(rawSite: Site, node: DepNode): { site: Site; summary: string } {
  if (requiresOwnerInput(node)) return { site: rawSite, summary: 'Owner input required; no default or sample data applied' }
  const site = normalizeSite(rawSite)
  if (node.id === RESPONSIVE_LEAF_ID) return { site, summary: 'Responsive browser evidence required; no unverified fix applied' }
  if (site.sourceKind === 'axiom.local-text-site.v1') return {site,summary:'Requires exact approved graph-backed input; no default copy or stock media substituted.'}
  const nextStyles = { ...site.styles }
  const nextText = { ...site.textOverrides }
  const nextMedia = { ...site.mediaOverrides }
  let nextAccent = site.accent
  let nextTitle = site.title
  let nextSubtitle = site.subtitle
  let nextPages = (site.pages ?? []).map(p => ({ ...p, sections: [...p.sections] }))
  const fixes: string[] = []

  for (const issue of node.issues) {
    if (issue.code === 'INVALID_ACCENT') {
      nextAccent = '#e6f66a'
      fixes.push('Reset accent to #e6f66a')
    } else if (issue.code === 'ACCENT_CONTRAST') {
      nextAccent = '#e6f66a'
      fixes.push('Tuned accent contrast')
    } else if (issue.code === 'INVALID_COLOR' && node.elementId) {
      const s = { ...(nextStyles[node.elementId] ?? {}) }
      delete s.color
      nextStyles[node.elementId] = s
      fixes.push('Removed invalid color')
    } else if (issue.code === 'INVALID_BG' && node.elementId) {
      const s = { ...(nextStyles[node.elementId] ?? {}) }
      delete s.backgroundColor
      nextStyles[node.elementId] = s
      fixes.push('Removed invalid background')
    } else if ((issue.code === 'CONTRAST_FAIL' || issue.code === 'CONTRAST_LOW') && node.elementId) {
      const s = { ...(nextStyles[node.elementId] ?? {}) }
      const bg = s.backgroundColor || (node.elementId.startsWith('hero') ? '#202e29' : node.elementId.includes('header') || node.elementId.includes('footer') || node.elementId.startsWith('nav-') ? '#151a16' : '#f3f3eb')
      s.color = getReadableTextColor(bg)
      nextStyles[node.elementId] = s
      fixes.push(`Set readable text color ${s.color}`)
    } else if (issue.code === 'FONT_SIZE_BOUNDS' && node.elementId) {
      const s = { ...(nextStyles[node.elementId] ?? {}) }
      const pxMatch = s.fontSize?.match(/^(\d+(?:\.\d+)?)px$/i)
      if (pxMatch) {
        const clamped = Math.max(12, Math.min(96, Math.round(Number(pxMatch[1]))))
        s.fontSize = `${clamped}px`
        nextStyles[node.elementId] = s
        fixes.push(`Clamped font size to ${clamped}px`)
      }
    } else if (issue.code === 'EMPTY_SLUG' && node.pageId) {
      nextPages = nextPages.map(p => (p.id === node.pageId ? { ...p, slug: p.id.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'page' } : p))
      fixes.push('Generated valid page slug')
    } else if (issue.code === 'DUPLICATE_SLUG' && node.pageId) {
      const used = new Set<string>()
      nextPages = nextPages.map(p => {
        let slug = p.slug
        let suffix = 2
        while (used.has(slug)) {
          slug = `${p.slug}-${suffix++}`
        }
        used.add(slug)
        return { ...p, slug }
      })
      fixes.push('Deduplicated page slugs')
    }
  }

  return {
    site: {
      ...site,
      title: nextTitle,
      subtitle: nextSubtitle,
      accent: nextAccent,
      pages: nextPages,
      textOverrides: nextText,
      styles: nextStyles,
      mediaOverrides: nextMedia,
    },
    summary: fixes.join(', ') || `No deterministic repair available for ${node.label}`,
  }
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

function buildAssumptionFromNode(node: DepNode, summary?: string): DepMapAssumption {
  const firstIssue = node.issues[0]
  const rawMsg = firstIssue?.message ?? summary ?? `${node.label} needed an automatic default.`
  const detail = summary ? `${rawMsg} Auto-applied: ${summary}.` : rawMsg
  if (requiresOwnerInput(node)) return { depNodeId: node.id, question: `What should be used for ${node.label}?`, detail: `${rawMsg} No placeholder applied.`, options: [] }

  if (/contrast/i.test(rawMsg)) {
    return {
      depNodeId: node.id,
      question: `Adjust contrast assumed on ${node.label}?`,
      detail,
      options: ['Keep auto-fix', 'Use dark text', 'Use light text'],
    }
  }
  if (/color|background|accent/i.test(rawMsg)) {
    return {
      depNodeId: node.id,
      question: `Keep fallback color assumed for ${node.label}?`,
      detail,
      options: ['Keep auto-fix', 'Match site accent', 'Revert to original'],
    }
  }
  if (/media|url|source|image/i.test(rawMsg)) {
    return {
      depNodeId: node.id,
      question: `Replace fallback media assumed for ${node.label}?`,
      detail,
      options: ['Keep auto-fix', 'Generate new image'],
    }
  }
  if (/empty|cannot render|no trip cards|no sections/i.test(rawMsg)) {
    return {
      depNodeId: node.id,
      question: `Keep placeholder content assumed for ${node.label}?`,
      detail,
      options: ['Keep auto-fix', 'Write sharper copy'],
    }
  }
  if (/slug/i.test(rawMsg)) {
    return {
      depNodeId: node.id,
      question: `Confirm page slug assumed for ${node.label}?`,
      detail,
      options: ['Keep auto-fix', 'Rename page slug'],
    }
  }
  if (/font size/i.test(rawMsg)) {
    return {
      depNodeId: node.id,
      question: `Confirm adjusted text size on ${node.label}?`,
      detail,
      options: ['Keep auto-fix', 'Reset size'],
    }
  }
  return {
    depNodeId: node.id,
    question: `Confirm assumption made on ${node.label}?`,
    detail,
    options: ['Keep auto-fix', 'Let AI refine it'],
  }
}

/**
 * Automatically compiles a candidate Site through the Dependency Map, descending
 * to any failing leaves, repairing them, and re-compiling bottom-up until clean.
 * Populates `assumptions` only when a Dependency Map fix or warning/error occurs.
 */
export function autoCompileSite(rawSite: Site, maxPasses = 16): AutoCompileReport {
  let working = normalizeSite(rawSite)
  if (working.sourceKind === 'axiom.local-text-site.v1') {
    const compiled = buildDependencyMap(working)
    const error = findFailingLeafPath(compiled.root, false), warning = findFailingLeafPath(compiled.root, true)
    return {site:working,compiled,fixesApplied:[],fixedNodeIds:[],assumptions:[],remainingErrorNodeId:error?.at(-1),remainingWarningNodeId:warning?.at(-1)}
  }
  const fixesApplied: string[] = []
  const fixedNodeIds: string[] = []
  const assumptions: DepMapAssumption[] = []
  const seenAssumptionNodes = new Set<string>()

  for (let pass = 0; pass < maxPasses; pass += 1) {
    const compiled = buildDependencyMap(working)
    const failPath = findFailingLeafPath(compiled.root, true)
    if (!failPath) {
      return {
        site: working,
        compiled,
        fixesApplied,
        fixedNodeIds,
        assumptions,
      }
    }
    const leafId = failPath[failPath.length - 1]
    const leaf = compiled.nodeMap[leafId]
    if (!leaf || leaf.issues.length === 0 || leaf.id === RESPONSIVE_LEAF_ID || requiresOwnerInput(leaf)) {
      if (leaf && leaf.id !== RESPONSIVE_LEAF_ID && !seenAssumptionNodes.has(leaf.id) && (compiled.errorCount > 0 || compiled.warningCount > 0)) {
        seenAssumptionNodes.add(leaf.id)
        assumptions.push(buildAssumptionFromNode(leaf))
      }
      return {
        site: working,
        compiled,
        fixesApplied,
        fixedNodeIds,
        assumptions,
        remainingErrorNodeId: compiled.errorCount > 0 ? leafId : undefined,
        remainingWarningNodeId: compiled.warningCount > 0 ? leafId : undefined,
      }
    }
    const { site: repaired, summary } = fixDependencyNode(working, leaf)
    working = repaired
    fixesApplied.push(`${leaf.label}: ${summary}`)
    fixedNodeIds.push(leaf.id)
    if (!seenAssumptionNodes.has(leaf.id)) {
      seenAssumptionNodes.add(leaf.id)
      assumptions.push(buildAssumptionFromNode(leaf, summary))
    }
  }

  const finalCompiled = buildDependencyMap(working)
  const errPath = findFailingLeafPath(finalCompiled.root, false)
  const warnPath = findFailingLeafPath(finalCompiled.root, true)
  const remainingId = errPath ? errPath[errPath.length - 1] : warnPath ? warnPath[warnPath.length - 1] : undefined
  if (remainingId && !seenAssumptionNodes.has(remainingId)) {
    const remNode = finalCompiled.nodeMap[remainingId]
    if (remNode && remNode.id !== RESPONSIVE_LEAF_ID) assumptions.push(buildAssumptionFromNode(remNode))
  }
  return {
    site: working,
    compiled: finalCompiled,
    fixesApplied,
    fixedNodeIds,
    assumptions,
    remainingErrorNodeId: errPath ? errPath[errPath.length - 1] : undefined,
    remainingWarningNodeId: warnPath ? warnPath[warnPath.length - 1] : undefined,
  }
}

