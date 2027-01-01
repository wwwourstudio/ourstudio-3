import type {PromptScope,PromptContext,PromptSnapshot} from './types'
import {auth} from '../firebase'
import {getActivePage} from '../builderData'
import {matchRequirementReview} from '../builderComposerDrafts'
import {OWNER_LOCAL_ONLY} from '../localOnlyMode'
import {planLocalCapabilityBrief} from '../localCapabilityPlan'
import {isTodoListRequest,builderNextActions} from '../builderNextActions'
import {resolveRepairQuestion,typedRepairQuestionKind} from '../repairQuestion'
import {BRAND_KIT_LEAF} from '../brandKitWorkflow'
import {detectReleaseChatAction} from '../releaseChatAction'
import {graphSelectionShape} from '../selectedElementRole'
import {buildElementGraph} from '../elementGraph'
import {generalNewSiteScope} from '../generalDojoIntent'
import {originalLocalPrompt} from '../promptBrief'
export function routeRequirementPrompt({siteRef,checklist,checklistGraph,guest,pendingAttachment,selectedItems,setMessages,setPrompt,setMobilePanel,repairDraftRef,activeRun,localBuildBusy,authUser,activeProjectIdRef,currentRef,setRequestedTodo,chat,localMessagesRef,revealMapQuestion,setNotice,openGuidedBrandKit,verifiedAccountReady,cloudHydratedRef,hasDraft,openMapOwnerInput,handleInspectFromDepMap,startFirstDraftPair,runPlanFlow,builderDraftOptions}:Pick<PromptScope,'siteRef'|'checklist'|'checklistGraph'|'guest'|'pendingAttachment'|'selectedItems'|'setMessages'|'setPrompt'|'setMobilePanel'|'repairDraftRef'|'activeRun'|'localBuildBusy'|'authUser'|'activeProjectIdRef'|'currentRef'|'setRequestedTodo'|'chat'|'localMessagesRef'|'revealMapQuestion'|'setNotice'|'openGuidedBrandKit'|'verifiedAccountReady'|'cloudHydratedRef'|'hasDraft'|'openMapOwnerInput'|'handleInspectFromDepMap'|'startFirstDraftPair'|'runPlanFlow'|'builderDraftOptions'>,{incoming,text,overrideItems}:PromptContext):PromptSnapshot|undefined{
    const requirementReview=matchRequirementReview(text,siteRef.current,checklist,checklistGraph)
    if(!requirementReview&&!/^(?:add|create|make) (?:an? |the )?(?:about(?: us)?|contact) (?:section|page)\b/i.test(text)&&OWNER_LOCAL_ONLY&&guest&&!auth.currentUser&&siteRef.current.sourceKind==='axiom.local-preview.v2'&&!pendingAttachment&&!(overrideItems??selectedItems).length){
      const plan=planLocalCapabilityBrief(text)
      if(plan.requested.length||plan.excluded.length||plan.uncertain.length||plan.blocked.length){
        const unresolved=plan.uncertain.length||plan.blocked.length
        const reply=unresolved?'Some requested effects need clarification or are not qualified yet. Nothing was applied.':plan.requested.length?'Dojo can build the explicitly requested local capability graph. Review and verify it for this exact draft.':'Those effects remain excluded. Nothing was applied.'
        setMessages(prev=>[...prev,{prompt:text,reply,localCapabilityPlan:true}])
        setPrompt('');setMobilePanel('chat');return
      }
    }

    const repairDraft=repairDraftRef.current
    if(!repairDraft&&!activeRun&&!localBuildBusy&&!pendingAttachment&&!(overrideItems??selectedItems).length&&isTodoListRequest(text)&&(auth.currentUser?.uid??null)===(authUser?.uid??null)){
      setRequestedTodo({projectId:activeProjectIdRef.current,revision:currentRef.current,owner:authUser?.uid??null})
      setPrompt('');setMobilePanel('chat');requestAnimationFrame(()=>requestAnimationFrame(()=>{if(chat.current)chat.current.scrollTop=chat.current.scrollHeight}))
      return
    }
    if(!repairDraft){
      const pending=localMessagesRef.current.findIndex(m=>m.repairQuestion&&!m.clarifySubmitted&&m.clarifyingQuestions?.length&&resolveRepairQuestion(siteRef.current,activeProjectIdRef.current,currentRef.current,m.repairQuestion))
      if(pending>=0){revealMapQuestion(pending);setNotice('Answer or cancel the current dependency question first. Your unsent prompt is preserved.');return}
    }
    if(repairDraft){
      if(repairDraft.nodeId===BRAND_KIT_LEAF){void openGuidedBrandKit();return}
      if(activeRun||localBuildBusy){setNotice('Wait for the current request before submitting this leaf.');return}
      if(text!==repairDraft.prompt){setNotice('Scoped repair prompt changed. Reopen the exact fix to answer that leaf.');repairDraftRef.current=null;return}
      const resolved=resolveRepairQuestion(siteRef.current,activeProjectIdRef.current,currentRef.current,repairDraft)
      if(!resolved){setNotice('This leaf or revision changed. Open its current fix again.');repairDraftRef.current=null;return}
      setPrompt('');repairDraftRef.current=null
      setMessages(prev=>[...prev,{prompt:text,reply:'This exact dependency requires your answer. No assumed value has been applied.',repairQuestion:repairDraft,clarifyingQuestions:[{question:resolved.question.question,options:[],depNodeId:resolved.node.id,detail:resolved.question.detail}]}])
      return
    }
    const snapshotItems = overrideItems ? [...overrideItems] : [...selectedItems]
    const snapshotSite = siteRef.current

    const releaseAction=detectReleaseChatAction(text,snapshotItems.length>0)
    if(releaseAction){
      setPrompt('');setMobilePanel('chat')
      if(snapshotSite.buildPhase==='awaiting-clarification'){setMessages(prev=>[...prev,{prompt:text,reply:'Complete the required details and approve a draft before reviewing publishing.'}]);return}
      setMessages(prev=>[...prev,{prompt:text,reply:'Review the exact current revision and publishing requirements. No purchase or publication has been requested from a provider.',releaseChatAction:{kind:releaseAction,projectId:activeProjectIdRef.current,versionIndex:currentRef.current}}]);return
    }

    // A generated review prompt is an explicit request to inspect the exact current
    // missing dependency, not an instruction to invent copy or call a remote model.
    if(requirementReview){
      const node=requirementReview.node,owner=auth.currentUser?.uid??null
      if((snapshotItems.length&&!(snapshotItems.length===1&&snapshotItems[0].id===node?.elementId))||pendingAttachment||!hasDraft||!node||activeProjectIdRef.current!==checklist.projectId||currentRef.current!==checklist.revision||owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){
        setNotice('The exact current requirement could not be confirmed. Reopen its current suggestion; your draft is unchanged.');return
      }
      if(node.id===BRAND_KIT_LEAF||node.id==='leaf-brand-logo'){setPrompt('');void openGuidedBrandKit();return}
      if(guest&&!auth.currentUser&&typedRepairQuestionKind(node)){setPrompt('');openMapOwnerInput(node.id);return}
      const pageId=node.pageId??getActivePage(snapshotSite).id
      if(node.elementId&&['hero-title','hero-subtitle','footer-brand','about-body','footer-tagline'].includes(node.elementId)&&node.issues.some(i=>i.code==='EMPTY_COPY')&&graphSelectionShape(buildElementGraph(snapshotSite),node.elementId,pageId)?.kind==='text'){
        setMessages(prev=>[...prev,{prompt:text,reply:'What exact text should be used for '+node.label+'? Enter it in the existing text editor. Nothing has been changed.'}]);setPrompt('');handleInspectFromDepMap(node.elementId,pageId,'content');return
      }
      setMessages(prev=>[...prev,{prompt:text,reply:node.label+' needs your exact input. '+node.issues[0].message+' The current workspace does not have a qualified answer adapter for this requirement. No change was made; review the existing dependency map.'}]);setPrompt('');setMobilePanel('chat');return
    }

    // Use the same exact preview-first workflow from an empty builder composer.
    if (snapshotSite.buildPhase === 'awaiting-clarification') {
      if(!localMessagesRef.current.length&&!pendingAttachment&&!snapshotItems.length&&generalNewSiteScope(originalLocalPrompt(text))){
        startFirstDraftPair(text,activeProjectIdRef.current,auth.currentUser?.uid??null);return
      }
      runPlanFlow('auto', 'new-site', text)
      return
    }

    // Only an unchanged, still-current draft can open a requirement on Send.
    // Clicking the suggestion itself only fills the composer.
    if (!snapshotItems.length && !pendingAttachment && !overrideItems && hasDraft) {
      const suggestion = builderDraftOptions.find(d => d.prompt === text)
      const action = suggestion && builderNextActions(checklist).find(a => a.key === suggestion.key)
      if (action && action.item.action?.kind === 'map') {
        const node = checklistGraph?.nodeMap[action.item.action.nodeId]
        if (!node?.issues.length || activeProjectIdRef.current !== checklist.projectId ||
            currentRef.current !== checklist.revision || (auth.currentUser?.uid ?? null) !== (authUser?.uid ?? null)) return
        if (node.id === BRAND_KIT_LEAF || node.id === 'leaf-brand-logo') {
          setPrompt('')
          void openGuidedBrandKit()
          return
        }
        if (node.elementId && ['hero-title','hero-subtitle','footer-brand','about-body','footer-tagline'].includes(node.elementId)) {
          const pageId = node.pageId ?? getActivePage(snapshotSite).id
          if (graphSelectionShape(buildElementGraph(snapshotSite),node.elementId,pageId)?.kind === 'text') {
            setPrompt('')
            handleInspectFromDepMap(node.elementId,pageId,'content')
            return
          }
        }
        if (guest && typedRepairQuestionKind(node)) {
          setPrompt('')
          openMapOwnerInput(node.id)
          return
        }
      }
    }

  return {snapshotItems,snapshotSite}
}
