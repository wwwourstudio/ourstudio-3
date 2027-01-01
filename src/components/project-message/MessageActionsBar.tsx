import type {CardProps} from './types'
import {exactRewindVersion,messageTiming,assistantPlainText} from '../../chatMessageActions'
import {Icon,minimalIcon} from '../Icon'
export function MessageActionsBar({message,i,scope}:CardProps){
  const {versions,messageClock,rewindConfirm,activeProjectId,messages,requestRewind,activeRun,localBuildBusy,copyAssistantMessage,reuseAssistantMessage,handleRewindPreview,handleRewindResetSiteAndChat,setRewindConfirm}=scope
  return <>
                {(() => {
                  const targetIndex=exactRewindVersion(message,versions)
                  const timing=messageTiming(message,Math.max(messageClock,Date.now()))
                  const confirm=rewindConfirm?.projectId===activeProjectId&&rewindConfirm.messageIndex===i&&rewindConfirm.message===message
                  return <div className="mt-2.5 space-y-2">
                    <div role="group" aria-label={`Actions for response ${i+1}`} className="flex min-w-0 flex-wrap items-center gap-1 text-muted/65">
                      {i<messages.length-1&&targetIndex!==null&&<button type="button" onClick={()=>requestRewind(i,message)}
                        title="Rewind to this saved revision" aria-label={`Rewind site to edit ${i+1}`} aria-pressed={confirm}
                        disabled={Boolean(activeRun||localBuildBusy)}
                        className={`${minimalIcon} disabled:opacity-40 ${confirm?'bg-white/10 text-white':''}`}><Icon name="rewind" size={16}/></button>}
                      <button type="button" title="Copy response" aria-label="Copy response" disabled={!assistantPlainText(message)} onClick={()=>void copyAssistantMessage(activeProjectId,i,message)} className={`${minimalIcon} disabled:opacity-40`}><Icon name="copy" size={15}/></button>
                      <button type="button" title="Reuse as prompt" aria-label="Reuse as prompt" disabled={Boolean(activeRun||localBuildBusy)} onClick={()=>reuseAssistantMessage(activeProjectId,i,message)} className={`${minimalIcon} disabled:opacity-40`}><Icon name="reuse" size={16}/></button>
                      {targetIndex!==null&&<span className="px-1 text-[10px] tabular-nums">V{targetIndex+1}</span>}
                      {timing.relative&&<div className="ml-auto flex min-w-0 flex-wrap items-center gap-x-1.5 text-[10px] tabular-nums">
                        <time dateTime={new Date(message.recordedAtMs!).toISOString()} title={new Date(message.recordedAtMs!).toLocaleString()}>{timing.relative}</time>
                      </div>}
                    </div>
                    {confirm&&<div className="os-fade-in rounded-xl bg-white/[0.045] px-3 py-2.5 text-[11px]">
                      <p className="text-[11.5px] font-medium text-ink">Rewind to edit #{i+1}? <span className="font-normal text-muted/70 tabular-nums">V{rewindConfirm!.targetIndex+1}</span></p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <button type="button" onClick={()=>handleRewindPreview(i)} className="rounded-lg bg-white/[0.09] px-2.5 py-1.5 text-[10.5px] font-medium text-ink transition-colors hover:bg-white/[0.15]">Keep history</button>
                        <button type="button" onClick={()=>handleRewindResetSiteAndChat(i)} className="rounded-lg bg-white px-2.5 py-1.5 text-[10.5px] font-semibold text-black transition-colors hover:bg-white/90">Reset here</button>
                        <button type="button" onClick={()=>setRewindConfirm(null)} className="ml-auto rounded-lg px-2 py-1 text-[10.5px] text-muted/75 transition-colors hover:text-ink">Cancel</button>
                      </div>
                    </div>}
                  </div>
                })()}
  </>
}
