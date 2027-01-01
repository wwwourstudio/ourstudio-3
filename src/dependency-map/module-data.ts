import type {SitePage} from '../builderData'
import type {SiteModule} from '../site-modules/types'
import type {DepNode,DepIssue} from './types'
import type {DependencyContext} from './context'
import {isOwnerAuthoredBlog} from '../site-modules/owner-blog'
import {checkTextLeaf,checkStyleIssues,checkMediaLeaf} from './diagnostics'

export function buildModuleDataChildren(ctx:DependencyContext,page:SitePage,mod:SiteModule,prefix:string):DepNode[] {
  const {site,txt}=ctx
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
          ...(isOwnerAuthoredBlog(site,mod)&&!site.mediaOverrides[`${pid}-img`]?[]:checkMediaLeaf(site, `${pid}-img`, `${post.title} cover`)),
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
  return dataChildren
}
