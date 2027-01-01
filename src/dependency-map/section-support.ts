import type {SitePage,SectionId} from '../builderData'
import {checkTextLeaf,checkStyleIssues,checkMediaLeaf} from './diagnostics'
import {finalizeNode} from './tree'
import {dependencySectionContext,type DependencyContext} from './context'
import type {DepNode,DepIssue} from './types'
import {defaultFaq,defaultPricing,defaultTestimonials} from '../builderData'

export function buildContactSection(ctx:DependencyContext,page:SitePage):DepNode {
  const {site,localPreview}=ctx
  const {txt,scope}=dependencySectionContext(ctx,page,'contact')
  return finalizeNode({
    id:`sec-${scope}`,label:'Contact Section',sublabel:'Public contact details',kind:'section',pageId:page.id,elementId:'section-contact',
    issues:checkStyleIssues('section-contact',site.styles['section-contact'],'#f3f3eb'),
    children:[
      finalizeNode({id:`leaf-${scope}-title`,label:'Contact Heading',sublabel:txt('contact-title','Contact'),kind:'leaf',pageId:page.id,elementId:'contact-title',issues:checkTextLeaf('contact-title','Contact heading',txt('contact-title','Contact')),children:[]}),
      finalizeNode({id:`leaf-${scope}-body`,label:'Public Contact Details',sublabel:txt('contact-body','').slice(0,34),kind:'leaf',pageId:page.id,elementId:'contact-body',issues:localPreview&&Boolean(site.previewComposition)&&!txt('contact-body','')?[{id:'contact-owner-input',severity:'warning',code:'OWNER_CONTACT_PENDING',message:'The contact page is rendered; the owner’s public inquiry method is still needed.',fixLabel:'Add public contact details'}]:checkTextLeaf('contact-body','Public contact details',txt('contact-body','')),children:[]}),
    ],
  })
}

export function buildPricingSection(ctx:DependencyContext,page:SitePage):DepNode {
  const {site}=ctx
  const {txt,scope}=dependencySectionContext(ctx,page,'pricing')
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

export function buildTestimonialsSection(ctx:DependencyContext,page:SitePage):DepNode {
  const {site}=ctx
  const {txt,scope}=dependencySectionContext(ctx,page,'testimonials')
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

export function buildFaqSection(ctx:DependencyContext,page:SitePage,sec:SectionId):DepNode {
  const {site}=ctx
  const {txt,scope}=dependencySectionContext(ctx,page,sec)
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
