import type {Message,RetryAction} from './builderData'
import {readSavedTimeline} from './dependencyTimeline'
import {DOJO_UNAVAILABLE} from './dojoCapabilities'

/** The saved evidence stays untouched. Historical presentation is a reply, not
 * a replay of transient animation. Only the current failed attempt can retry. */
export function historicalProgress(message:Message,latest:boolean,currentRevision:number):{
 reply:string; timelineState?:string; retry?:RetryAction; retryDraft?:string
}{
 if(message.reply?.startsWith('AI edit failed: '+DOJO_UNAVAILABLE))return {reply:'That earlier edit did not finish. Your draft was not changed. Retry the request to use the current local Dojo editing workflow.',retryDraft:latest?message.prompt:undefined}
 if(message.reply?.startsWith('AI editing is offline. Select text in the preview to edit it, or type Set the headline to'))return {reply:'Previous edit failed: the legacy editor route was unavailable. Retry with the connected Dojo graph.',retryDraft:latest?message.prompt:undefined}
 const timeline=readSavedTimeline(message.dependencyTimeline)
 const failed=Boolean(message.todo?.failed||message.todo?.stopped||message.todo?.stepItems?.some(s=>s.status==='failed')||timeline&&['blocked','stopped','unverified'].includes(timeline.state))
 const candidate=latest&&failed?(message.todo?.retryAction??message.retryAction):undefined
 const retry=candidate&&candidate.kind!=='edit'&&message.retryBaseVersion===currentRevision?candidate:undefined
 const retryDraft=!retry&&candidate?(candidate.kind==='edit'?candidate.prompt:candidate.kind==='plan'?candidate.originalPrompt:undefined):undefined
 const fallback=failed?'This operation did not complete. Review the current issue.':timeline?.state==='waiting'?'Your input is required before this can continue.':timeline?.state==='plan-ready'?'Review the available plan and its stated limits.':(message.todo||timeline)?'Recorded operation ended. Review the current result.':''
 return {reply:message.reply?.trim()?message.reply:fallback,timelineState:timeline?.state,retry,retryDraft}
}
