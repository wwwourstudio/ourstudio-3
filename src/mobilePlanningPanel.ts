import type {Message,Site} from './builderData'
/** Initial/restore policy only. A deliberate collapse or map selection remains
 * user-controlled; this never reacts to every chat message or changes a site. */
export function mobilePlanningPanel(site:Site|undefined,messages:readonly Message[],projectId:string,revision:number):'chat'|'preview'{
 if(site?.buildPhase==='awaiting-clarification')return 'chat'
 if(site?.sourceKind!=='axiom.local-preview.v2')return 'preview'
 const latest=messages.at(-1)
 if(!latest)return 'preview'
 const question=latest.clarifyAction?.kind==='new-site'&&!latest.clarifySubmitted&&!!latest.clarifyingQuestions?.length&&(latest.versionIndex===undefined||latest.versionIndex===revision)
 const review=!!latest.localBuildPlan&&!latest.localBuildReceipt&&latest.localBuildPlan.projectId===projectId&&latest.localBuildPlan.baseVersion===revision
 return question||review?'chat':'preview'
}
