/** Navigation contains project identity only, never the private build prompt. */
export function readWorkspaceLocation(location: Pick<Location, 'pathname' | 'search'>) {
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
