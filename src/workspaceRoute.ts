export const SYSTEM_GRAPH_HREF='/builder?system=ourstudio&view=dependencies'
export function isSystemGraphLocation(location:Pick<Location,'pathname'|'search'>){const p=new URLSearchParams(location.search);return location.pathname.replace(/\/$/,'')==='/builder'&&p.get('system')==='ourstudio'&&p.get('view')==='dependencies'&&!p.has('project')}
/** Navigation contains project identity only, never the private build prompt. */
export function readWorkspaceLocation(location: Pick<Location, 'pathname' | 'search'>) {
  if(isSystemGraphLocation(location))return {view:'home' as const,projectId:null}
  const params = new URLSearchParams(location.search)
  return location.pathname.replace(/\/$/, '') === '/builder'
    ? { view: 'builder' as const, projectId: params.get('project') }
    : { view: 'home' as const, projectId: null }
}

export function workspaceHref(projectId?: string) {
  return projectId
    ? '/builder?' + new URLSearchParams({ project: projectId }).toString()
    : '/'
}
