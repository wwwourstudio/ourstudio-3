import {useRef,useEffect,type RefObject} from 'react'
import type {RetryAction,TodoStepItem,Message} from './builderData'
export function useWorkspaceRunLifecycle(){
  const runTimersRef = useRef<number[]>([])
  const runIntervalRef = useRef<number | null>(null)
  const activeAbortRef = useRef<AbortController | null>(null)
  useEffect(() => () => {
    activeAbortRef.current?.abort()
    runTimersRef.current.forEach(id=>window.clearTimeout(id))
    if (runIntervalRef.current) window.clearInterval(runIntervalRef.current)
  }, [])
  const activeRunMetaRef = useRef<{ prompt: string; target?: string; startedAt: number; retryBaseVersion?:number; retryAction?: RetryAction; steps: TodoStepItem[] } | null>(null)
  return {runTimersRef,runIntervalRef,activeAbortRef,activeRunMetaRef}
}
export function useWorkspaceChatAutoScroll({runTimersRef,runIntervalRef,activeRun,messages,mobilePanel,chat}:{runTimersRef:RefObject<number[]>;runIntervalRef:RefObject<number|null>;activeRun:unknown;messages:Message[];mobilePanel:'chat'|'preview';chat:RefObject<HTMLDivElement|null>}){
  const prevMsgCountRef = useRef(0)
  const prevRunningRef = useRef(false)
  useEffect(() => {
    return () => {
      runTimersRef.current.forEach(id => window.clearTimeout(id))
      if (runIntervalRef.current) window.clearInterval(runIntervalRef.current)
    }
  }, [])

  useEffect(() => {
    const isRunning = Boolean(activeRun)
    const msgIncreased = messages.length > prevMsgCountRef.current
    const justStarted = isRunning && !prevRunningRef.current
    prevMsgCountRef.current = messages.length
    prevRunningRef.current = isRunning
    if ((msgIncreased || justStarted) && chat.current) {
      chat.current.scrollTop = chat.current.scrollHeight
    }
  }, [messages.length, activeRun, mobilePanel])

}
