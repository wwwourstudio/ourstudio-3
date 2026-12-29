import type { ProjectRecord } from './projectStorage'
import { readSavedTimeline } from './dependencyTimeline'
import { capabilityReleaseBlockers } from './capabilityInstallFlow'
import {buildDependencyMap} from './dependencyMap'
import {deriveProjectChecklist} from './projectChecklist'
import {canonicalJson,releaseVersionSnapshot} from './releaseProtocol'

export const HOME_MEDIA_TYPES = ['image/png','image/jpeg','image/webp','image/gif','video/mp4','video/webm','video/ogg'] as const
export const HOME_MEDIA_ACCEPT = HOME_MEDIA_TYPES.join(',')
export const HOME_MEDIA_LIMIT = 10 * 1024 * 1024

export function validateHomeAttachment(file: Pick<File,'name'|'type'|'size'>): string | null {
  if (!HOME_MEDIA_TYPES.some(type=>type===file.type)) return 'Choose a PNG, JPEG, WebP, GIF, MP4, WebM or Ogg video.'
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > HOME_MEDIA_LIMIT) return 'Choose a nonempty file up to 10 MB.'
  return null
}

export type HomeSuggestion = { label: string; prompt: string; kind: 'prompt' | 'resume'; detail?:string; idlePhrase?:string }
export function homeRevisionKey(project:ProjectRecord):string{
 const version=project.versions[project.current]
 return version?canonicalJson({projectId:project.id,index:project.current,version:releaseVersionSnapshot(version)}):''
}
function scopedMessages(project:ProjectRecord){
 return project.messages.filter(m=>(m.versionIndex===undefined||m.versionIndex===project.current)&&
   (!m.capabilityInstall||m.capabilityInstall.projectId===project.id&&m.capabilityInstall.versionIndex===project.current)&&
   (!m.capabilityRemove||m.capabilityRemove.projectId===project.id&&m.capabilityRemove.versionIndex===project.current)&&
   (!m.repairQuestion||m.repairQuestion.projectId===project.id&&m.repairQuestion.versionIndex===project.current)&&
   (!m.localBuildPlan||m.localBuildPlan.projectId===project.id&&(m.localBuildPlan.baseVersion===project.current||!!m.localBuildReceipt)))
}
const starters:HomeSuggestion[]=[
  {label:'Business site',prompt:'Build a website for my business',idlePhrase:'Build a business website',kind:'prompt'},
  {label:'Online store',prompt:'Build an online store',idlePhrase:'Build an online store',kind:'prompt'},
  {label:'Photography site',prompt:'Build a photography website',idlePhrase:'Create a photography site',kind:'prompt'},
  {label:'App',prompt:'Build a custom app',idlePhrase:'Make a new app',kind:'prompt'},
  {label:'Booking site',prompt:'Build a website with appointment booking',idlePhrase:'Build a booking site',kind:'prompt'},
  {label:'Editorial site',prompt:'Build a custom editorial website with a blog',idlePhrase:'Build an editorial site',kind:'prompt'},
]
const statusSuggestion:HomeSuggestion={label:'Review verification status',prompt:'What needs verification?',kind:'prompt'}
const nextSuggestion:HomeSuggestion={label:'Choose the next improvement',prompt:'What should I improve next?',kind:'prompt'}
const historySuggestion:HomeSuggestion={label:'Review recent changes',prompt:'Show recent changes',kind:'prompt'}
const capabilitySuggestion:HomeSuggestion={label:'Capabilities',prompt:'Review current capabilities',kind:'prompt'}
/** Up to five high-priority, actual recorded tasks, with a capability overview
 * at the end. Read-only fallbacks keep empty or sparse histories useful. */
