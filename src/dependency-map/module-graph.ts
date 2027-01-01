import type {SitePage} from '../builderData'
import {countModuleDependencies,normalizeModule} from '../site-modules/model'
import type {SiteModule} from '../site-modules/types'
import {isOwnerAuthoredBlog} from '../site-modules/owner-blog'
import {checkStyleIssues} from './diagnostics'
import type {DepNode} from './types'
import type {DependencyContext} from './context'
import {buildModuleDataChildren} from './module-data'

export function buildModuleSubtree(ctx:DependencyContext,page:SitePage,rawMod:SiteModule):DepNode[] {
  const {site,slugCounts}=ctx
  const mod = normalizeModule(rawMod)
  const prefix = `mod-${mod.id}`
  const owned = mod.ownedKeys
  const dataChildren=buildModuleDataChildren(ctx,page,mod,prefix)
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
      ? [{ id: `${mod.id}-empty-data`, severity: 'error', code: 'EMPTY_MODULE_DATA', message: `${mod.name} has no data records.`, fixLabel: isOwnerAuthoredBlog(site,mod)?'Write an article':'Restore default records' }]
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
