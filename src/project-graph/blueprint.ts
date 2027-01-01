import {GENERAL_CAPABILITIES,compileGeneralDojo} from '../generalDojoGraph'
import {scopeForSite} from '../generalDojoIntent'
import type {Site} from '../builderData'
import type {ProjectGraphDraft} from './draft'
import type {SiteBlueprintSpec,InitializeProjectBlueprint} from './blueprint-types'
import {siteBlueprintCatalog1} from './blueprint-catalog-1'
import {siteBlueprintCatalog2} from './blueprint-catalog-2'
import {siteBlueprintCatalog3} from './blueprint-catalog-3'
import {siteBlueprintCatalog4} from './blueprint-catalog-4'
import {siteBlueprintCatalog5} from './blueprint-catalog-5'
import {siteBlueprintCatalog6} from './blueprint-catalog-6'
const templates=[...siteBlueprintCatalog1,...siteBlueprintCatalog2,...siteBlueprintCatalog3,...siteBlueprintCatalog4,...siteBlueprintCatalog5,...siteBlueprintCatalog6]
export const SITE_BLUEPRINT_CARDS=['Project Identity','Site DNA','Public Pages','Private Pages','Shared Tools','Data & Connections','Editing & History','Quality & Security','Publishing & Operations'] as const
const descriptions=[
 ['Establish this exact site identity and owner scope','Owner-selected site','Project identity contract','Check site owner and project identity'],
 ['Define site-wide branding and design constraints','Owner-approved DNA','Brand guideline contract','Check palette, typography and assets'],
 ['Plan public routes and navigation','Owner-approved public pages','Public route contracts','Check responsive routes and accessibility'],
 ['Plan site-local authentication and owner dashboard','Owner-approved role and account requirements','Private route and owner dashboard contracts','Check exact roles and route admission'],
 ['Define permitted shared tool interfaces','Approved site capability selection','Site tool and feature contracts','Check each capability and scope before execution'],
 ['Define owned data and connections','Owner-approved data requirements','Site data contract','Check data ownership and authorization'],
 ['Define edits and immutable revision history','Owner-selected site version','Edit and recovery contract','Check exact proposed changes and rollback'],
 ['Define quality checks and role-bound security','Authorized site requirements','Quality and security contract','Check actual evidence before verification'],
 ['Define compile, publish and operations','Owner-approved release candidate and provider','Publication contract','Check compile, approval and target identity'],
] as const
function spec(name:string,purpose:string,inputs:string[],outputs:string[],checks:string[],children:SiteBlueprintSpec[]=[]):SiteBlueprintSpec{return {name,purpose,inputs,outputs,checks,children}}
function selected(featureIds:string[]){
 if(!Array.isArray(featureIds)||featureIds.length>GENERAL_CAPABILITIES.length||new Set(featureIds).size!==featureIds.length||featureIds.some(id=>!GENERAL_CAPABILITIES.some(c=>c.id===id)))throw Error('Unrecognized site blueprint feature.')
 const plan=compileGeneralDojo({kind:'website',requested:featureIds,installed:[],reviewIntent:false})
 if(plan.capabilities.length!==featureIds.length||plan.capabilities.some(id=>!featureIds.includes(id)))throw Error('Site blueprint lacks selected feature prerequisites.')
 return plan.capabilities
}
/** The descriptor comes only from the exact active project selected by the existing editor.
 * No protected Matrix node ID, source path, provider grant or arbitrary code is copied. */
export function projectBlueprintCommand(draft:ProjectGraphDraft,site:Site):InitializeProjectBlueprint{
 if(draft.revision!==0||draft.records.length)throw Error('Existing project graph preserved. Baseline initialization is only for an empty revision-zero graph.')
 const scope=scopeForSite(site),plan=scope?compileGeneralDojo(scope):null
 if(scope?.excluded?.some(id=>plan?.capabilities.includes(id)))throw Error('Resolve contradictory site feature requirements before initializing its blueprint.')
 return {kind:'initialize-baseline',version:'site-blueprint.v1',parent:draft.identity.rootId,featureIds:selected(plan?.capabilities??[])}
}
export function siteBlueprintSpecs(command:InitializeProjectBlueprint,rootId:string):SiteBlueprintSpec[]{
 if(Object.keys(command).sort().join(',')!=='featureIds,kind,parent,version'||command.kind!=='initialize-baseline'||command.version!=='site-blueprint.v1'||command.parent!==rootId)throw Error('Site blueprint command scope or version invalid.')
 const active=selected(command.featureIds)
 const cards=SITE_BLUEPRINT_CARDS.map((name,i)=>{const [purpose,input,output,check]=descriptions[i];return spec(name,purpose,[input],[output],[check],[structuredClone(templates[i])])})
 cards[3].children!.push(structuredClone(templates[9]),structuredClone(templates[10]))
 const features=active.map(id=>{
  const c=GENERAL_CAPABILITIES.find(x=>x.id===id)!
  const contracts=[['Public pages',c.pages],['Owned records',c.records],['Connection requirements',c.endpoints],['Owner controls',c.controls]] as const
  const children=contracts.filter(([,values])=>values.length).map(([label,values])=>spec(label,'Declared '+c.label+' '+label.toLowerCase()+' only; not implemented.',['Owner-selected '+c.label+' requirement'],[...values],['Verify actual capability implementation and authorization']))
  return {...spec(c.label,'Selected or prerequisite site feature; implementation remains pending.',['Approved '+c.label+' requirement'],['Planned '+c.label+' contract'],['No activation or external provider without separate qualification'],children),requires:c.dependsOn.map(dep=>'Project graph / Site blueprint batch envelope / Shared Tools / Selected site features / '+GENERAL_CAPABILITIES.find(x=>x.id===dep)!.label)}
 })
 if(features.length)cards[4].children!.push(spec('Selected site features','Only selected features and their declared prerequisites.',['Current site approved feature selection'],['Site feature contract records'],['No unrelated optional feature activated'],features))
 return cards
}