function finishSuggestions(items:readonly HomeSuggestion[]):HomeSuggestion[]{
  const ordered:HomeSuggestion[]=[]
  for(const s of [...items,historySuggestion,statusSuggestion,nextSuggestion]){
    if(!ordered.some(item=>item.label===s.label||s.kind==='prompt'&&item.kind==='prompt'&&item.prompt===s.prompt))ordered.push({...s})
  }
  return [...ordered.slice(0,5),{...capabilitySuggestion}]
}
export function homeSuggestions(project?: ProjectRecord): HomeSuggestion[] {
  if (!project) return starters.map(s=>({...s}))
  const version=project.versions[project.current]
  if(!version)return finishSuggestions([])
  const site=version.site,messages=scopedMessages(project),last=messages.at(-1),timeline=readSavedTimeline(last?.dependencyTimeline)
  const out:HomeSuggestion[]=[]
  const put=(s:HomeSuggestion)=>{if(!out.some(item=>item.label===s.label||s.kind==='prompt'&&item.kind==='prompt'&&item.prompt===s.prompt))out.push(s)}
  const resume=(label:string,detail?:string)=>put({label,prompt:'',kind:'resume',detail})
  // Preserve the exact current questionnaire; do not invent answers or invoke Dojo.
  if(site.buildPhase==='awaiting-clarification'&&last?.clarifyingQuestions?.length&&!last.clarifySubmitted)
    resume('Answer required details','Continue the recorded questionnaire in the editor.')
  let graph:ReturnType<typeof buildDependencyMap>|undefined
  try{if(site.buildPhase!=='awaiting-clarification')graph=buildDependencyMap(site)}catch{/* no qualified structure; offer review only */}
  const checklist=deriveProjectChecklist({projectId:project.id,revision:project.current,site,version,messages,graph,running:false})
  for(const item of checklist.items.filter(i=>i.action?.kind==='message'))resume(item.label,item.detail)
  if(last?.todo?.failed||timeline?.state==='blocked')resume('Review the last blocked change','Open the saved failed change. No automatic repair is implied.')
  if(site.buildPhase==='awaiting-clarification'){
    if(!out.length)resume('Continue project brief','Required information or approval is still needed.')
    put(statusSuggestion);return finishSuggestions(out)
  }
  const blockers=capabilityReleaseBlockers(version.capabilityBindings,site)
  if(blockers.some(x=>x.startsWith('Store')))put({label:'Review store preview',prompt:'Review the existing store preview and its unresolved checkout requirements.',kind:'prompt'})
  if(blockers.some(x=>x.startsWith('Booking')))put({label:'Review booking preview',prompt:'Review the existing booking preview and its unresolved booking requirements.',kind:'prompt'})
  if(blockers.some(x=>x.startsWith('Contact')))put({label:'Review contact preview',prompt:'Review the existing contact preview and its unresolved delivery requirements.',kind:'prompt'})
  for(const item of checklist.items.filter(i=>i.action?.kind==='map'||i.action?.kind==='responsive'||i.action?.kind==='review-release')){
    if(item.action?.kind==='responsive'){put({label:'Review responsive checks',prompt:'What needs verification?',kind:'prompt'});continue}
    const label=item.label.length<=36?item.label:(item.state==='answer'?'Review required input':'Review current design check')
    put({label,prompt:'Review this saved check: '+item.label,kind:'prompt',detail:item.detail})
  }
  if(project.messages.length||project.versions.length>1)put(historySuggestion)
  put(statusSuggestion);put(nextSuggestion)
  return finishSuggestions(out)
}

/** Bounded, read-only context commands. Free-form changes are handed to the exact editor. */
export function answerHomeContext(project:ProjectRecord, prompt:string):string|null {
  const text=prompt.trim().toLowerCase().replace(/[?.!]+$/,'')
  const version=project.versions[project.current]
  if(!version)return null
  if(text.startsWith('review this saved check:')){
    const match=homeSuggestions(project).find(s=>s.prompt.trim().toLowerCase()===text&&s.detail)
    return match?.detail?match.detail+' Review the exact current dependency in the editor before changing it.':'That suggested check is no longer current on this revision. Review verification status or the saved checklist.'
  }
  if(text==='review current capabilities'){
    if(version.site.buildPhase==='awaiting-clarification')return 'This project is still in planning. No installed or connected capability can be confirmed. Continue the recorded brief before adding site features.'
    const modules=version.site.modules??[]
    const blockers=capabilityReleaseBlockers(version.capabilityBindings,version.site)
    return (modules.length?'Recorded capability modules: '+modules.map(module=>module.name).join('; ')+'.':'No capability modules are recorded on this revision.')+
      (blockers.length?' Unresolved requirements: '+blockers.join(' '):' No live service connection is implied by this draft.')
  }
  if(text==='what should i improve next'){
    const s=homeSuggestions(project).find(s=>!['Choose the next improvement','Review recent changes','Review verification status','Capabilities'].includes(s.label))
    return s?('The next recorded action is '+s.label+'. Review it before editing. '+(s.detail??'')):'No specific next action is recorded. Which area should we improve: copy, layout, or functionality?'
  }
  const scopedPreview = text.match(/^review the existing (store|booking|contact) preview and its unresolved (checkout|booking|delivery) requirements$/)
  if(scopedPreview){
    const category=scopedPreview[1]
    const blockers=capabilityReleaseBlockers(version.capabilityBindings,version.site).filter(reason=>reason.toLowerCase().startsWith(category))
    return blockers.length ? blockers.join(' ')+' No live service action was performed.' : 'No matching unresolved service preview is recorded for this revision.'
  }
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

/** Starter pills and idle phrases refer to the same action. Selected projects
 * retain their actual scoped action labels, never generic new-site prompts. */
export function homePlaceholderPhrases(suggestions:readonly HomeSuggestion[]):readonly string[]{
 return suggestions.map(s=>s.idlePhrase??s.label)
}
