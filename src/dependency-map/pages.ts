import {componentInstances,validComponentPlacement} from '../dojoComponentGraph'
import {countModuleDependencies} from '../site-modules/model'
import {buildSectionNode} from './sections'
import {buildModuleSubtree} from './module-graph'
import type {DepNode,DepIssue} from './types'
import type {DependencyContext} from './context'

export function buildTopLevelPages(ctx:DependencyContext):DepNode[] {
  const {site,pages}=ctx
  const modulesById = new Map((site.modules ?? []).map(m => [m.id, m]))

  // Top-level pages directly beneath root (NO intermediate "Site Pages" wrapper)
  const topLevelPageNodes: DepNode[] = pages.map(page => {
    const ownedModule = page.moduleId ? modulesById.get(page.moduleId) : undefined
    if (ownedModule) {
      const modChildren = buildModuleSubtree(ctx,page, ownedModule)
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
      children: [...page.sections.map(sec => buildSectionNode(ctx,page, sec)),...(site.generatedComponents??[]).filter(p=>validComponentPlacement(p)&&p.pageId===page.id).map(p=>{
        type Instance=ReturnType<typeof componentInstances>
        function leaf(n:Instance):DepNode{const children=n.children.map(leaf),issues:DepIssue[]=n.leaf.tag==='button'?[{id:n.id+'-behavior',severity:'warning',code:'COMPONENT_BEHAVIOR_PENDING',message:'Button behavior has not been connected to an authorized capability.',fixLabel:'Review behavior'}]:[];return {id:n.id,label:n.leaf.id,sublabel:'Reusable component leaf · '+n.leaf.tag,kind:children.length?'group':'leaf',elementId:n.id,pageId:page.id,status:issues.length?'warning':'ok',ownStatus:issues.length?'warning':'ok',issues,issueCount:issues.length,errorCount:0,warningCount:issues.length,children}}
        const root=leaf(componentInstances(p));return {...root,label:p.graph.component,sublabel:'Neo-generated reusable component graph'}
      })],
    }
  })
  return topLevelPageNodes
}
