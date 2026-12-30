import type {ProjectRecord} from './projectStorage'
import {generalNewSiteScope} from './generalDojoIntent'
import {originalLocalPrompt} from './promptBrief'

export const isPlaceholderProjectName=(name:string)=>!name.trim()||/^untitled project$/i.test(name.trim())
const valid=(name:unknown):name is string=>typeof name==='string'&&name.length<=100&&!isPlaceholderProjectName(name)&&!/[^\S ]|[<>]/.test(name)&&!/^\[add (?:your )?[^\]]+\]$/i.test(name.trim())
/** Keep every existing non-placeholder (potentially owner-chosen) title.
 * Only an actual site title may replace a stored planning placeholder.
 * A neutral fallback is display-only, never persisted public identity. */
export function projectNameAfterBuild(current:string,siteTitle:unknown):string {
 return isPlaceholderProjectName(current)&&valid(siteTitle)?siteTitle.trim():current
}
export function projectDisplayName(project:ProjectRecord):string {
 if(!isPlaceholderProjectName(project.name))return project.name
 const site=project.versions[project.current]?.site
 const publicName=site?.textOverrides?.brand
 if(valid(publicName))return publicName.trim()
 if(site?.logo?.kind==='custom'&&valid(site.logo.text))return site.logo.text.trim()
 // A local preview headline is independent copy, not a verified brand name.
 if(site?.sourceKind!=='axiom.local-preview.v2'&&valid(site?.title))return site.title.trim()
 const brief=originalLocalPrompt(project.initialPrompt||project.messages[0]?.prompt||'').trim()
 const scope=site?.dojoIntent??generalNewSiteScope(brief)
 const names=[...brief.matchAll(/\b(?:named|called)\s+"([^"]{1,60})"/gi)]
 if(scope&&names.length===1&&/^[\p{L}\p{N}][\p{L}\p{N} .&'’–-]*$/u.test(names[0][1])&&valid(names[0][1]))return names[0][1].trim()
 return 'Website draft'
}
