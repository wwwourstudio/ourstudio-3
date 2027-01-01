import type {CardProps} from './types'
import {ReleaseChatActionCard} from '../ReleaseChatActionCard'
import {validReleaseChatAction} from '../../releaseChatAction'
import {DomainChoicePanel} from '../DomainChoicePanel'
export function MessageReleaseCard({message,i,scope}:CardProps){
  const {activeProjectId,current,hasDraft,activeProjectIdRef,currentRef,openCurrentReleaseReview,messages,domainDraftAt,updateDomainDraft}=scope
  return <>
                {message.releaseChatAction&&<ReleaseChatActionCard action={message.releaseChatAction} available={validReleaseChatAction(message.releaseChatAction,activeProjectId,current)&&hasDraft} onOpen={()=>{if(validReleaseChatAction(message.releaseChatAction,activeProjectIdRef.current,currentRef.current))openCurrentReleaseReview()}}>{message.releaseChatAction.kind==='domain'&&validReleaseChatAction(message.releaseChatAction,activeProjectId,current)&&!messages.slice(i+1).some(m=>m.releaseChatAction?.kind==='domain'&&validReleaseChatAction(m.releaseChatAction,activeProjectId,current))&&<DomainChoicePanel draft={domainDraftAt(current)} onDraftChange={draft=>updateDomainDraft(current,draft)}/>}</ReleaseChatActionCard>}
  </>
}
