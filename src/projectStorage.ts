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

const STORAGE_KEY = 'ourstudio.projects.v1'
const ACTIVE_KEY = 'ourstudio.activeProject.v1'
const MAX_SAVED_VERSIONS = 12
const MAX_SAVED_MESSAGES = 30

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

function compactProjects(projects: ProjectRecord[]): ProjectRecord[] {
  return projects.map(proj => {
    const start = Math.max(0, proj.versions.length - MAX_SAVED_VERSIONS)
    const versions = proj.versions.slice(start)
    const adjustedCurrent = Math.max(0, Math.min(versions.length - 1, proj.current - start))
    const messages = proj.messages.slice(-MAX_SAVED_MESSAGES).map(msg => {
      if (!msg.abChoices) return msg
      return msg
    })
    return {
      ...proj,
      versions: versions.map((version, i) => i === adjustedCurrent && !version.elementGraph ? { ...version, elementGraph: elementGraphReference() } : version),
      current: adjustedCurrent,
      messages,
    }
  })
}

export function loadProjectsState(): { projects: ProjectRecord[]; activeId: string } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const savedActive = window.localStorage.getItem(ACTIVE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as ProjectRecord[]
      if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.versions?.length > 0) {
        const validActive = parsed.some(p => p.id === savedActive) ? savedActive! : parsed[0].id
        return { projects: parsed, activeId: validActive }
      }
    }
  } catch {
    // Corrupted or blocked storage — fall back to a fresh default project
  }
  const initial = createBlankProject()
  return { projects: [initial], activeId: initial.id }
}

export function saveProjectsState(projects: ProjectRecord[], activeId: string): boolean {
  try {
    const compacted = compactProjects(projects)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compacted))
    window.localStorage.setItem(ACTIVE_KEY, activeId)
    return true
  } catch {
    // Quota exceeded (e.g. large uploaded data-URL videos/images) — retry stripping heavy abChoices snapshots
    try {
      const slim = compactProjects(projects).map(proj => ({
        ...proj,
        messages: proj.messages.map(m => ({ ...m, abChoices: undefined })),
      }))
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slim))
      window.localStorage.setItem(ACTIVE_KEY, activeId)
      return true
    } catch {
      return false
    }
  }
}
