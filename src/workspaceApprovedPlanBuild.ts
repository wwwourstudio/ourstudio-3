import {buildHomepageSiteFromVariant,convertBlueprintToModule,type AiPlanResponse} from './aiClient'
import {attachModuleToSite,countModuleDependencies} from './modules'
import {autoCompileSite} from './dependencyMap'
import type {Site,TodoStepItem} from './builderData'
import type {PlanRunTiming,WorkspacePlanRunScope} from './workspacePlanRunActions'
export type ApprovedPlanBuildPorts={buildHomepageSiteFromVariant:typeof buildHomepageSiteFromVariant;convertBlueprintToModule:typeof convertBlueprintToModule}
export const defaultApprovedPlanBuildPorts:ApprovedPlanBuildPorts={buildHomepageSiteFromVariant,convertBlueprintToModule}
type Scope=Pick<WorkspacePlanRunScope,'activeProjectName'|'activeAbortRef'|'versionsRef'|'commitSite'|'setActiveRun'|'setMessages'>&{planResult:Extract<AiPlanResponse,{stage:'homepage-ab'|'add-module'}>;steps:TodoStepItem[];timing:PlanRunTiming;startedAt:number;originalPrompt:string;answeredAssumptions?:{question:string;answer:string}[];snapshotSite:Site;planAbort:AbortController;pushRunState:(phase:string,steps:TodoStepItem[])=>void}
/** The approved A/B or module build stage retains the original compile and commit boundary. */
export async function finishApprovedPlanBuild({planResult,steps,timing,startedAt,originalPrompt,answeredAssumptions,snapshotSite,activeProjectName,planAbort,activeAbortRef,versionsRef,pushRunState,commitSite,setActiveRun,setMessages}:Scope,ports:ApprovedPlanBuildPorts=defaultApprovedPlanBuildPorts){
  if (planResult.stage === 'homepage-ab') {
    steps[1] = {
      ...steps[1],
      status: 'done',
      durationMs: Math.max(0, Math.round(performance.now() - timing.stepStartedAt)),
      detail: `Prepared "${planResult.variantA.title}" and "${planResult.variantB.title}".`,
    }
    timing.activeIdx = 2
    timing.stepStartedAt = performance.now()
    steps[2] = { ...steps[2], status: 'in_progress' }
    pushRunState('Compiling dependency map…', steps)

    const brandName = (planResult.brandName || activeProjectName || 'Studio').trim()
    const archetype = planResult.archetype || 'services'
    const pendingPlan = {
      originalPrompt,
      archetype,
      brandName,
      answers: answeredAssumptions ?? [],
    }
    const rawA = await ports.buildHomepageSiteFromVariant(planResult.variantA, brandName, archetype, pendingPlan)
    const rawB = await ports.buildHomepageSiteFromVariant(planResult.variantB, brandName, archetype, pendingPlan)
    if (planAbort.signal.aborted || activeAbortRef.current !== planAbort) return
    const compileA = autoCompileSite(rawA)
    const compileB = autoCompileSite(rawB)
    steps[2] = {
      ...steps[2],
      status: 'done',
      durationMs: Math.max(0, Math.round(performance.now() - timing.stepStartedAt)),
      detail: `${compileA.compiled.errorCount} errors on Option A, ${compileB.compiled.errorCount} on Option B.`,
    }
    const committedVersionIndex = versionsRef.current.length

    commitSite(
      compileA.site,
      `Homepage A/B: ${planResult.variantA.title}`,
      'Homepage A/B',
      `Built App Core + Home for Option A and B (${brandName}). Pick one to expand remaining pages.`,
      'site-root',
    )
    setActiveRun(null)
    const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
    setMessages(prev => [
      ...prev,
      {
        prompt: 'Plan approved',
        reply: planResult.reply,
        siteSnapshot: compileA.site,
        versionIndex: committedVersionIndex,
        processingElapsedMs:measuredElapsedMs,
        todo: {
          steps: steps.map(s => s.label),
          stepItems: steps.map(s => ({ ...s })),
          thoughts: ['Only App Core and Home exist so far—remaining module graphs expand once you pick A or B.'],
          durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
        },
        abChoices: {
          selected: 'A',
          kind: 'homepage',
          locked: false,
          plan: pendingPlan,
          a: {
            title: planResult.variantA.title,
            summary: planResult.variantA.summary,
            swatch: planResult.variantA.swatch,
            site: compileA.site,
          },
          b: {
            title: planResult.variantB.title,
            summary: planResult.variantB.summary,
            swatch: planResult.variantB.swatch,
            site: compileB.site,
          },
        },
      },
    ])
    return
  }

  // stage === 'add-module'
  steps[1] = {
    ...steps[1],
    status: 'done',
    durationMs: Math.max(0, Math.round(performance.now() - timing.stepStartedAt)),
    detail: `Drafted ${planResult.module.name} module blueprint.`,
  }
  timing.activeIdx = 2
  timing.stepStartedAt = performance.now()
  steps[2] = { ...steps[2], status: 'in_progress' }
  pushRunState('Attaching module & compiling…', steps)

  const newModule = await ports.convertBlueprintToModule(planResult.module)
  if (planAbort.signal.aborted || activeAbortRef.current !== planAbort) return
  const attached = attachModuleToSite(snapshotSite, newModule)
  const compileReport = autoCompileSite(attached)
  const depCount = countModuleDependencies(newModule)
  steps[2] = {
    ...steps[2],
    status: 'done',
    durationMs: Math.max(0, Math.round(performance.now() - timing.stepStartedAt)),
    detail: `Attached ${depCount} deps (${compileReport.compiled.errorCount} errors).`,
  }
  const committedVersionIndex = versionsRef.current.length

  commitSite(
    compileReport.site,
    `Added ${newModule.name} module`,
    'Module',
    `Attached ${newModule.name} with ${depCount} connected dependencies.`,
    `page-${newModule.rootPageId}`,
  )
  setActiveRun(null)
  const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
  setMessages(prev => [
    ...prev,
    {
      prompt: 'Plan approved',
      reply: `${planResult.reply} Added ${newModule.name} with ${depCount} connected dependencies.`,
      siteSnapshot: compileReport.site,
      versionIndex: committedVersionIndex,
      processingElapsedMs:measuredElapsedMs,
      todo: {
        steps: steps.map(s => s.label),
        stepItems: steps.map(s => ({ ...s })),
        thoughts: [`Asking "Delete ${newModule.name}" in chat will cascade-delete all ${depCount} owned dependencies cleanly.`],
        durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
      },
    },
  ])
}
