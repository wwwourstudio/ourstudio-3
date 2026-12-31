export type SystemWorkspaceView='preview'|'dependencies'|'todo'|'source'
export function systemWorkspaceHref(view:SystemWorkspaceView){return '/builder?system=ourstudio&view='+view}
export const SYSTEM_PREVIEW_HREF=systemWorkspaceHref('preview')
export const SYSTEM_GRAPH_HREF='/builder?system=ourstudio&view=dependencies'
export const SYSTEM_TODO_HREF='/builder?system=ourstudio&view=todo'
export function isSystemTodoLocation(location:Pick<Location,'pathname'|'search'>){const p=new URLSearchParams(location.search);return isSystemGraphLocation(location)&&p.get('view')==='todo'}
export function systemWorkspaceView(location:Pick<Location,'pathname'|'search'>):SystemWorkspaceView|null{const p=new URLSearchParams(location.search),view=p.get('view');return location.pathname.replace(/\/$/,'')==='/builder'&&p.get('system')==='ourstudio'&&['preview','dependencies','todo','source'].includes(view??'')&&!p.has('project')?view as SystemWorkspaceView:null}
export function isSystemGraphLocation(location:Pick<Location,'pathname'|'search'>){return systemWorkspaceView(location)!==null}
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

export function systemWorkspaceReturnState(ownerUid:string,projectId?:string){return {ourstudioSystemReturn:{ownerUid,projectId:projectId??null}}}
export function systemWorkspaceReturnProject(state:unknown,ownerUid:string):string|undefined{if(!state||typeof state!=='object')return;const entry=(state as {ourstudioSystemReturn?:unknown}).ourstudioSystemReturn;if(!entry||typeof entry!=='object')return;const {ownerUid:owner,projectId}=entry as {ownerUid?:unknown;projectId?:unknown};return owner===ownerUid&&typeof projectId==='string'&&projectId.length>0&&projectId.length<=256?projectId:undefined}
