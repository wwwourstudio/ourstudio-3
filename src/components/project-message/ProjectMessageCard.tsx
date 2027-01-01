import {isQuietAutomaticRepairMessage} from '../../automaticRepairPresentation'
import type {CardProps} from './types'
import {Assistant,projectAssistantPresentation} from '../StudioAssistant'
import {MessageHistoricalReply} from './MessageHistoricalReply'
import {MessageFooterCard} from './MessageFooterCard'
import {MessageResearchCards} from './MessageResearchCards'
import {MessageExecutionCards} from './MessageExecutionCards'
import {MessageCapabilityCards} from './MessageCapabilityCards'
import {MessageMediaCards} from './MessageMediaCards'
import {MessageReleaseCard} from './MessageReleaseCard'
import {MessagePlanCards} from './MessagePlanCards'
import {MessageQuestionCards} from './MessageQuestionCards'
import {MessageActionsBar} from './MessageActionsBar'
export function ProjectMessageCard({message,i,scope}:CardProps){
  const content=<div id={'studio-chat-message-'+i} data-chat-turn className="space-y-4">
              {message.prompt.trim()&&<div data-chat-question className="ml-7 space-y-1">
                {message.target && (
                  <div className="inline-flex items-center gap-1 rounded-md border border-line bg-shell px-2 py-0.5 text-[10px] font-medium text-muted">
                    <span>{message.target}</span>
                  </div>
                )}
                <p data-chat-copy className="rounded-xl rounded-tr-sm border border-line bg-raised p-3.5 wrap-break-word">{message.prompt}</p>
              </div>}
              <Assistant showLabel speaker={message.speaker??'Dojo'} presentation={projectAssistantPresentation(message)} showDetails>
                <MessageHistoricalReply message={message} i={i} scope={scope}/>
                <MessageFooterCard message={message} i={i} scope={scope}/>
                <MessageResearchCards message={message} i={i} scope={scope}/>
                <MessageExecutionCards message={message} i={i} scope={scope}/>
                <MessageCapabilityCards message={message} i={i} scope={scope}/>
                <MessageMediaCards message={message} i={i} scope={scope}/>
                <MessageReleaseCard message={message} i={i} scope={scope}/>
                <MessagePlanCards message={message} i={i} scope={scope}/>
                <MessageQuestionCards message={message} i={i} scope={scope}/>
                <MessageActionsBar message={message} i={i} scope={scope}/>
              </Assistant>
            </div>
  return isQuietAutomaticRepairMessage(message)?<details className="rounded-md border border-white/5 px-2 py-1 text-xs text-muted"><summary className="cursor-pointer">Automatic repair verified · Details</summary>{content}</details>:content
}
