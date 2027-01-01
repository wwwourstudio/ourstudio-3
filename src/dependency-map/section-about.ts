import type {SitePage} from '../builderData'
import {checkTextLeaf,checkStyleIssues,checkMediaLeaf} from './diagnostics'
import {finalizeNode} from './tree'
import {dependencySectionContext,type DependencyContext} from './context'
import type {DepNode,DepIssue} from './types'

export function buildAboutSection(ctx:DependencyContext,page:SitePage):DepNode {
  const {site,localPreview}=ctx
  const {txt,scope}=dependencySectionContext(ctx,page,'about')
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
