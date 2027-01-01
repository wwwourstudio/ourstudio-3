import {normalizeFooterSocialLinks,socialLeafId,socialPlatform,validSocialUrl} from '../footerSocial'
import {checkStyleIssues,checkTextLeaf} from './diagnostics'
import {finalizeNode} from './tree'
import type {DepNode} from './types'
import type {DependencyContext} from './context'

export function buildAppCore(ctx:DependencyContext):DepNode {
  const {site,pages,localPreview,ownerText,txt,slugCounts}=ctx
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

  return appCoreNode
}
