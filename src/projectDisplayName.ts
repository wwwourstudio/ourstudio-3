import type {ProjectRecord} from './projectStorage'
import {generalNewSiteScope} from './generalDojoIntent'
import {detectCategory} from './plannerContract'
import {originalLocalPrompt} from './promptBrief'

export const isPlaceholderProjectName=(name:string)=>!name.trim()||/^untitled project$/i.test(name.trim())
const valid=(name:unknown):name is string=>typeof name==='string'&&name.length<=100&&!isPlaceholderProjectName(name)&&!/[^\S ]|[<>]/.test(name)
/** Keep every existing non-placeholder (potentially owner-chosen) title.
 * Only an actual site title may replace a stored planning placeholder.
 * Descriptive suggestions are display-only, not public identity or persisted metadata. */
export function projectNameAfterBuild(current:string,siteTitle:unknown):string {
 return isPlaceholderProjectName(current)&&valid(siteTitle)?siteTitle.trim():current
}
export function projectDisplayName(project:ProjectRecord):string {
 if(!isPlaceholderProjectName(project.name))return project.name
 const site=project.versions[project.current]?.site
 if(valid(site?.title))return site.title.trim()
 const brief=originalLocalPrompt(project.initialPrompt||project.messages[0]?.prompt||'').trim()
 const scope=site?.dojoIntent??generalNewSiteScope(brief)
 const names=[...brief.matchAll(/\b(?:named|called)\s+"([^"]{1,60})"/gi)]
 if(scope&&names.length===1&&/^[\p{L}\p{N}][\p{L}\p{N} .&'’–-]*$/u.test(names[0][1])&&valid(names[0][1]))return names[0][1].trim()
 const category=detectCategory(brief)
 const categories={clinic:'Clinic website',service:'Service website',catalog:'Product catalog'}
 if(category!=='unspecified')return categories[category]+' (suggested)'
 const labels:[string,string][]=[['rentals','Rental site'],['store','Online store'],['blog','Blog'],['booking','Booking site'],['portfolio','Portfolio'],['gallery','Gallery'],['catalog','Product catalog'],['listings','Listings'],['services','Service website'],['workspace','Application'],['scene-3d','3D experience'],['video','Video site']]
 const label=labels.find(([id])=>scope?.requested?.includes(id))?.[1]??(scope?.kind==='app'?'Application draft':'Website draft')
 return label+' (suggested)'
}
