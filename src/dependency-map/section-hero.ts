import type {SitePage} from '../builderData'
import {checkTextLeaf,checkStyleIssues,checkMediaLeaf} from './diagnostics'
import {finalizeNode} from './tree'
import {dependencySectionContext,type DependencyContext} from './context'
import type {DepNode,DepIssue} from './types'
import {automaticPreviewHero,inheritedPreviewHeroText,previewHeroContrastFailures} from '../previewHeroRoles'

export function buildHeroSection(ctx:DependencyContext,page:SitePage):DepNode {
  const {site,ownerText}=ctx
  const {txt,scope}=dependencySectionContext(ctx,page,'hero')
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
