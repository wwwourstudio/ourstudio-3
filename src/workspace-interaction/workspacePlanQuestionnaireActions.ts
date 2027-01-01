import type {Dispatch,SetStateAction,RefObject} from 'react'
import type {Site,Message,Version,SelectedElement,RetryAction,LogLevel} from '../builderData'
type Setter<T>=Dispatch<SetStateAction<T>>
import type {FollowUpOption} from '../followUps'
import type {BrandingTabId} from '../SiteBrandingCard'
import {BRAND_KIT_LEAF} from '../brandKitWorkflow'
import {resolveRepairQuestion,validRepairAnswer,applyRepairAnswer} from '../repairQuestion'
import type {workspacePlanRunActions} from '../workspacePlanRunActions'
type Scope={
 setHoverPreviewSite:Setter<Site|null>;setBrandingTab:Setter<BrandingTabId>;setLogoStudioOpen:Setter<boolean>;setSelectedItems:Setter<SelectedElement[]>;setMobilePanel:Setter<'chat'|'preview'>;setNotice:Setter<string>;chat:RefObject<HTMLDivElement|null>;runPrompt:(text:string,items?:SelectedElement[])=>void;setMessages:Setter<Message[]>;messages:Message[];activeRun:unknown;
 openGuidedBrandKit:(index?:number)=>Promise<void>;siteRef:RefObject<Site>;activeProjectIdRef:RefObject<string>;currentRef:RefObject<number>;commitVerifiedLocalRepair:(base:Site,next:Site,label:string,ids:string[])=>boolean;runPlanFlow:ReturnType<typeof workspacePlanRunActions>['runPlanFlow'];addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void;handleChooseAB:(index:number,choice:'A'|'B')=>void
}
export function workspacePlanQuestionnaireActions({setHoverPreviewSite,setBrandingTab,setLogoStudioOpen,setSelectedItems,setMobilePanel,setNotice,chat,runPrompt,setMessages,messages,activeRun,openGuidedBrandKit,siteRef,activeProjectIdRef,currentRef,commitVerifiedLocalRepair,runPlanFlow,addLog,handleChooseAB}:Scope){
  function handleFollowUp(option: FollowUpOption) {
    setHoverPreviewSite(null)
    if (option.action === 'open-logo' || option.action === 'upload-logo') {
      setBrandingTab('logo')
      setLogoStudioOpen(true)
      setSelectedItems([])
      setMobilePanel('chat')
      setNotice('Opened Brand Kit — design a vector SVG logo or adjust site styles.')
      window.setTimeout(() => {
        if (chat.current) chat.current.scrollTop = chat.current.scrollHeight
      }, 40)
      return
    }
    const promptText = option.prompt?.trim() || option.label?.trim()
    if (!promptText) return
    setLogoStudioOpen(false)

    setMobilePanel('chat')
    runPrompt(promptText, [])
  }

  function handleAnswerClarifyingQuestion(msgIndex: number, qIndex: number, answer: string, isCustom = false) {
    const cleaned = answer.trim()
    if (!cleaned) return
    setMessages(prev =>
      prev.map((m, idx) => {
        if (idx !== msgIndex || !m.clarifyingQuestions) return m.localBuildPlan && !m.localBuildReceipt ? { ...m, localBuildPlan: undefined } : m
        return {
          ...m,
          clarifyingQuestions: m.clarifyingQuestions.map((q, qi) =>
            qi === qIndex ? { ...q, answered: cleaned, isCustom } : q,
          ),
        }
      }),
    )
  }

  function handleSubmitClarifyingQuestions(msgIndex: number) {
    const msg = messages[msgIndex]
    const questions = msg?.clarifyingQuestions
    if (!msg || !questions || !questions.length || activeRun) return
    if (!questions.every(q => Boolean(q.answered?.trim()))) {
      setNotice('Please answer every question before generating the plan.')
      return
    }
    if(msg.repairQuestion?.nodeId===BRAND_KIT_LEAF){void openGuidedBrandKit(msgIndex);return}
    if(msg.repairQuestion){
      const base=siteRef.current,binding=msg.repairQuestion
      const resolved=resolveRepairQuestion(base,activeProjectIdRef.current,currentRef.current,binding)
      if(!resolved){setNotice('This dependency changed. Open the current fix again.');return}
      const answer=questions[0].answered!.trim()
      const isSocial=resolved.node.issues.every(i=>i.code==='SOCIAL_URL_REQUIRED')
      const rejectSocial=()=>{setMessages(prev=>prev.map((m,i)=>i===msgIndex?{...m,clarifySubmitted:false,clarifyingQuestions:m.clarifyingQuestions?.map(q=>({...q,answered:undefined,isCustom:false,detail:'Enter the correct HTTPS profile URL for this platform. No incorrect URL has been applied.'}))}:m));setNotice('Enter the correct HTTPS profile URL for this platform. The question remains open.')}
      if(!validRepairAnswer(answer)){if(isSocial)rejectSocial();else setNotice('Provide the exact required value; an unknown or skipped answer cannot satisfy this dependency.');return}
      const candidate=applyRepairAnswer(base,activeProjectIdRef.current,currentRef.current,binding,answer)
      if(!candidate){
        if(isSocial)rejectSocial();else setNotice('Provide the exact required value. The question remains open.');return
      }
      if(candidate&&!commitVerifiedLocalRepair(base,candidate,'Applied exact owner answer',[binding.nodeId]))return
      setMessages(prev=>prev.map((m,i)=>i===msgIndex?{...m,clarifySubmitted:true,reply:candidate?'Exact owner answer applied and the local leaf rechecked.':'Your answer is recorded. This dependency still needs a qualified operation; no site change was made.'}:m))
      return
    }
    const answers = questions.map(q => ({ question: q.question, answer: q.answered!.trim() }))
    setMessages(prev =>
      prev.map((m, idx) => (idx === msgIndex ? { ...m, clarifySubmitted: true } : m)),
    )

    if (msg.clarifyAction) {
      runPlanFlow(
        'review',
        msg.clarifyAction.kind,
        msg.clarifyAction.originalPrompt,
        msg.clarifyAction.targetModuleType,
        Array.from(new Map([...(msg.clarifyAction.priorAnswers ?? []), ...answers].map(a => [a.question, a])).values()),
        msgIndex,
      )
      return
    }

    // Compiler/edit follow-up: show a concise readable PlanReviewCard before applying changes
    const nonKeep = answers.filter(a => a.answer !== 'Keep auto-fix')
    if (nonKeep.length === 0) {
      setNotice('Kept Dependency Map auto-fix.')
      addLog('info', 'Compiler', 'Confirmed all Dependency Map auto-fix assumptions.')
      return
    }
    setMessages(prev => [
      ...prev,
      {
        prompt: 'Submit follow-up answers',
        reply: 'Here is the plan based on your answers—approve when you are ready to run it.',
        planReview: {
          title: 'Apply follow-up adjustments',
          summary: `Update the current site according to your ${nonKeep.length} selected preference${nonKeep.length === 1 ? '' : 's'}.`,
          intent: 'edit',
          originalPrompt: nonKeep.map(a => `${a.answer} (regarding: "${a.question}")`).join('; '),
          decisions: answers,
          scopeItems: nonKeep.map(a => ({ label: a.answer, detail: a.question })),
          plannedSteps: [
            'Apply requested follow-up edits',
            'Generate Option A & Option B variations',
            'Auto-compile dependency map',
          ],
          status: 'pending',
          clarifyMsgIndex: msgIndex,
        },
      },
    ])
  }

  function handleEditClarifyingQuestions(msgIndex: number) {
    setMessages(prev =>
      prev.map((m, idx) => (idx === msgIndex ? { ...m, clarifySubmitted: false } : m.localBuildPlan && !m.localBuildReceipt ? { ...m, localBuildPlan: undefined } : m)),
    )
  }

  function handleApprovePlan(msgIndex: number) {
    const msg = messages[msgIndex]
    const plan = msg?.planReview
    if (!plan || plan.status !== 'pending' || activeRun) return
    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex && m.planReview
          ? { ...m, planReview: { ...m.planReview, status: 'approved' } }
          : m,
      ),
    )
    if (plan.intent === 'edit') {
      runPrompt(plan.originalPrompt)
      return
    }
    runPlanFlow(
      'build',
      plan.intent,
      plan.originalPrompt,
      plan.targetModuleType,
      plan.decisions,
      plan.clarifyMsgIndex,
      plan.plannedSteps,
    )
  }

  function handleAdjustPlanAnswers(msgIndex: number) {
    const msg = messages[msgIndex]
    const clarifyIdx = msg?.planReview?.clarifyMsgIndex
    setMessages(prev =>
      prev.map((m, idx) => {
        if (idx === msgIndex && m.planReview) {
          return { ...m, planReview: { ...m.planReview, status: 'dismissed' } }
        }
        if (typeof clarifyIdx === 'number' && idx === clarifyIdx) {
          return { ...m, clarifySubmitted: false }
        }
        return m
      }),
    )
  }

  function handleDismissPlan(msgIndex: number) {
    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex && m.planReview
          ? { ...m, planReview: { ...m.planReview, status: 'dismissed' } }
          : m,
      ),
    )
    setNotice('Plan dismissed — no changes were applied.')
  }

  function handleRetryAction(action: RetryAction) {
    if (activeRun) return
    if (action.kind === 'edit') {
      runPrompt(action.prompt)
      return
    }
    if (action.kind === 'plan') {
      runPlanFlow(
        action.phase,
        action.intent,
        action.originalPrompt,
        action.targetModuleType,
        action.answeredAssumptions,
        action.clarifyMsgIndex,
      )
      return
    }
    if (action.kind === 'expand-graph') {
      const targetMsg = messages[action.msgIndex]
      if (!targetMsg?.abChoices) return
      // Reset locked flag momentarily so Phase B expansion can replay cleanly
      setMessages(prev =>
        prev.map((m, idx) =>
          idx === action.msgIndex && m.abChoices
            ? { ...m, abChoices: { ...m.abChoices, locked: false } }
            : m,
        ),
      )
      window.setTimeout(() => handleChooseAB(action.msgIndex, action.choice), 0)
    }
  }

  return {handleFollowUp,handleAnswerClarifyingQuestion,handleSubmitClarifyingQuestions,handleEditClarifyingQuestions,handleApprovePlan,handleAdjustPlanAnswers,handleDismissPlan,handleRetryAction}
}
