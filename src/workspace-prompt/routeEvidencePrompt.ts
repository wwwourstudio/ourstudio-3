import type {PromptScope,PromptContext,PromptSnapshot} from './types'
import {auth} from '../firebase'
import {getActivePage} from '../builderData'
import {buildDependencyMap} from '../dependencyMap'
import {siteRepairChatIntent,selectedRepairIds,isQualityRequest,isFeaturesRequest,isFixSelected,availableFeaturePrompts} from '../dojoQuality'
import {compoundRepairIntent,isNextPillQuestion,classifyEvidenceQuestion,snapshotSiteEvidence,resolveEvidenceRepair} from '../dojoEvidenceQuestion'
import {builderComposerDrafts} from '../builderComposerDrafts'
import {isTodoListRequest} from '../builderNextActions'
import {runDojoSiteEvidence} from '../dojoSiteEvidenceClient'
import {runDojoResearch} from '../neoResearchClient'
import {researchReply} from '../neoResearch'
export function routeEvidencePrompt({selectedItems,pendingAttachment,repairDraftRef,hasDraft,siteRef,responsiveEvidenceRef,executeSiteNeoDag,setMessages,setPrompt,setMobilePanel,activeProject,executeGoalPass,checklistGraph,checklist,authUser,verifiedAccountReady,cloudHydratedRef,setNotice,activeProjectIdRef,currentRef,localBuildLock,setLocalBuildBusy}:Pick<PromptScope,'selectedItems'|'pendingAttachment'|'repairDraftRef'|'hasDraft'|'siteRef'|'responsiveEvidenceRef'|'executeSiteNeoDag'|'setMessages'|'setPrompt'|'setMobilePanel'|'activeProject'|'executeGoalPass'|'checklistGraph'|'checklist'|'authUser'|'verifiedAccountReady'|'cloudHydratedRef'|'setNotice'|'activeProjectIdRef'|'currentRef'|'localBuildLock'|'setLocalBuildBusy'>,{incoming,text,overrideItems}:PromptContext):boolean{
  let handled=true
  function route(){
    // A whole-site repair request uses the same bounded, independently
    // verified executor as Check & Fix. Do this before narrow edit parsing,
    // which cannot infer a single element from an intentionally broad goal.
    const siteRepair=siteRepairChatIntent(text)
    if(siteRepair&&!pendingAttachment&&!repairDraftRef.current&&hasDraft){
      const selection=overrideItems??selectedItems,base=siteRef.current
      const graph=buildDependencyMap(base,undefined,responsiveEvidenceRef.current)
      const explicitlyWholeSite=/\b(?:site|website|draft|everything|all)\b/i.test(text)
      if(selection.length&&!explicitlyWholeSite&&siteRepair==='repair'){
        const nodeIds=selectedRepairIds(base,graph,selection)
        if(!nodeIds.length){setMessages(prev=>[...prev,{prompt:text,reply:'The selected element has no measured repair I can apply. What looks wrong with '+selection.map(item=>item.label).join(', ')+'? Your draft is unchanged.'}]);setPrompt('');setMobilePanel('chat');return}
        void executeSiteNeoDag('repair',{source:'chat',text,submittedPrompt:incoming,scopeLabel:'selected elements',nodeIds});return
      }
      if(!selection.length||explicitlyWholeSite||siteRepair==='audit'){
        void executeSiteNeoDag(siteRepair,{source:'chat',text,submittedPrompt:incoming,...(siteRepair==='audit'?{quality:true}:{scopeLabel:'the current website'})});return
      }
    }
    const compound=compoundRepairIntent(text)
    if(compound&&!pendingAttachment&&!repairDraftRef.current&&!(overrideItems??selectedItems).length&&hasDraft){
      const notes=[...(compound.brand?[compound.brand===siteRef.current.title||compound.brand===activeProject.name?'The requested brand name is already present.':'Brand name requested: '+compound.brand+'. The exact rename is a separate verified leaf; no name was assumed or overwritten.']:[]),...compound.needs.map(goal=>'I cannot yet verify '+goal.goal+'. No replacement was made.')]
      void executeGoalPass(text,{kind:'repair',repair:'all'},undefined,notes.join(' '),incoming);setMobilePanel('chat');return
    }
    if(isNextPillQuestion(text)&&hasDraft&&!pendingAttachment&&!repairDraftRef.current){
      const base=siteRef.current,page=getActivePage(base),graph=checklistGraph??buildDependencyMap(base),suggestions=builderComposerDrafts(base,checklist,overrideItems??selectedItems,'unknown',graph)
      const labels=suggestions.filter(s=>s.key!=='features:catalog').slice(0,4).map(s=>s.label)
      setMessages(prev=>[...prev,{prompt:text,reply:'For '+page.name+', I recommend '+(labels.length?labels.join('; '):'Add New Features')+'. These suggestions reflect the current graph and can prefill one exact next task. Add New Features stays last. Nothing is sent or changed until you choose and send a request.'}]);setPrompt('');setMobilePanel('chat');return
    }
    const evidenceQuestion=classifyEvidenceQuestion(text,siteRef.current,(overrideItems??selectedItems).length>0)
    if(evidenceQuestion.kind==='greeting'&&!pendingAttachment&&!repairDraftRef.current){
      const graph=buildDependencyMap(siteRef.current,undefined,responsiveEvidenceRef.current)
      setMessages(prev=>[...prev,{prompt:text,reply:'Hi, I’m Dojo. '+(hasDraft?'I’m looking at your '+getActivePage(siteRef.current).name+' page. The current draft has '+graph.errorCount+' errors and '+graph.warningCount+' warnings.':'Tell me what you want to build.')+' Ask me about this draft or a public topic.'}]);setPrompt('');setMobilePanel('chat');return
    }
    if(evidenceQuestion.kind!=='none'&&evidenceQuestion.kind!=='greeting'&&!pendingAttachment&&!repairDraftRef.current&&!isTodoListRequest(text)&&!isQualityRequest(text)){
      if(evidenceQuestion.kind==='blocked'){setMessages(prev=>[...prev,{prompt:text,reply:evidenceQuestion.reason}]);setPrompt('');return}
      const user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current
      if(owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){setNotice('Verify your current workspace first. Your prompt is unchanged.');return}
      const currentScope=()=>auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version
      const controller=new AbortController();const cancelIfHidden=()=>{if(document.visibilityState!=='visible')controller.abort()};document.addEventListener('visibilitychange',cancelIfHidden)
      const basis=siteRef.current
      const selection=(overrideItems??selectedItems).map(x=>x.id)
      const localGraph=evidenceQuestion.kind==='site'?buildDependencyMap(basis,undefined,responsiveEvidenceRef.current):null
      const requestedRepair=evidenceQuestion.kind==='site'&&evidenceQuestion.repair&&localGraph?resolveEvidenceRepair(text,evidenceQuestion.repair,basis,localGraph,selection):null
      if(requestedRepair?.ambiguous){setMessages(prev=>[...prev,{prompt:text,reply:'I could not find one matching page in this draft. Available pages: '+(basis.pages??[]).map(p=>p.name).join(', ')+'. Which one needs repair? No change made.'}]);setPrompt('');return}
      if(requestedRepair&&localGraph){
        const nodeIds=requestedRepair.nodeIds.filter(id=>{
          const node=localGraph.nodeMap[id]
          return /^leaf-[a-z0-9-]{1,150}$/.test(id)&&!!node?.elementId&&node.issues.length>0&&node.issues.every(i=>['FONT_SIZE_BOUNDS','CONTRAST_FAIL','CONTRAST_LOW'].includes(i.code))
        }).slice(0,16)
        if(nodeIds.length){void executeSiteNeoDag('repair',{source:'chat',text,submittedPrompt:incoming,scopeLabel:requestedRepair.pageName??'selected elements',nodeIds:requestedRepair.nodeIds});return}
      }
      if(requestedRepair&&!requestedRepair.nodeIds.length){setMessages(prev=>[...prev,{prompt:text,reply:'I inspected '+(requestedRepair.pageName??'the selected elements')+'. The current dependency graph shows no failing leaf in that scope. Tell me what looks wrong and I can check that exact behavior; no change was made.'}]);setPrompt('');return}
      localBuildLock.current=true;setLocalBuildBusy(true);setNotice(evidenceQuestion.kind==='site'?'Dojo is checking the current site graph…':'Dojo is researching public sources…');setMobilePanel('chat');setPrompt('')
      void (async()=>{try{
        if(evidenceQuestion.kind==='site'){
          const snapshot=snapshotSiteEvidence(basis.title,localGraph!)
          const scopedSnapshot=requestedRepair?{...snapshot,nodes:snapshot.nodes.filter(n=>requestedRepair.nodeIds.includes(n.id))}:snapshot
          const receipt=await runDojoSiteEvidence(evidenceQuestion.question,scopedSnapshot,requestedRepair?.nodeIds??selection,controller.signal)
          if(currentScope()&&!controller.signal.aborted)setMessages(prev=>[...prev,{prompt:text,reply:(requestedRepair?'I inspected '+(requestedRepair.pageName??'the selected elements')+'; '+requestedRepair.nodeIds.length+' failing dependencies are in this scope. ':'')+receipt.summary,siteEvidenceReceipt:receipt}])
        }else{
          const receipt=await runDojoResearch(evidenceQuestion.intent,controller.signal)
          if(currentScope()&&!controller.signal.aborted)setMessages(prev=>[...prev,{prompt:text,reply:researchReply(receipt),researchReceipt:receipt}])
        }
      }catch(e){if(currentScope()&&!controller.signal.aborted)setMessages(prev=>[...prev,{prompt:text,reply:e instanceof Error?e.message:'Dependency Neo evidence retrieval did not finish. Your draft is unchanged.'}])}finally{document.removeEventListener('visibilitychange',cancelIfHidden);localBuildLock.current=false;setLocalBuildBusy(false)}})();return
    }

    if(!pendingAttachment&&!repairDraftRef.current&&hasDraft&&(isQualityRequest(text)||isFeaturesRequest(text)||isFixSelected(text))){
      const pageSelection=overrideItems??selectedItems,base=siteRef.current,graph=checklistGraph??buildDependencyMap(base),owner=auth.currentUser?.uid??null;
      if(activeProjectIdRef.current!==checklist.projectId||currentRef.current!==checklist.revision||owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){setNotice('The draft changed. Reopen the current page.');return}
      if(isFixSelected(text)){
        const nodeIds=selectedRepairIds(base,graph,pageSelection);
        if(nodeIds.length){void executeGoalPass(text,{kind:'repair',repair:'all',nodeIds},undefined,undefined,incoming);return}
        setMessages(prev=>[...prev,{prompt:text,reply:'No eligible deterministic repair is recorded on the selected element. Select a measured invalid leaf or request a site quality review.'}]);
      }else if(isQualityRequest(text)){
        void executeSiteNeoDag('audit',{source:'chat',text,submittedPrompt:incoming,quality:true});return
      }else{
        const available=availableFeaturePrompts(base);setMessages(prev=>[...prev,{prompt:text,reply:available.length?'Available new draft features: '+available.map(x=>x.name).join(', ')+'. Choose one by typing its exact Add command. Owner records and any live service connections still require verification.':'All currently qualified draft feature recipes are installed, excluded or awaiting an owner decision. No feature was added.',featureSuggestions:available,versionIndex:currentRef.current}]);
      }
      setPrompt('');setMobilePanel('chat');return
    }
    handled=false
  }
  route()
  return handled
}
