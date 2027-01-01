import type {NeoDagExecution} from './neoDagPresentation'
import type {Message} from './builderData'
export type AutomaticRepairMarker={requestedNodeIds:string[]}
/** Pure presentation policy. No execution or authorization is inferred from a marker.
 * Only complete independently verified ordinary repair results may be collapsed. */
export function quietAutomaticRepair(execution:NeoDagExecution,marker:AutomaticRepairMarker){
 const requested=marker.requestedNodeIds
 return execution.mode==='repair'&&execution.complete&&execution.requirementsComplete&&execution.escalations.length===0&&Array.isArray(requested)&&requested.length>0&&new Set(requested).size===requested.length&&requested.every(id=>execution.fixedNodeIds.includes(id))&&execution.nodes.every(n=>n.status==='verified'||n.status==='reused')
}
export function isQuietAutomaticRepairMessage(message:Message){
 return !message.prompt.trim()&&Boolean(message.automaticRepair&&message.neoDagExecution&&quietAutomaticRepair(message.neoDagExecution,message.automaticRepair))
}
export function automaticRepairMessage(execution:NeoDagExecution,marker:AutomaticRepairMarker,details:string){
 if(quietAutomaticRepair(execution,marker))return details
 const first=execution.escalations.find(e=>e.disposition==='owner-input'),missing=marker.requestedNodeIds.filter(id=>!execution.fixedNodeIds.includes(id))
 return 'Automatic repair needs attention. '+(first?'Review '+first.label+' and its required information.':missing.length?'Review '+missing.length+' unresolved '+(missing.length===1?'dependency':'dependencies')+'.':'Review the exact repair evidence.')+' Unverified changes were not adopted.'
}
