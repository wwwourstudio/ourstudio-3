import type {SitePage} from '../builderData'
import {checkTextLeaf,checkStyleIssues,checkMediaLeaf} from './diagnostics'
import {finalizeNode} from './tree'
import {dependencySectionContext,type DependencyContext} from './context'
import type {DepNode,DepIssue} from './types'

export function buildJourneysSection(ctx:DependencyContext,page:SitePage):DepNode {
  const {site,populatedDraftGrid}=ctx
  const {txt,scope}=dependencySectionContext(ctx,page,'journeys')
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
