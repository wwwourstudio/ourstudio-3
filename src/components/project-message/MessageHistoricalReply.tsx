import type {CardProps} from './types'
import {auth} from '../../firebase'
import {historicalProgress} from '../../chatProgressPresentation'
export function MessageHistoricalReply({message,i,scope}:CardProps){
  const {messages,current,activeRun,localBuildBusy,activeProjectIdRef,activeProjectId,currentRef,authUser,localMessagesRef,prompt,input,pendingAttachment,repairDraftRef,setNotice,handleRetryAction,setSelectedItems,setPrompt,setMobilePanel}=scope
  return <>
                {(()=>{const progress=historicalProgress(message,i===messages.length-1,current)
                  return <><p data-chat-copy data-chat-reply data-dependency-state={progress.timelineState} data-progress-kind="historical-reply" className="leading-relaxed text-muted">{progress.reply}</p>
                    {progress.retry&&<button type="button" disabled={Boolean(activeRun||localBuildBusy)} onClick={()=>{
                      if(activeProjectIdRef.current!==activeProjectId||currentRef.current!==current||(auth.currentUser?.uid??null)!==(authUser?.uid??null)||localMessagesRef.current.length!==i+1||localMessagesRef.current[i]!==message||activeRun||localBuildBusy)return
                      if(prompt.trim()||input.current?.value.trim()||pendingAttachment||repairDraftRef.current){setNotice('Your unsent draft is preserved. Clear it before retrying.');return}
                      handleRetryAction(progress.retry!)
                    }} className="mt-2 min-h-9 rounded-lg border border-line px-3 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-50">Retry</button>}
                    {progress.retryDraft&&<button type="button" disabled={Boolean(activeRun||localBuildBusy)} onClick={()=>{
                      if(activeProjectIdRef.current!==activeProjectId||currentRef.current!==current||(auth.currentUser?.uid??null)!==(authUser?.uid??null)||localMessagesRef.current.length!==i+1||localMessagesRef.current[i]!==message||activeRun||localBuildBusy)return
                      if(prompt.trim()||input.current?.value.trim()||pendingAttachment||repairDraftRef.current){setNotice('Your unsent draft is preserved. Clear it before reviewing a retry.');return}
                      setSelectedItems([]);setPrompt(progress.retryDraft!);setMobilePanel('chat');requestAnimationFrame(()=>input.current?.focus())
                    }} className="mt-2 min-h-9 rounded-lg border border-line px-3 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-50">Review retry draft</button>}
                  </>
                })()}
  </>
}
