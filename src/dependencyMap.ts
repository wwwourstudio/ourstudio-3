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

export type DepNode = {
  id: string
  label: string
  sublabel: string
  kind: DepNodeKind
  elementId?: string
  pageId?: string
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

export function buildDependencyMap(rawSite: Site): DependencyCompileResult {
  const site = normalizeSite(rawSite)
  const pages = site.pages ?? []
  const txt = (id: string, fallback: string) => site.textOverrides[id] ?? fallback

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
        sublabel: site.logo ? (site.logo.kind === 'upload' ? 'Uploaded logo' : 'Custom wordmark') : 'Default Northline',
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
        children: [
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
        ],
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

  // Pages group node
  const pagesGroupNode: DepNode = {
    id: 'group-pages',
    label: 'Site Pages',
    sublabel: `${pages.length} ${pages.length === 1 ? 'page' : 'pages'}`,
    kind: 'group',
    status: 'ok',
    ownStatus: 'ok',
    issues: [],
    issueCount: 0,
    errorCount: 0,
    warningCount: 0,
    children: pages.map(page => ({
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
    })),
  }

  // Footer group node
  const footerNode: DepNode = {
    id: 'group-footer',
    label: 'Footer',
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
        issues: checkTextLeaf('footer-tagline', 'Footer tagline', txt('footer-tagline', 'Small groups. Wild places.'), false),
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
    ],
  }

  const root = finalizeNode({
    id: 'site-root',
    label: txt('brand', 'Northline Site'),
    sublabel: `${pages.length} pages · ${pages.reduce((s, p) => s + p.sections.length, 0)} sections`,
    kind: 'site',
    issues: [],
    children: [brandGroupNode, headerNode, pagesGroupNode, footerNode],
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
export function fixDependencyNode(rawSite: Site, node: DepNode): { site: Site; summary: string } {
  const site = normalizeSite(rawSite)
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
    } else if (issue.code === 'EMPTY_COPY' && node.elementId) {
      const el = node.elementId
      if (el === 'hero-title') {
        nextTitle = 'Go where you\nfeel alive.'
        delete nextText[el]
      } else if (el === 'hero-subtitle') {
        nextSubtitle = 'Small-group adventures to wild places, led by people who know them best.'
        delete nextText[el]
      } else {
        delete nextText[el]
      }
      fixes.push(`Restored default copy for ${node.label}`)
    } else if ((issue.code === 'MISSING_MEDIA' || issue.code === 'INVALID_MEDIA_URL') && node.elementId) {
      delete nextMedia[node.elementId]
      fixes.push(`Restored bundled media on ${node.label}`)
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
    } else if (issue.code === 'EMPTY_PAGE' && node.pageId) {
      nextPages = nextPages.map(p => (p.id === node.pageId && p.sections.length === 0 ? { ...p, sections: ['hero' as SectionId] } : p))
      fixes.push('Added Hero section to empty page')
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
    summary: fixes.join(', ') || `Verified ${node.label}`,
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
    if (!leaf || leaf.issues.length === 0) {
      if (leaf && !seenAssumptionNodes.has(leaf.id) && (compiled.errorCount > 0 || compiled.warningCount > 0)) {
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
    if (remNode) assumptions.push(buildAssumptionFromNode(remNode))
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

