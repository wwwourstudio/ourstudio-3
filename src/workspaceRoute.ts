import {isEmptyPlanningProject,type ProjectRecord} from './projectStorage'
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

/** Resolve only actual drafts, including unfinished briefs and unsent answers.
 * Empty neutral placeholders are not editable websites. An explicit stale ID
 * never silently opens a different project. Call only after inventory is known. */
export function workspaceRouteProject(projects:readonly ProjectRecord[],requested:string|null,activeId:string):ProjectRecord|undefined{
 const available=projects.filter(p=>!isEmptyPlanningProject(p))
 return requested!==null?available.find(p=>p.id===requested):available.find(p=>p.id===activeId)??available[0]
}

/** Owner hydration has already completed its verified inventory read. Never
 * rewrite a protected location or declare an unavailable inventory empty. */
export function hydratedWorkspaceRoute(projects:readonly ProjectRecord[],activeId:string,ownerUid:string,location:Pick<Location,'pathname'|'search'>,historyState:unknown,localReadable:boolean,cloudConfirmed:boolean){
 const route=readWorkspaceLocation(location),systemLocation=isSystemGraphLocation(location)
 const preferred=systemLocation?systemWorkspaceReturnProject(historyState,ownerUid):route.projectId
 const routeProject=workspaceRouteProject(projects,preferred??null,activeId)
 const chosen=routeProject??workspaceRouteProject(projects,null,activeId)??projects[0]
 if(!chosen)throw Error('No workspace storage.')
 if(!localReadable&&isEmptyPlanningProject(chosen)&&!systemLocation)throw Error('Local recovery unavailable. Export a private backup before closing.')
 const redirect=route.view==='builder'&&!systemLocation?(routeProject?.id??(cloudConfirmed&&localReadable?null:undefined)):undefined
 return {chosen,redirect,profileProjectId:isEmptyPlanningProject(chosen)?undefined:chosen.id}
}
