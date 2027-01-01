import type {PromptScope,PromptContext,PromptSnapshot} from './types'
import {auth} from '../firebase'
import {parseProjectGraphRequest} from '../project-graph/plan'
import {allowsExistingGuestStyleEdit} from './guestStyleRouteAdmission'
import {planComponentCodeRequest,validComponentPlacement,type ComponentPlacement} from '../dojoComponentGraph'
import {getActivePage} from '../builderData'
import {asksEngineeringNotes,dojoEngineeringNotesReply} from '../dojoEngineeringNotes'
import {isGraphPairRequest} from '../dojoGraphPair'
import {isGithubAuditRequest,parseGithubAuditIntent,githubAuditReply} from '../neoGithubAudit'
import {runGithubAudit} from '../neoGithubAuditClient'
import {parseTutorialSkillCommand,techniqueScope,intakeTutorialReference,applyVerifiedHeroTrace} from '../neoTechniqueClient'
import {canonicalJson} from '../releaseProtocol'
import {isAxiomChatCommand,parseAxiomChatCommand,runAxiomChat,axiomChatReply,specialistHelp} from '../axiomBrowserRuntime/chat'
export function routeSpecialPrompt({guest,selectedItems,pendingAttachment,repairDraftRef,setPrompt,setMobilePanel,localBuildLock,setLocalBuildBusy,projectGraphWorkspace,setMessages,activeProjectIdRef,currentRef,siteRef,hasDraft,authUser,verifiedAccountReady,cloudHydratedRef,setNotice,startGraphPair,goalPassOwnerReady,commitSite}:Pick<PromptScope,'guest'|'selectedItems'|'pendingAttachment'|'repairDraftRef'|'setPrompt'|'setMobilePanel'|'localBuildLock'|'setLocalBuildBusy'|'projectGraphWorkspace'|'setMessages'|'activeProjectIdRef'|'currentRef'|'siteRef'|'hasDraft'|'authUser'|'verifiedAccountReady'|'cloudHydratedRef'|'setNotice'|'startGraphPair'|'goalPassOwnerReady'|'commitSite'>,{incoming,text,overrideItems}:PromptContext):boolean{
  let handled=true
  function route(){
    const projectRequest=!pendingAttachment&&!repairDraftRef.current&&!(overrideItems??selectedItems).length?parseProjectGraphRequest(text):null
    if(projectRequest&&!allowsExistingGuestStyleEdit(projectRequest,text,siteRef.current,guest&&!authUser&&!auth.currentUser,hasDraft)){setPrompt('');setMobilePanel('chat');localBuildLock.current=true;setLocalBuildBusy(true);void projectGraphWorkspace.handlePrompt(text).finally(()=>{localBuildLock.current=false;setLocalBuildBusy(false)});return}
    const component=planComponentCodeRequest(text)
    if(component){setPrompt('');if(component.kind==='clarify'){setMessages(prev=>[...prev,{prompt:incoming,reply:component.question}]);return}
     const owner=auth.currentUser,project=activeProjectIdRef.current,version=currentRef.current,base=siteRef.current,c=new AbortController();localBuildLock.current=true;setLocalBuildBusy(true);const current=()=>auth.currentUser===owner&&activeProjectIdRef.current===project&&currentRef.current===version&&siteRef.current===base&&!c.signal.aborted
     setMessages(prev=>[...prev,{prompt:incoming,reply:'Dojo planned '+component.graph.leaves.length+' reusable source leaves. Neo workers are writing the component.'}])
     void import('../runNeoComponentGraph').then(m=>m.runNeoComponentGraph(base,project,version,owner?.uid??null,component.graph,current,c.signal,undefined,event=>{if(current())setMessages(prev=>[...prev,{prompt:'',reply:event.message,speaker:event.speaker}])})).then(output=>{if(current()){const placement:ComponentPlacement={id:'generated-'+component.graph.component.toLowerCase(),pageId:getActivePage(base).id,graph:component.graph,receiptDigest:output.report.planDigest};if(!validComponentPlacement(placement)||(base.generatedComponents??[]).some(p=>p.id===placement.id)){setMessages(prev=>[...prev,{prompt:'',reply:'The component name is already used or the graph did not qualify. No draft changed.'}]);return}commitSite({...base,generatedComponents:[...(base.generatedComponents??[]),placement]},'Added reusable component '+component.graph.component,'Dojo / Neo','Actual scoped worker leaf receipts for generated source modules; rendered draft, not published.');setMessages(prev=>[...prev,{prompt:'',reply:'Neo produced '+output.files.length+' modular code leaves and added the reusable component to this page’s dependency graph. Nothing has been published.'}])}}).catch(e=>{if(current())setMessages(prev=>[...prev,{prompt:'',reply:e instanceof Error?e.message:'Component code generation unavailable.'}])}).finally(()=>{localBuildLock.current=false;setLocalBuildBusy(false)});return}
    if(asksEngineeringNotes(text)){setMessages(prev=>[...prev,{prompt:incoming,reply:dojoEngineeringNotesReply(),versionIndex:currentRef.current}]);setPrompt('');return}
    if(hasDraft&&!pendingAttachment&&!repairDraftRef.current&&isGraphPairRequest(text)){void startGraphPair(text,[...(overrideItems??selectedItems)],true,incoming);return}

    if(isGithubAuditRequest(text)&&!pendingAttachment&&!(overrideItems??selectedItems).length&&!repairDraftRef.current){
      const intent=parseGithubAuditIntent(text);
      if(!intent){setMessages(prev=>[...prev,{prompt:text,reply:'Enter the exact public repository, for example “Audit GitHub owner/repository” or “Audit GitHub owner/repository #38”. This only reads public metadata.'}]);setPrompt('');return}
      const user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current;
      if(owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){setNotice('Verify your current workspace first. Your prompt is unchanged.');return}
      const currentScope=()=>auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version;
      const controller=new AbortController(),cancelIfHidden=()=>{if(document.visibilityState!=='visible')controller.abort()};document.addEventListener('visibilitychange',cancelIfHidden);
      localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Dojo is inspecting public GitHub checks…');setMobilePanel('chat');setPrompt('');
      void (async()=>{try{const receipt=await runGithubAudit(intent,controller.signal);if(currentScope()&&!controller.signal.aborted)setMessages(prev=>[...prev,{prompt:text,reply:githubAuditReply(receipt),githubAuditReceipt:receipt}]);}catch(e){if(currentScope())setMessages(prev=>[...prev,{prompt:text,reply:e instanceof Error?e.message:'GitHub audit unavailable. Nothing changed.'}])}finally{document.removeEventListener('visibilitychange',cancelIfHidden);localBuildLock.current=false;setLocalBuildBusy(false)}})();return
    }

    const tutorialCommand=parseTutorialSkillCommand(text)
    if(tutorialCommand&&!pendingAttachment&&!repairDraftRef.current&&!(overrideItems??selectedItems).length&&hasDraft){
      const user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,base=siteRef.current,basis=canonicalJson(base)
      if(!goalPassOwnerReady(owner)){setNotice('Verify the current draft first. Your prompt is unchanged.');return}
      const controller=new AbortController(),hidden=()=>{if(document.visibilityState!=='visible')controller.abort()};document.addEventListener('visibilitychange',hidden)
      const currentScope=()=>!controller.signal.aborted&&auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version&&canonicalJson(siteRef.current)===basis
      localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Dojo is assigning Neo tutorial skill work…');setPrompt('');setMobilePanel('chat')
      void(async()=>{try{
       const scope=await techniqueScope(owner,project)
       if(tutorialCommand.kind==='reference'){
        const study=await intakeTutorialReference(scope,tutorialCommand.url,controller.signal)
        if(currentScope())setMessages(prev=>[...prev,{prompt:text,reply:'I retained '+study.job.title+' as an individual Neo study graph. Public reference metadata only; source rights and executable reconstruction are not verified.',tutorialStudy:{reference:study.job.reference,logicalInstanceId:study.job.logicalInstanceId,graph:study.graph}}])
       }else{
        const page=getActivePage(base),target=page.sections.includes('hero')?page:base.pages?.find(p=>p.sections.includes('hero'))
        if(!target)throw Error('Technique hero target unavailable.')
        const result=await applyVerifiedHeroTrace(base,target.id,scope,controller.signal)
        if(currentScope()){
         commitSite(result.site,'Applied verified original hero trace','Dojo / Neo','Independent numeric and exact rendered composition passed. No tutorial completion or release claimed.','leaf-neo-hero-trace')
         setMessages(prev=>[...prev,{prompt:text,reply:(result.reused?'I reused the retained original Neo recipe without recomputing it. ':'Neo qualified the original numeric recipe. ')+ 'The sampled-path technique is now rendered on '+target.name+'. The decorative trace uses local numeric output with reduced-motion support. Existing content was preserved. This is not a completed tutorial reconstruction.',versionIndex:currentRef.current,tutorialStudy:{reference:'OurStudio original',logicalInstanceId:result.jobId,graph:result.graph.map(n=>({...n,state:'verified' as const}))}}])
        }
       }
      }catch(e){if(currentScope())setMessages(prev=>[...prev,{prompt:text,reply:e instanceof Error?e.message:'Tutorial dependency unavailable. Your draft is unchanged.'}])}finally{document.removeEventListener('visibilitychange',hidden);localBuildLock.current=false;setLocalBuildBusy(false)}})();return
    }

    if(isAxiomChatCommand(text)&&!pendingAttachment&&!(overrideItems??selectedItems).length&&!repairDraftRef.current){
      const request=parseAxiomChatCommand(text)
      if(!request){setMessages(prev=>[...prev,{prompt:text,reply:specialistHelp}]);setPrompt('');setMobilePanel('chat');return}
      const user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current
      if(owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){setNotice('Verify your current workspace first. Your prompt is unchanged.');return}
      let foreground=true
      const cancelIfHidden=()=>{if(document.visibilityState!=='visible')foreground=false}
      document.addEventListener('visibilitychange',cancelIfHidden)
      const currentScope=()=>foreground&&auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version
      localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Dojo is running the installed Axiom model…');setMobilePanel('chat');setPrompt('')
      void (async()=>{try{const receipt=await runAxiomChat(request,currentScope);if(currentScope())setMessages(prev=>[...prev,{prompt:text,reply:axiomChatReply(receipt),axiomChatReceipt:receipt}])}catch(e){if(currentScope())setMessages(prev=>[...prev,{prompt:text,reply:e instanceof Error?e.message:'Local model execution did not finish. Your draft is unchanged.'}])}finally{document.removeEventListener('visibilitychange',cancelIfHidden);localBuildLock.current=false;setLocalBuildBusy(false)}})();return
    }

    handled=false
  }
  route()
  return handled
}
