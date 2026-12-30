import type {Message,SelectedElement} from './builderData'
export type PromptQueueEntry={id:number;ownerScope:string;projectId:string;sessionId:string;versionIndex:number;originalText:string;text:string;selectedItems:SelectedElement[];targetLabel?:string}
export type PromptQueueScope={ownerScope:string;projectId:string;sessionId:string}
export const MAX_QUEUED_PROMPTS=20
export function matchesQueueScope(item:PromptQueueEntry,scope:PromptQueueScope){return item.ownerScope===scope.ownerScope&&item.projectId===scope.projectId&&item.sessionId===scope.sessionId}
export function makeQueuedPrompt(scope:PromptQueueScope,id:number,text:string,versionIndex:number,selectedItems:SelectedElement[]):PromptQueueEntry{
 if(!text.trim()||text.length>1000)throw Error('Enter a draft of 1–1,000 characters.')
 return {...scope,id,versionIndex,text:text.trim(),originalText:text.trim(),selectedItems:structuredClone(selectedItems),targetLabel:selectedItems.length===1?selectedItems[0].label:selectedItems.length>1?selectedItems.length+' selected':undefined}
}
export function moveQueuedPrompt(items:PromptQueueEntry[],id:number,targetId:number){
 const from=items.findIndex(x=>x.id===id),to=items.findIndex(x=>x.id===targetId);if(from<0||to<0||from===to)return items
 const next=[...items];next.splice(to,0,...next.splice(from,1));return next
}
export function editQueuedPrompt(items:PromptQueueEntry[],id:number,text:string){
 if(!text.trim()||text.length>1000)return items
 return items.map(x=>x.id===id?{...x,text:text.trim()}:x)
}
export function queueQuestionBlock(messages:Message[]):string|null{
 const last=messages.at(-1)
 if(!last)return null
 if(last.footerSocialRequest?.status==='pending')return 'Complete or close the footer social links questionnaire first.'
 if(last.capabilityInstall?.status==='pending'||last.capabilityRemove?.status==='pending')return 'Finish or cancel the capability questions first.'
 if(last.brandKitWorkflow?.status==='pending')return 'Finish or close the Brand Kit review first.'
 if(last.clarifyingQuestions?.length&&!last.clarifySubmitted)return 'Answer the required questions first.'
 if(last.planReview?.status==='pending'||last.localBuildPlan&&!last.localBuildReceipt&&last.dependencyTimeline?.state==='plan-ready')return 'Review the pending build approval first.'
 // Legacy Brand Kit cards retained their own waiting timeline after closing.
 // A closed exact review is no longer an open question; other actual plan and
 // required-input blockers above remain intact.
 if(last.dependencyTimeline?.state==='waiting'&&!(last.brandKitWorkflow&&last.repairQuestion?.nodeId==='leaf-brand-kit'))return 'Finish the current questions first.'
 return null
}
export function queueStoppedByError(messages:Message[]){
 const m=messages.at(-1)
 return Boolean(m&&(m.todo?.failed||m.todo?.stopped||m.dependencyTimeline?.state==='blocked'||m.dependencyTimeline?.state==='stopped'||m.dependencyTimeline?.state==='unverified'))
}
export function queueDispatchBlock(item:PromptQueueEntry,scope:PromptQueueScope,versionIndex:number,busy:boolean,paused:boolean,questionBlock:string|null):string|null{
 if(!matchesQueueScope(item,scope))return 'This draft belongs to another project or session.'
 if(busy)return 'Current request is still running.'
 if(questionBlock)return questionBlock
 if(paused)return 'Queue paused. Resume when ready.'
 if(item.selectedItems.length&&item.versionIndex!==versionIndex)return 'The selected element version changed. Clear its old target or recreate this draft.'
 return null
}
