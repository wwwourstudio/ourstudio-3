import type {Site} from './builderData'
import {buildDependencyMap,buildAssumptionFromNode,canRequestOwnerAnswer} from './dependencyMap'
export type RepairQuestionBinding={projectId:string;versionIndex:number;nodeId:string;issueIds:string[];prompt:string}
export function draftRepairQuestion(site:Site,projectId:string,versionIndex:number,nodeId:string):RepairQuestionBinding|null{
 const node=buildDependencyMap(site).nodeMap[nodeId]
 if(!node||!canRequestOwnerAnswer(node))return null
 return {projectId,versionIndex,nodeId,issueIds:node.issues.map(i=>i.id),prompt:'Resolve required input for '+node.label+' ['+node.id+']: '+buildAssumptionFromNode(node).question}
}
export function resolveRepairQuestion(site:Site,projectId:string,versionIndex:number,binding:RepairQuestionBinding){
 if(binding.projectId!==projectId||binding.versionIndex!==versionIndex)return null
 const current=draftRepairQuestion(site,projectId,versionIndex,binding.nodeId)
 if(!current||JSON.stringify(current)!==JSON.stringify(binding))return null
 const node=buildDependencyMap(site).nodeMap[binding.nodeId]
 return {node,question:buildAssumptionFromNode(node)}
}
export function validRepairAnswer(answer:string){const text=answer.trim();return Boolean(text&&text.length<=1000&&!/^(?:unknown|skip|skipped|not sure|tbd|n\/a|you decide|none)$/i.test(text))}
/** Typed owner answer supported only for exact missing text leaf. Other answers remain review evidence. */
export function applyRepairAnswer(site:Site,projectId:string,versionIndex:number,binding:RepairQuestionBinding,answer:string){
 const current=resolveRepairQuestion(site,projectId,versionIndex,binding),text=answer.trim()
 if(!current||!validRepairAnswer(text))return null
 const {node}=current
 if(!node.elementId||node.issues.some(i=>i.code!=='EMPTY_COPY'))return null
 const candidate={...site,textOverrides:{...site.textOverrides,[node.elementId]:text}}
 const before=buildDependencyMap(site),after=buildDependencyMap(candidate)
 if(after.nodeMap[node.id]?.issues.length!==0)return null
 const oldIssues=new Set(Object.values(before.nodeMap).flatMap(n=>n.issues.map(i=>n.id+':'+i.id+':'+i.code)))
 if(Object.values(after.nodeMap).some(n=>n.issues.some(i=>!oldIssues.has(n.id+':'+i.id+':'+i.code))))return null
 return candidate
}
