import type { Site } from './builderData'
import { fixDependencyNode, type DepIssue, type DepNode } from './dependencyMap'
import { RESPONSIVE_LEAF_ID } from './responsiveVerification'

export type HumanWorkOptions={site?:Site;automaticRepairEnabled?:boolean;automaticRepairBlocked?:readonly string[];responsiveUnavailable?:boolean;approved?:boolean}
/** A missing owner value is not itself an independently measured failure. Invalid
 * existing values retain their original severity even when owner help is needed. */
export function isOwnerAssumption(issue:DepIssue,node:DepNode,approved=false){
 if(node.accountRoute)return false
 if(approved&&issue.code==='EMPTY_COPY'&&(node.elementId==='about-body'||node.elementId==='footer-tagline'))return false
 return ['DOJO_OWNER_INPUT','SOCIAL_URL_REQUIRED','EMPTY_COPY','MISSING_MEDIA','EMPTY_PAGE','BRAND_KIT_INPUT','EMPTY_SLUG'].includes(issue.code)
}
/** Eligibility is checked against actual current source, never a generic code list alone. */
export function routineDependency(node:DepNode,options:HumanWorkOptions){
 if(node.id===RESPONSIVE_LEAF_ID&&node.issues.length&&node.issues.every(i=>i.code==='RESPONSIVE_UNVERIFIED'))return !options.responsiveUnavailable
 return Boolean(options.automaticRepairEnabled&&options.site&&node.issues.length&&node.issues.every(i=>['FONT_SIZE_BOUNDS','CONTRAST_FAIL','CONTRAST_LOW'].includes(i.code))&&!options.automaticRepairBlocked?.includes(node.id)&&fixDependencyNode(options.site,node).site!==options.site)
}
