import {PRIVATE_MAX_VERSIONS,PRIVATE_MAX_MESSAGES} from './privateProjectLimits.ts'
import { original, type Message, type Site, type Version } from './builderData'
import { elementGraphReference } from './elementGraph'

export type ProjectRecord = {
  id: string
  name: string
  updatedAt: string
  versions: Version[]
  current: number
  messages: Message[]
  initialPrompt?: string
  /** Local initial chat has not handed off to the editor yet. */
  homePlanning?: boolean
  /** Exact last acknowledged private cloud manifest, never imported from a backup. */
  cloudRevision?: string
}

/** A neutral, non-renderable planning seed: no copied customer or sample facts. */
export function createBlankProject(name = 'Untitled project', initialPrompt?: string): ProjectRecord {
  const project = createDefaultProject(name, {
    title: '', subtitle: '', accent: '#ffffff', compact: false, about: false,
    sections: [], heroOrder: [], journeys: [], pricing: [], testimonials: [], faq: [],
    pages: [{ id: 'home', name: 'Home', slug: 'home', sections: [] }],
    activePageId: 'home', textOverrides: {}, styles: {}, mediaOverrides: {}, linkOverrides: {},
    modules: [], buildPhase: 'awaiting-clarification',
  })
  return { ...project, versions: [{ ...project.versions[0], label: 'Planning — no website built' }], initialPrompt }
}

export function isEmptyPlanningProject(project: ProjectRecord): boolean {
  return project.name === 'Untitled project' && project.versions.length === 1 &&
    project.versions[0]?.site.buildPhase === 'awaiting-clarification' &&
    project.messages.length === 0 && !project.initialPrompt
}

// v1 may contain historically mixed account data; leave it untouched and never auto-load.
export const GUEST_STORAGE_KEY = 'ourstudio.guest.projects.v2'
export const GUEST_ACTIVE_KEY = 'ourstudio.guest.activeProject.v2'

export function createDefaultProject(name = 'Northline', seedSite: Site = original): ProjectRecord {
  const now = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
  return {
    id: `proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    updatedAt: now,
    versions: [{ site: seedSite, label: 'Initial website', time: now, elementGraph: elementGraphReference() }],
    current: 0,
    messages: [],
  }
}

export function loadProjectsState(): { projects: ProjectRecord[]; activeId: string; inventoryUnavailable?: true } {
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY)
    const savedActive = window.localStorage.getItem(GUEST_ACTIVE_KEY)
    if (raw !== null) {
      const parsed = JSON.parse(raw) as ProjectRecord[]
      if (Array.isArray(parsed) && parsed.length === 0) return freshProjectsState()
      if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(p=>typeof p?.id==='string'&&typeof p.name==='string'&&Array.isArray(p.versions)&&p.versions.length>0&&Array.isArray(p.messages))) {
        const validActive = parsed.some(p => p.id === savedActive) ? savedActive! : parsed[0].id
        return { projects: parsed, activeId: validActive }
      }
      return {...freshProjectsState(),inventoryUnavailable:true}
    }
  } catch {
    // A read failure is not evidence that the inventory is empty.
    return {...freshProjectsState(),inventoryUnavailable:true}
  }
  return freshProjectsState()
}

export function freshProjectsState(): { projects: ProjectRecord[]; activeId: string } {
  const project = createBlankProject()
  return { projects: [project], activeId: project.id }
}

/** Private backup is explicit user-controlled transfer; no automatic account upload. */
export function exportProjectBackup(project: ProjectRecord): string {
  return JSON.stringify({ format: 'ourstudio-private-project-v1', project })
}

export function importProjectBackup(text: string, ownerScope = 'local-editor'): ProjectRecord {
  if (text.length > 20_000_000) throw new Error('Project backup exceeds the import size limit.')
  const wrapper = JSON.parse(text) as {format?: string; project?: ProjectRecord}
  const p = wrapper.project
  if (wrapper.format !== 'ourstudio-private-project-v1' || !p || typeof p.name !== 'string' ||
    !Array.isArray(p.versions) || !p.versions.length || p.versions.length>PRIVATE_MAX_VERSIONS ||
    !Array.isArray(p.messages) || p.messages.length>PRIVATE_MAX_MESSAGES || !Number.isSafeInteger(p.current) ||
    p.current < 0 || p.current >= p.versions.length || p.versions.some(v =>
      !v || typeof v.label !== 'string' || !v.site || typeof v.site.title !== 'string' ||
      !Array.isArray(v.site.sections) || !Array.isArray(v.site.journeys) ||
      !v.site.textOverrides || !v.site.styles || !v.site.mediaOverrides) ||
    p.messages.some(m=>!m || typeof m.prompt !== 'string' || typeof m.reply !== 'string')) {
      throw new Error('Invalid or unsupported private project backup.')
  }
  // A file cannot claim the former owner, ID or published state. The explicitly imported
  // private preview metadata is rebound to this fresh workspace; it cannot authorize release.
  const id=createBlankProject().id
  const versions=p.versions.map(v=>{
    const b=v.capabilityBindings
    if(b && (b.schema!==1 || !Array.isArray(b.active) || !Array.isArray(b.archive) || b.active.some(item=>!item || typeof item.id!=='string' || !['store@1','booking@1','contact@1'].includes(item.recipe)) || b.archive.some(item=>!item?.binding || typeof item.binding.id!=='string' || !['store@1','booking@1','contact@1'].includes(item.binding.recipe)))) throw new Error('Invalid capability archive in private backup.')
    return {site:v.site,label:v.label,time:v.time,elementGraph:elementGraphReference(),...(b?{capabilityBindings:{schema:1 as const,projectId:id,ownerScope,active:b.active,archive:b.archive}}:{})}
  })
  return { id, name: p.name.slice(0,100), updatedAt: new Date().toISOString(),
    versions, current:p.current,
    messages:p.messages, initialPrompt:typeof p.initialPrompt==='string'?p.initialPrompt:undefined, homePlanning:false }
}

/** Guest-only caller. Never silently prune or rewrite snapshots when quota is exceeded. */
export function saveProjectsState(projects: ProjectRecord[], activeId: string): boolean {
  try {
    const withRecipe=projects.map(p=>({...p,versions:p.versions.map((v,i)=>i===p.current&&!v.elementGraph?{...v,elementGraph:elementGraphReference()}:v)}))
    window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(withRecipe))
    window.localStorage.setItem(GUEST_ACTIVE_KEY, activeId)
    return true
  } catch {
    return false
  }
}
