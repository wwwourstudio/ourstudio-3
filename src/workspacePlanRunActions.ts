import type {Dispatch,SetStateAction,RefObject} from 'react'
import type {Site,Version,Message,LogLevel,RetryAction,TodoStepItem} from './builderData'
import type {TodoRunState} from './ThinkingTodo'
import type {GraphTimelineSnapshot} from './dependencyTimeline'
import type {ModuleType} from './modules'
import {requestAiPlan} from './aiClient'
import {createLocalBuildPlan} from './graphSiteCompiler'
import {graphTimelinePending,timelineFromPlanResponse} from './dependencyTimeline'
import {artifactFromAdvisoryResponse} from './implementationPlanArtifact'
import {workspacePlanRunPresentation,planFailureMessage} from './workspacePlanRunPresentation'
import {finishApprovedPlanBuild,defaultApprovedPlanBuildPorts,type ApprovedPlanBuildPorts} from './workspaceApprovedPlanBuild'
export type Set<T>=Dispatch<SetStateAction<T>>
export type WorkspaceActivePlanRun={prompt:string;target?:string;run:TodoRunState;dependencyTimeline?:GraphTimelineSnapshot}
export type WorkspacePlanRunMeta={prompt:string;target?:string;startedAt:number;retryBaseVersion?:number;retryAction?:RetryAction;steps:TodoStepItem[]}
export type PlanRunTiming={stepStartedAt:number;activeIdx:number}
export type WorkspacePlanRunScope={siteRef:RefObject<Site>;currentRef:RefObject<number>;versionsRef:RefObject<Version[]>;activeProjectIdRef:RefObject<string>;activeProjectName:string;activeAbortRef:RefObject<AbortController|null>;activeRunMetaRef:RefObject<WorkspacePlanRunMeta|null>;input:RefObject<HTMLTextAreaElement|null>;setPrompt:Set<string>;setLogoStudioOpen:Set<boolean>;setWavePulse:Set<number>;setActiveRun:Set<WorkspaceActivePlanRun|null>;setMessages:Set<Message[]>;setNotice:Set<string>;addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void;commitSite:(nextSite:Site,label:string,source?:string,logMessage?:string,depNodeId?:string)=>void}
export type WorkspacePlanRunPorts=ApprovedPlanBuildPorts&{requestAiPlan:typeof requestAiPlan;createLocalBuildPlan:typeof createLocalBuildPlan}
const defaultPorts:WorkspacePlanRunPorts={...defaultApprovedPlanBuildPorts,requestAiPlan,createLocalBuildPlan}
/** Scoped plan lifecycle. The editor retains its current refs, state setters and commit authority. */
export function workspacePlanRunActions({siteRef,currentRef,versionsRef,activeProjectIdRef,activeProjectName,activeAbortRef,activeRunMetaRef,input,setPrompt,setLogoStudioOpen,setWavePulse,setActiveRun,setMessages,setNotice,addLog,commitSite}:WorkspacePlanRunScope,ports:WorkspacePlanRunPorts=defaultPorts){
  function runPlanFlow(
    phase: 'auto' | 'review' | 'build',
    intent: 'new-site' | 'add-module',
    originalPrompt: string,
    targetModuleType?: ModuleType,
    answeredAssumptions?: Array<{ question: string; answer: string }>,
    clarifyMsgIndex?: number,
    plannedStepLabels?: string[],
  ) {
    const startedAt = performance.now()
    const timing={stepStartedAt:startedAt,activeIdx:phase==='auto'?0:1}
    const snapshotSite = siteRef.current
    const retryBaseVersion=currentRef.current
    setPrompt('')
    setLogoStudioOpen(false)

    setWavePulse(p => p + 1)

    const {steps,phaseLabel}=workspacePlanRunPresentation(phase,intent,plannedStepLabels)

    const planAbort = new AbortController()
    activeAbortRef.current?.abort()
    activeAbortRef.current = planAbort
    activeRunMetaRef.current = {
      prompt:
        phase === 'review'
          ? `Draft plan for "${originalPrompt.slice(0, 48)}"`
          : phase === 'build'
            ? `Build approved plan for "${originalPrompt.slice(0, 48)}"`
            : originalPrompt,
      target: intent === 'new-site' ? 'App architecture' : `Add ${targetModuleType ?? 'module'}`,
      startedAt,
      retryBaseVersion,
      retryAction: { kind: 'plan', phase, intent, originalPrompt, targetModuleType, answeredAssumptions, clarifyMsgIndex },
      steps,
    }

    setActiveRun({
      dependencyTimeline: graphTimelinePending(),
      prompt:
        phase === 'review'
          ? `Draft plan for "${originalPrompt.slice(0, 48)}"`
          : phase === 'build'
            ? `Build approved plan for "${originalPrompt.slice(0, 48)}"`
            : originalPrompt,
      target: intent === 'new-site' ? 'App architecture' : `Add ${targetModuleType ?? 'module'}`,
      run: {
        phaseLabel,
        elapsedMs: 0,
        startedAt,
        running: true,
        steps: steps.map(s => ({ ...s })),
        thoughts:
          phase === 'build'
            ? ['Executing your approved plan step by step.']
            : phase === 'review'
              ? ['Writing a clear plan you can review before anything is built.']
              : ['Checking for unstated assumptions before creating any dependency nodes.'],
      },
    })

    const pushRunState = (nextPhase: string, nextSteps: TodoStepItem[]) => {
      setActiveRun(prev =>
        prev ? { ...prev, run: { ...prev.run, phaseLabel: nextPhase, steps: nextSteps.map(s => ({ ...s })) } } : prev,
      )
    }

    void (async () => {
      try {
        const planResult = await ports.requestAiPlan({
          phase,
          intent,
          prompt: originalPrompt,
          site: snapshotSite,
          targetModuleType,
          answeredAssumptions,
          signal: planAbort.signal,
        })
        if (planAbort.signal.aborted || activeAbortRef.current !== planAbort) return
        if (phase !== 'build' && (planResult.stage === 'homepage-ab' || planResult.stage === 'add-module')) {
          throw new Error('The planner returned a build before approval. Retry to review the plan first.')
        }
        const durationMs = Math.max(0, Math.round(performance.now() - startedAt))
        const dependencyTimeline = timelineFromPlanResponse(planResult)
        const implementationPlan = artifactFromAdvisoryResponse(planResult, originalPrompt, answeredAssumptions) ?? undefined
        if (planResult.stage === 'planning-complete') {
          if (dependencyTimeline.state !== 'plan-ready') throw new Error('Planner evidence is incomplete.')
          // The advisory response itself cannot authorize generation; bind its exact local answers to the current blank draft.
          const localBuildPlan = 'localBinding' in planResult && (snapshotSite.buildPhase==='awaiting-clarification'||snapshotSite.sourceKind==='axiom.local-preview.v2') && intent==='new-site'
            ? await ports.createLocalBuildPlan(activeProjectIdRef.current,currentRef.current,planResult.evidence,planResult.localBinding) : undefined
          if(planAbort.signal.aborted || activeAbortRef.current!==planAbort) return
          setActiveRun(null)
          const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
          setMessages(prev => [...prev, {
            prompt: phase === 'review' ? 'Answers submitted' : originalPrompt,
            reply: planResult.reply + (localBuildPlan ? ' The explicit approval will use the '+localBuildPlan.paletteChoice+' visual direction and a real text-only draft.' : ''),
            dependencyTimeline,
            implementationPlan,
            localBuildPlan,
            processingElapsedMs:measuredElapsedMs,
          }])
          return
        }

        if (planResult.stage === 'clarify') {
          steps[0] = {
            ...steps[0],
            status: 'done',
            durationMs: Math.max(0, Math.round(performance.now() - timing.stepStartedAt)),
            detail: `Identified ${planResult.questions.length} unspecified detail${planResult.questions.length === 1 ? '' : 's'}.`,
          }
          steps[1] = { ...steps[1], status: 'done' }
          steps[2] = { ...steps[2], status: 'waiting', detail: 'Answer below (or write your own) then click Generate Plan.' }
          setActiveRun(null)
          addLog('info', 'Planner', `Paused before build — waiting for ${planResult.questions.length} assumption answer(s).`)
          const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
          setMessages(prev => [
            ...prev,
            {
              prompt: phase === 'review' ? 'Answers submitted' : originalPrompt,
              reply: planResult.reply,
              dependencyTimeline,
              implementationPlan,
              clarifyAction: {
                kind: intent,
                originalPrompt,
                targetModuleType,
                priorAnswers: answeredAssumptions,
              },
              clarifyingQuestions: (planResult.questions ?? []).slice(0, 4).map(q => ({
                question: q.question,
                options: q.options,
              })),
              processingElapsedMs:measuredElapsedMs,
              todo: {
                steps: steps.map(s => s.label),
                stepItems: steps.map(s => ({ ...s })),
                thoughts: ['Required owner facts remain unresolved. No unconfirmed fact or connection was added.'],
                durationMs,
              },
            },
          ])
          return
        }

        if (planResult.stage === 'plan-review') {
          const pr = planResult.planReview
          steps[timing.activeIdx] = {
            ...steps[timing.activeIdx],
            status: 'done',
            durationMs: Math.max(0, Math.round(performance.now() - timing.stepStartedAt)),
          }
          if (phase === 'auto') {
            steps[1] = { ...steps[1], status: 'done' }
            steps[2] = { ...steps[2], status: 'waiting', detail: 'Read the plan below and click Approve & Build.' }
          } else {
            steps[2] = { ...steps[2], status: 'waiting', detail: 'Click Approve & Build to run the live todo list.' }
          }
          setActiveRun(null)
          const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
          setMessages(prev => [
            ...prev,
            {
              prompt: phase === 'review' ? 'Answers submitted' : originalPrompt,
              reply: planResult.reply,
              dependencyTimeline,
              planReview: {
                title: pr?.title || 'Proposed build plan',
                summary: pr?.summary || planResult.reply,
                intent,
                originalPrompt,
                targetModuleType,
                scopeItems:
                  Array.isArray(pr?.scopeItems) && pr.scopeItems.length > 0
                    ? pr.scopeItems.slice(0, 5)
                    : [{ label: intent === 'new-site' ? 'App Core + Home' : `${targetModuleType ?? 'Module'} subtree`, detail: 'Built cleanly with connected dependencies.' }],
                decisions: answeredAssumptions ?? [],
                plannedSteps:
                  Array.isArray(pr?.plannedSteps) && pr.plannedSteps.length > 0
                    ? pr.plannedSteps.slice(0, 5)
                    : [
                        intent === 'new-site' ? 'Generate Option A & Option B homepages' : 'Generate module blueprint',
                        'Attach data, views & runtime hooks',
                        'Auto-compile dependency map',
                      ],
                status: 'pending',
                clarifyMsgIndex,
              },
              processingElapsedMs:measuredElapsedMs,
              todo: {
                steps: steps.map(s => s.label),
                stepItems: steps.map(s => ({ ...s })),
                thoughts: ['Waiting for plan approval before modifying the site or running generation.'],
                durationMs,
              },
            },
          ])
          return
        }

        await finishApprovedPlanBuild({planResult,steps,timing,startedAt,originalPrompt,answeredAssumptions,snapshotSite,activeProjectName,planAbort,activeAbortRef,versionsRef,pushRunState,commitSite,setActiveRun,setMessages},ports)
      } catch (error) {
        if (planAbort.signal.aborted) return
        const errMsg = error instanceof Error ? error.message : 'Unable to reach AI planner.'
        const durationMs = Math.max(0, Math.round(performance.now() - startedAt))
        addLog('error', 'Planner', errMsg)
        steps[timing.activeIdx] = {
          ...steps[timing.activeIdx],
          status: 'failed',
          durationMs: Math.max(0, Math.round(performance.now() - timing.stepStartedAt)),
          error: errMsg,
        }
        setActiveRun(null)
        setNotice(`Planning failed: ${errMsg}`)
        const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
        setMessages(prev=>[...prev,planFailureMessage({phase,intent,originalPrompt,targetModuleType,answeredAssumptions,clarifyMsgIndex,errMsg,retryBaseVersion,measuredElapsedMs,durationMs,steps})])
      } finally {
        if (activeAbortRef.current === planAbort) {
          activeAbortRef.current = null
          activeRunMetaRef.current = null
          input.current?.focus()
        }
      }
    })()
  }
  return {runPlanFlow}
}
