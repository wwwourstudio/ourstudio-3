import type { ProjectRecord } from './projectStorage'
import { readSavedTimeline } from './dependencyTimeline'
import { capabilityReleaseBlockers } from './capabilityInstallFlow'

export const HOME_MEDIA_TYPES = ['image/png','image/jpeg','image/webp','image/gif','video/mp4','video/webm','video/ogg'] as const
export const HOME_MEDIA_ACCEPT = HOME_MEDIA_TYPES.join(',')
export const HOME_MEDIA_LIMIT = 10 * 1024 * 1024

export function validateHomeAttachment(file: Pick<File,'name'|'type'|'size'>): string | null {
  if (!HOME_MEDIA_TYPES.some(type=>type===file.type)) return 'Choose a PNG, JPEG, WebP, GIF, MP4, WebM or Ogg video.'
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > HOME_MEDIA_LIMIT) return 'Choose a nonempty file up to 10 MB.'
  return null
}

export type HomeSuggestion = { label: string; prompt: string; kind: 'prompt' | 'resume' }
export function homeSuggestions(project?: ProjectRecord): HomeSuggestion[] {
  if (!project) return []
  const version = project.versions[project.current]
  if (!version) return []
  const last = project.messages.at(-1)
  const timeline = readSavedTimeline(last?.dependencyTimeline)
  if (version.site.buildPhase === 'awaiting-clarification') {
    if (last?.clarifyingQuestions?.length && !last.clarifySubmitted) return [{label:'Answer required details',prompt:'',kind:'resume'}]
    if (last?.localBuildPlan && !last.localBuildReceipt || timeline?.state === 'plan-ready') return [{label:'Review the saved plan',prompt:'',kind:'resume'}]
    return [{label:'Resume the original request',prompt:'',kind:'resume'}]
  }
  if (last?.capabilityInstall?.status === 'pending') return [{label:'Continue capability setup',prompt:'',kind:'resume'}]
  if (last?.capabilityRemove?.status === 'pending') return [{label:'Review capability removal',prompt:'',kind:'resume'}]
  const site=version.site
  const modules=new Set(site.modules?.map(m=>m.type))
  const bound=new Set(version.capabilityBindings?.active.map(b=>b.recipe))
  const out:HomeSuggestion[]=[]
  if (last?.todo?.failed || timeline?.state==='blocked') out.push({label:'Review the last blocked change',prompt:'',kind:'resume'})
  if (modules.has('store')) out.push({label:'Review store preview',prompt:'Review the existing store preview and its unresolved checkout requirements.',kind:'prompt'})
  if (modules.has('booking')) out.push({label:'Review booking preview',prompt:'Review the existing booking preview and its unresolved booking requirements.',kind:'prompt'})
  if (!bound.has('contact@1')) out.push({label:'Add a contact link',prompt:'Add contact',kind:'prompt'})
  if (site.sections.includes('pricing')) out.push({label:'Review pricing layout',prompt:'Review the pricing layout on desktop and mobile.',kind:'prompt'})
  if (site.sections.includes('hero') && !site.mediaOverrides['hero-img'] && version.site.title) out.push({label:'Review hero media',prompt:'Review the hero media and its responsive layout.',kind:'prompt'})
  if (!out.length) out.push({label:'Open the current draft',prompt:'',kind:'resume'})
  return out.slice(0,3)
}

/** Bounded, read-only context commands. Free-form changes are handed to the exact editor. */
export function answerHomeContext(project:ProjectRecord, prompt:string):string|null {
  const text=prompt.trim().toLowerCase().replace(/[?.!]+$/,'')
  const version=project.versions[project.current]
  if(!version)return null
  if(text==='show recent changes'||text==='what changed last'){
    const history=project.versions.slice(0,project.current+1).slice(-3).map((v,i)=>v.label)
    const last=project.messages.at(-1)
    return `Current saved revision: V${project.current+1}, ${version.label}. Recent version labels: ${history.join('; ')}.${last ? ' Last saved conversation: '+last.prompt+' — '+last.reply : ' No saved conversation yet.'}`
  }
  if(text==='what needs verification'||text==='show verification status'){
    const last=project.messages.at(-1)
    if(version.site.buildPhase==='awaiting-clarification'){
      const unresolved=last&&!last.clarifySubmitted?last.clarifyingQuestions?.filter(q=>!q.answered?.trim()).map(q=>q.question):undefined
      return unresolved?.length ? 'Required details still need answers: '+unresolved.join('; ')+'. No website is built yet.' : 'The project is still in planning. Open its saved plan before building or verifying a website.'
    }
    const blockers=capabilityReleaseBlockers(version.capabilityBindings,version.site)
    return 'Current draft V'+(project.current+1)+': browser geometry and exact live release checks have not been run in this index session. Open the editor to verify the actual revision. '+(blockers.length?blockers.join(' '):'No connected-capability claim can be made from this draft alone.')
  }
  return null
}

/** Suggestions expose only coarse, validated capability categories, never a name, prompt or customer fact. */
export function homePlaceholderPhrases(projects:readonly ProjectRecord[]): readonly [string,string] {
  const types=new Set(projects.flatMap(p=>p.versions[p.current]?.site.modules?.map(m=>m.type)??[]))
  if(types.has('booking'))return ['Update a booking site','Make a new website']
  if(types.has('store'))return ['Refine your store','Make a new website']
  if(projects.some(p=>p.versions[p.current]?.site.buildPhase==='awaiting-clarification'))return ['Continue a saved project','Make a new website']
  if(projects.length)return ['Refine a saved site','Make a new website']
  return ['Make a new website','Build a new app']
}
