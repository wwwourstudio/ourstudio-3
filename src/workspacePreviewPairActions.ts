import type {RefObject} from 'react'
import type {User} from 'firebase/auth'
import {type Site,type Message,type Version,type TodoStepItem,type LogLevel} from './builderData'
import {canonicalJson} from './releaseProtocol'
import {detectCategory} from './plannerContract'
import {advisoryPromptFor} from './promptBrief'
import {verifySavedPreviewPair} from './initialPreviewVerifier'
import {requestedHeroTraceInBrief,techniqueScope,applyVerifiedHeroTrace} from './neoTechniqueClient'
import {requestAiExpandGraph,convertBlueprintToModule} from './aiClient'
import {attachModuleToSite,countModuleDependencies} from './modules'
import {autoCompileSite} from './dependencyMap'
import {auth} from './firebase'
import type {ComparisonMutationScope,ComparisonSpotlight,Set} from './workspaceComparisonTypes'

type Scope=ComparisonMutationScope&{
 messages:Message[];authUser:User|null;verifiedAccountReady:boolean;cloudHydratedRef:RefObject<boolean>;versionsRef:RefObject<Version[]>
 chooseGraphPair:(index:number,choice:'A'|'B')=>Promise<void>;triggerAbSpotlight:ComparisonSpotlight
 setDrawerOpen:Set<boolean>;setDrawerView:Set<'logs'|'map'>;runPlanFlow:(phase:'auto',intent:'new-site',text:string)=>void
 addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void
}
/** Draft direction and legacy A/B selection. Exact
 * owner and revision checks, graph expansion and commit paths remain unchanged. */
