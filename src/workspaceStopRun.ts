import type {RefObject} from 'react'
import type {WorkspacePlanRunScope,WorkspaceActivePlanRun} from './workspacePlanRunActions'
import {graphTimelineBlocked} from './dependencyTimeline'
type Scope=Pick<WorkspacePlanRunScope,'activeAbortRef'|'activeRunMetaRef'|'input'|'setActiveRun'|'setNotice'|'addLog'|'setMessages'>&{runIntervalRef:RefObject<number|null>;runTimersRef:RefObject<number[]>;clearAiSkeleton:()=>void;activeRun:WorkspaceActivePlanRun|null}
/** Stop only the current existing run and retain the same user-visible retry record. */
export function stopWorkspaceActiveRun({activeAbortRef,activeRunMetaRef,runIntervalRef,runTimersRef,clearAiSkeleton,activeRun,input,setActiveRun,setNotice,addLog,setMessages}:Scope){
    const controller = activeAbortRef.current
    const meta = activeRunMetaRef.current
    activeAbortRef.current = null
    activeRunMetaRef.current = null
    if (runIntervalRef.current) {
      window.clearInterval(runIntervalRef.current)
      runIntervalRef.current = null
    }
    runTimersRef.current.forEach(id => window.clearTimeout(id))
    runTimersRef.current = []
    if (controller) controller.abort()
    clearAiSkeleton()
    if (!meta && !activeRun) return
    const promptLabel = meta?.prompt ?? activeRun?.prompt ?? 'Current request'
    const targetLabel = meta?.target ?? activeRun?.target
    const stopStartedAt=meta?.startedAt??activeRun?.run.startedAt
    const stopElapsed=typeof stopStartedAt==='number'?Math.max(0,Math.round(performance.now()-stopStartedAt)):undefined
    const durationMs=stopElapsed??0
    const baseSteps = (meta?.steps ?? activeRun?.run.steps ?? []).map(s =>
      s.status === 'in_progress' ? { ...s, status: 'pending' as const, detail: 'Stopped by user.' } : { ...s },
    )
    setActiveRun(null)
    setNotice('Stopped generation — your page was left unchanged.')
    addLog('info', 'AI Edit', 'Generation stopped by user.')
    setMessages(prev => [
      ...prev,
      {
        prompt: promptLabel,
        reply: 'Stopped before finishing. No changes were applied.',
        retryBaseVersion:meta?.retryBaseVersion,
        target: targetLabel,
        dependencyTimeline: meta?.retryAction?.kind === 'plan' ? graphTimelineBlocked('stopped') : undefined,
        processingElapsedMs:stopElapsed,
        todo: {
          steps: baseSteps.map(s => s.label),
          stepItems: baseSteps,
          thoughts: ['Click Retry whenever you want to run this again.'],
          durationMs,
          stopped: true,
          retryAction: meta?.retryAction ?? { kind: 'edit', prompt: promptLabel },
        },
      },
    ])
    input.current?.focus()
  }
