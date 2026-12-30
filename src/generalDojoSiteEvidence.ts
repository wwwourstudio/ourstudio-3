import {compileGeneralDojo,GENERAL_CAPABILITIES} from './generalDojoGraph'
import {scopeForSite} from './generalDojoIntent'
import {validResponsiveEvidence,type ResponsiveEvidence} from './responsiveVerification'
import {hasRequestedPage} from './requestedPreviewPages'
import type {Site} from './builderData'
/** Exact browser geometry can prove the rendered routes, never owner data,
 * dashboard authorization, service endpoints or publication. Keeping this
 * adapter separate preserves Node's native-strip pure planner contract. */
export function generalPlanForSiteWithResponsiveEvidence(site:Site,responsiveEvidence?:ResponsiveEvidence|null){
 const scope=scopeForSite(site);if(!scope)return null
 const plan=compileGeneralDojo(scope),verifiedRequirements:string[]=[]
 if(validResponsiveEvidence(site,responsiveEvidence)){
  verifiedRequirements.push('responsive')
  if(site.pages?.some(p=>p.id==='home'&&p.sections.length))verifiedRequirements.push('home')
  for(const n of plan.nodes)if(n.kind==='page'&&hasRequestedPage(site,n.id))verifiedRequirements.push(n.id)
 }
 return compileGeneralDojo(scope,GENERAL_CAPABILITIES,{verifiedRequirements})
}
