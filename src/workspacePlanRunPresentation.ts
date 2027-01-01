import {isDojoUnavailableMessage} from './dojoCapabilities'
import type {ModuleType} from './modules'
import type {Message,TodoStepItem} from './builderData'
import {graphTimelineBlocked} from './dependencyTimeline'
/** Pure initial presentation for the current plan phase. */
export function workspacePlanRunPresentation(phase:'auto'|'review'|'build',intent:'new-site'|'add-module',plannedStepLabels?:string[]){
  const steps: TodoStepItem[] =
    phase === 'build'
      ? [
          { label: 'Plan approved', status: 'done' },
          {
            label:
              plannedStepLabels?.[0] ||
              (intent === 'new-site' ? 'Generating Option A & Option B homepages' : 'Generating module blueprint'),
            status: 'in_progress',
            detail: 'Building from your approved plan.',
          },
          {
            label: plannedStepLabels?.[1] || 'Compiling dependency map',
            status: 'pending',
          },
        ]
      : phase === 'review'
        ? [
            { label: 'Collected questionnaire answers', status: 'done' },
            { label: 'Drafting readable build plan', status: 'in_progress', detail: 'Summarizing scope, decisions, and execution steps.' },
            { label: 'Queuing live todo list', status: 'pending' },
          ]
        : [
            { label: 'Analyzing prompt scope', status: 'in_progress', detail: 'Checking whether key decisions are specified.' },
            { label: 'Preparing questions or readable plan', status: 'pending' },
            { label: 'Waiting for confirmation', status: 'pending' },
          ]

  const phaseLabel =
    phase === 'build'
      ? intent === 'new-site'
        ? 'Building 2 A/B homepage layouts…'
        : 'Attaching module subtree…'
      : phase === 'review'
        ? 'Drafting readable build plan…'
        : 'Checking for missing details…'
  return {steps,phaseLabel}
}

/** Failure is a stopped or failed plan receipt, never a successful build. */
export function planFailureMessage({phase,intent,originalPrompt,targetModuleType,answeredAssumptions,clarifyMsgIndex,errMsg,retryBaseVersion,measuredElapsedMs,durationMs,steps}:{phase:'auto'|'review'|'build';intent:'new-site'|'add-module';originalPrompt:string;targetModuleType?:ModuleType;answeredAssumptions?:{question:string;answer:string}[];clarifyMsgIndex?:number;errMsg:string;retryBaseVersion:number;measuredElapsedMs:number;durationMs:number;steps:TodoStepItem[]}):Message{return {
            prompt:
              phase === 'build'
                ? 'Approved plan'
                : phase === 'review'
                  ? 'Answers submitted'
                  : originalPrompt,
            reply: `Planning failed: ${errMsg}`,
            retryBaseVersion,
            dependencyTimeline: graphTimelineBlocked(),
            processingElapsedMs:measuredElapsedMs,
            todo: {
              steps: steps.map(s => s.label),
              stepItems: steps.map(s => ({ ...s })),
              thoughts: [isDojoUnavailableMessage(errMsg) ? 'Dojo runtime qualification is required before planning can continue.' : 'Fix the issue above or retry the request.'],
              durationMs,
              failed: true,
              retryAction: {
                kind: 'plan',
                phase,
                intent,
                originalPrompt,
                targetModuleType,
                answeredAssumptions,
                clarifyMsgIndex,
              },
            },
          }
}