export function workspacePreviewPairActions({siteRef,activeProjectIdRef,currentRef,localBuildLock,mediaTurnRef,activeAbortRef,activeRunMetaRef,setActiveRun,setLocalBuildBusy,setMessages,setPrompt,setMobilePanel,setNotice,setHoverPreviewSite,commitSite,messages,authUser,verifiedAccountReady,cloudHydratedRef,versionsRef,chooseGraphPair,triggerAbSpotlight,setDrawerOpen,setDrawerView,runPlanFlow,addLog}:Scope){
  function handleChooseAB(msgIndex: number, choice: 'A' | 'B') {
    const msg = messages[msgIndex]
    if (!msg?.abChoices) return
    if(msg.abChoices.kind==='local-edit'){void chooseGraphPair(msgIndex,choice);return}
    const chosen = choice === 'A' ? msg.abChoices.a : msg.abChoices.b
    const other = choice === 'A' ? msg.abChoices.b : msg.abChoices.a
    const baseForDiff = msg.abChoices.selected === choice ? other.site : siteRef.current
    setHoverPreviewSite(null)

    // First-draft local A/B is a design choice, not the historical remote
    // homepage expansion path. Exact current scope is required before saving.
    if(msg.abChoices.kind==='local-preview'){
      const receipt=msg.localPreviewExecution
      const stable=(candidate:Site)=>{const {activePageId,sections,...content}=candidate;return canonicalJson(content)}
      if(msg.abChoices.locked||!receipt||receipt.projectId!==activeProjectIdRef.current||msg.versionIndex!==currentRef.current||
        activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||(auth.currentUser?.uid??null)!==(authUser?.uid??null)||(authUser!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))||
        stable(siteRef.current)!==stable(msg.abChoices.a.site)||!verifySavedPreviewPair(msg.prompt,msg.abChoices.a.site,msg.abChoices.b.site)){setNotice('This design choice belongs to an older draft. Your current edits were preserved.');return}
      if(choice!=='A')commitSite(chosen.site,`Selected draft ${choice}: ${chosen.title}`,'Dojo / Neo','Selected the independently checked visual composition.')
      setMessages(prev=>prev.map((m,idx)=>idx===msgIndex&&m.abChoices?{...m,abChoices:{...m.abChoices,selected:choice,locked:true},versionIndex:currentRef.current}:m))
      const needsQuestions=detectCategory(advisoryPromptFor(msg.prompt))!=='unspecified'
      setMobilePanel(needsQuestions?'chat':'preview')
      if(requestedHeroTraceInBrief(msg.prompt)){
        const base=siteRef.current,project=activeProjectIdRef.current,version=currentRef.current,user=auth.currentUser,owner=user?.uid??null,target=base.pages?.find(p=>p.sections.includes('hero')),basis=canonicalJson(base)
        if(target){
         localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Applying the requested verified Neo technique…')
         const currentScope=()=>auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version&&canonicalJson(siteRef.current)===basis
         void(async()=>{try{
          const scope=await techniqueScope(owner,project),result=await applyVerifiedHeroTrace(base,target.id,scope)
          if(currentScope()){commitSite(result.site,'Applied requested original hero trace','Dojo / Neo','Verified original numeric technique rendered after exact A/B choice.','leaf-neo-hero-trace');setMessages(prev=>[...prev,{prompt:'',reply:result.reused?'The retained original hero-trace recipe has been applied to your selected composition without recomputing it.':'The requested original hero trace has been applied to your selected composition. Its verified Neo recipe is retained.',versionIndex:currentRef.current,tutorialStudy:{reference:'OurStudio original',logicalInstanceId:result.jobId,graph:result.graph.map(n=>({...n,state:'verified' as const}))}}])}
         }catch(e){if(currentScope())setMessages(prev=>[...prev,{prompt:'',reply:e instanceof Error?e.message:'Requested Neo technique dependency unavailable. Your selected draft was preserved.'}])}
         finally{localBuildLock.current=false;setLocalBuildBusy(false)}})();return
        }
      }
      if(needsQuestions){setDrawerOpen(false);setDrawerView('logs');runPlanFlow('auto','new-site',msg.prompt)}
      else {
        // For untyped briefs retain the exact current requirement pills.
        // A direction choice alone must not start a different text edit.
        setMobilePanel('chat');setNotice('Direction selected. Review the remaining exact required details in chat.')
      }
      return
    }

    // Phase B: Choosing A or B on an unlocked Homepage A/B card triggers full graph expansion
    if (msg.abChoices.kind === 'homepage' && !msg.abChoices.locked && msg.abChoices.plan) {
      const lockedPlan = { ...msg.abChoices.plan, chosenHomepage: choice }
      const baseHomeSite: Site = {
        ...chosen.site,
        buildPhase: 'compiled',
        buildPlan: lockedPlan,
      }
      setMessages(prev =>
        prev.map((m, idx) =>
          idx === msgIndex && m.abChoices
            ? { ...m, abChoices: { ...m.abChoices, selected: choice, locked: true, plan: lockedPlan } }
            : m,
        ),
      )
      commitSite(baseHomeSite, `Locked Homepage ${choice}: ${chosen.title}`, 'Homepage A/B', `Selected option ${choice} (${chosen.title}) — building remaining top-level pages and module graphs.`)
      triggerAbSpotlight(`Homepage ${choice}: ${chosen.title}`, baseForDiff, baseHomeSite)

      const startedAt = performance.now()
      let stepStartedAt = startedAt
      const retryBaseVersion=currentRef.current
      const expandAbort = new AbortController()
      activeAbortRef.current?.abort()
      activeAbortRef.current = expandAbort
      const expandSteps: TodoStepItem[] = [
        { label: `Locked Homepage ${choice} (${chosen.title})`, status: 'done' },
        { label: 'Generating top-level module blueprints', status: 'in_progress', detail: 'Calling architect to craft domain-specific modules.' },
        { label: 'Attaching data, views & runtime hooks', status: 'pending' },
        { label: 'Compiling full dependency map', status: 'pending' },
      ]
      activeRunMetaRef.current = {
        prompt: `Build remaining pages for ${lockedPlan.brandName}`,
        target: `Based on Homepage ${choice}`,
        startedAt,
        retryBaseVersion,
        retryAction: { kind: 'expand-graph', msgIndex, choice },
        steps: expandSteps,
      }
      setActiveRun({
        prompt: `Build remaining pages for ${lockedPlan.brandName}`,
        target: `Based on Homepage ${choice}`,
        run: {
          phaseLabel: 'Expanding module dependency graphs…',
          elapsedMs: 0,
          startedAt,
          running: true,
          steps: expandSteps.map(s => ({ ...s })),
          thoughts: [
            `Keeping ${chosen.title} palette (${baseHomeSite.accent}) consistent across every attached module.`,
            'Building only the pages and capabilities required by your prompt and answers.',
          ],
        },
      })
      const pushExpandState = (phaseLabel: string, steps: TodoStepItem[]) => {
        setActiveRun(prev =>
          prev ? { ...prev, run: { ...prev.run, phaseLabel, steps: steps.map(s => ({ ...s })) } } : prev,
        )
      }

      void (async () => {
        let activeIdx = 1
        try {
          const expanded = await requestAiExpandGraph({
            originalPrompt: lockedPlan.originalPrompt,
            archetype: lockedPlan.archetype,
            brandName: lockedPlan.brandName,
            chosenLabel: chosen.title,
            chosenAccent: baseHomeSite.accent,
            answeredAssumptions: lockedPlan.answers,
            signal: expandAbort.signal,
          })
          expandSteps[1] = {
            ...expandSteps[1],
            status: 'done',
            durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
            detail: `Planned ${expanded.modules.length} module blueprint${expanded.modules.length === 1 ? '' : 's'}.`,
          }
          activeIdx = 2
          stepStartedAt = performance.now()
          expandSteps[2] = { ...expandSteps[2], status: 'in_progress' }
          pushExpandState('Attaching modules & hooks…', expandSteps)

          let workingSite: Site = { ...baseHomeSite, modules: [] }
          const builtNames: string[] = []
          for (const bp of expanded.modules) {
            const mod = await convertBlueprintToModule(bp)
            workingSite = attachModuleToSite(workingSite, mod)
            builtNames.push(`${mod.name} (${countModuleDependencies(mod)} deps)`)
          }
          workingSite = {
            ...workingSite,
            activePageId: 'home',
            sections: workingSite.pages?.find(p => p.id === 'home')?.sections ?? ['hero'],
            buildPhase: 'compiled',
          }
          expandSteps[2] = {
            ...expandSteps[2],
            status: 'done',
            durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
            detail: builtNames.length ? builtNames.join(', ') : 'No extra modules attached.',
          }
          activeIdx = 3
          stepStartedAt = performance.now()
          expandSteps[3] = { ...expandSteps[3], status: 'in_progress' }
          pushExpandState('Compiling dependency map…', expandSteps)

          const compileReport = autoCompileSite(workingSite)
          expandSteps[3] = {
            ...expandSteps[3],
            status: 'done',
            durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
            detail: `${compileReport.compiled.errorCount} errors, ${compileReport.fixesApplied.length} auto-fix${compileReport.fixesApplied.length === 1 ? '' : 'es'}.`,
          }
          const durationMs = Math.max(0, Math.round(performance.now() - startedAt))
          const committedVersionIndex = versionsRef.current.length
          commitSite(
            compileReport.site,
            `Built ${builtNames.length} module${builtNames.length === 1 ? '' : 's'}`,
            'Graph Compiler',
            `Expanded full graph: ${builtNames.join(', ')}.`,
            'site-root',
          )
          setActiveRun(null)
          const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
          setMessages(prev => [
            ...prev,
            {
              prompt: `Expand graph for Option ${choice}: ${chosen.title}`,
              reply: `${expanded.reply}${builtNames.length ? ` Added ${builtNames.join(', ')}.` : ''}`,
              siteSnapshot: compileReport.site,
              versionIndex: committedVersionIndex,
              processingElapsedMs:measuredElapsedMs,
              todo: {
                steps: expandSteps.map(s => s.label),
                stepItems: expandSteps.map(s => ({ ...s })),
                thoughts: [
                  'Every module owns its complete nested dependency graph and can be removed cleanly with one command.',
                ],
                durationMs,
              },
            },
          ])
        } catch (error) {
          if (expandAbort.signal.aborted) return
          const errMsg = error instanceof Error ? error.message : 'Unable to expand module graph.'
          const durationMs = Math.max(0, Math.round(performance.now() - startedAt))
          expandSteps[activeIdx] = {
            ...expandSteps[activeIdx],
            status: 'failed',
            durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
            error: errMsg,
          }
          addLog('error', 'Graph Compiler', errMsg)
          setNotice(errMsg)
          setActiveRun(null)
          const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
          setMessages(prev => [
            ...prev,
            {
              prompt: `Expand graph for Option ${choice}`,
              reply: errMsg,
              retryBaseVersion,
              processingElapsedMs:measuredElapsedMs,
              todo: {
                steps: expandSteps.map(s => s.label),
                stepItems: expandSteps.map(s => ({ ...s })),
                thoughts: ['Graph expansion paused before committing incomplete modules. Click Retry to run it again.'],
                durationMs,
                failed: true,
                retryAction: { kind: 'expand-graph', msgIndex, choice },
              },
            },
          ])
        } finally {
          if (activeAbortRef.current === expandAbort) activeAbortRef.current = null
          activeRunMetaRef.current = null
        }
      })()
      return
    }

    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex && m.abChoices ? { ...m, abChoices: { ...m.abChoices, selected: choice } } : m,
      ),
    )
    if (msg.abChoices.selected !== choice) {
      commitSite(chosen.site, `Option ${choice}: ${chosen.title}`, 'A/B Test', `Switched to option ${choice} (${chosen.title}).`)
    }
    triggerAbSpotlight(`Option ${choice}: ${chosen.title}`, baseForDiff, chosen.site)
  }

  return {handleChooseAB}
}
