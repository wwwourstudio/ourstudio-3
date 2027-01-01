import type {PromptScope,PromptContext,PromptSnapshot} from './types'
import {planDojoGraphEdit} from '../dojoGraphEdit'
import {parseGoalPass} from '../localGoalPass'
import {detectFooterSocialRequest,normalizeFooterSocialLinks} from '../footerSocial'
import {scopeForSite} from '../generalDojoIntent'
import {planCapabilityRemoval,GENERAL_CAPABILITIES} from '../generalDojoGraph'
import {classifyChatIntent,cascadeDeleteModule} from '../modules'
import {detectInstallRequest} from '../capabilityInstallFlow'
import {getActivePage,getElementLabel,type Site} from '../builderData'
export function routeFeaturePrompt({pendingAttachment,hasDraft,executeTypedGraphEdit,setPrompt,setMobilePanel,setMessages,executeGoalPass,commitFooterSocialLinks,activeProjectIdRef,currentRef,commitSite,versionsRef,current,scopedModuleRemoval,setSelectedItems,setNoticeUndoIndex,setNotice,runPlanFlow,handleGenerateLogoPair,startAiImageTurn}:Pick<PromptScope,'pendingAttachment'|'hasDraft'|'executeTypedGraphEdit'|'setPrompt'|'setMobilePanel'|'setMessages'|'executeGoalPass'|'commitFooterSocialLinks'|'activeProjectIdRef'|'currentRef'|'commitSite'|'versionsRef'|'current'|'scopedModuleRemoval'|'setSelectedItems'|'setNoticeUndoIndex'|'setNotice'|'runPlanFlow'|'handleGenerateLogoPair'|'startAiImageTurn'>,{incoming,text,overrideItems}:PromptContext,{snapshotItems,snapshotSite}:PromptSnapshot):void{
    let graphEdit:ReturnType<typeof planDojoGraphEdit>=null
    if(!pendingAttachment&&hasDraft){try{graphEdit=planDojoGraphEdit(snapshotSite,snapshotItems,text)}catch{graphEdit={question:'I could not inspect the current element graph. Reopen the current page or choose another exact element.'}}}
    if(graphEdit?.plan){void executeTypedGraphEdit(snapshotSite,graphEdit.plan,text,incoming);return}
    if(graphEdit?.question){setPrompt('');setMobilePanel('chat');setMessages(prev=>[...prev,{prompt:text,reply:graphEdit.question+' Your draft is unchanged.'}]);return}

    const goalPass=!pendingAttachment&&!snapshotItems.length&&hasDraft?parseGoalPass(text,snapshotSite):null
    if(goalPass){void executeGoalPass(text,goalPass,undefined,undefined,incoming);return}

    const socialNetworks=detectFooterSocialRequest(text,snapshotItems.length>0)
    if(socialNetworks!==null){
      setPrompt('');setMobilePanel('chat')
      const links=normalizeFooterSocialLinks(snapshotSite.footerSocialLinks)
      for(const platform of socialNetworks)if(!links.some(l=>l.platform===platform))links.push({platform,url:''})
      if(!commitFooterSocialLinks(links))return
      setMessages(prev=>[...prev.map(m=>m.footerSocialRequest?.status==='pending'?{...m,footerSocialRequest:{...m.footerSocialRequest,status:'cancelled' as const}}:m),{prompt:text,reply:'Choose the social platforms and enter their actual profile URLs. Requested links remain unresolved until valid; no profiles are guessed.',footerSocialRequest:{projectId:activeProjectIdRef.current,versionIndex:currentRef.current,status:'pending',links}}])
      return
    }

    // Remove only a declared planning branch, never installed records.
    const planRemoval=!snapshotItems.length&&/^\s*(?:please\s+)?remove ([a-z][a-z0-9-]{0,47}) from (?:the )?plan[.!]?\s*$/i.exec(text)
    if(planRemoval&&snapshotSite.dojoIntent){
      const id=planRemoval[1].toLowerCase()
      setPrompt('')
      try{
        const scope=scopeForSite(snapshotSite)!
        if(scope.installed.includes(id))throw Error('This capability is installed. Review its removal and preserve its data separately.')
        const change=planCapabilityRemoval(scope,id)
        if(!change.allowed)throw Error(change.reason)
        const next={...snapshotSite,dojoIntent:{...change.scope,installed:[]}}
        commitSite(next,'Updated functional plan','Dojo','Removed only the requested planning branch; installed records unchanged.')
        setMessages(prev=>[...prev,{prompt:text,reply:'Removed '+id+' from the plan. No installed data or endpoints were changed.',versionIndex:currentRef.current}])
      }catch(err){setMessages(prev=>[...prev,{prompt:text,reply:err instanceof Error?err.message:'Review the exact capability in the map.'}])}
      return
    }
    const planAddition=!snapshotItems.length&&/^\s*(?:please\s+)?add ([a-z][a-z0-9-]{0,47}) to (?:the )?plan[.!]?\s*$/i.exec(text)
    if(planAddition&&snapshotSite.dojoIntent){
      const id=planAddition[1].toLowerCase()
      setPrompt('')
      if(!GENERAL_CAPABILITIES.some(c=>c.id===id)){
        setMessages(prev=>[...prev,{prompt:text,reply:'That capability needs a functional contract before Dojo can add it. Nothing was installed.'}]);return
      }
      const scope=scopeForSite(snapshotSite)!
      if(scope.requested.includes(id)||scope.installed.includes(id)){setMessages(prev=>[...prev,{prompt:text,reply:'That capability is already in the functional graph.'}]);return}
      const next={...snapshotSite,dojoIntent:{...scope,requested:[...scope.requested,id].sort(),installed:[],excluded:(scope.excluded??[]).filter(x=>x!==id),uncertain:(scope.uncertain??[]).filter(x=>x!==id),answers:[...(scope.answers??[]).filter(x=>x.id!==id),{id,decision:'include' as const}]}}
      commitSite(next,'Updated functional plan','Dojo','Declared a new capability and its dependent requirements; no endpoint connected.')
      setMessages(prev=>[...prev,{prompt:text,reply:'Added '+id+' to the plan, including its dashboard and prerequisite requirements. It is not installed or connected yet.',versionIndex:currentRef.current}])
      return
    }
    // Intercept modular lifecycle intents strictly inside Studio chat
    const intent = classifyChatIntent(text, snapshotSite, snapshotItems.length > 0)
    const existingBindings = versionsRef.current[currentRef.current]?.capabilityBindings
    if(intent.kind==='delete-module' && existingBindings?.active.some(b=>b.id===intent.module.id)){
      const sameType=(snapshotSite.modules??[]).filter(m=>m.type===intent.module.type && existingBindings.active.some(b=>b.id===m.id))
      if(sameType.length>1){
        const exact=sameType.filter(m=>text.toLowerCase().includes(m.name.toLowerCase())||text.toLowerCase().includes(m.id.toLowerCase()))
        if(exact.length!==1 || exact[0].id!==intent.module.id){setPrompt('');setMessages(prev=>[...prev,{prompt:text,reply:'Which exact capability should I remove? '+sameType.map(m=>m.name+' ('+m.id+')').join(', ')+'. Type its exact name or route.'}]);return}
      }
    }
    const removalId = intent.kind==='delete-module' && existingBindings?.active.some(b=>b.id===intent.module.id)
      ? intent.module.id
      : snapshotItems.length===0 && /^\s*(?:please\s+)?(?:remove|delete|uninstall)\s+(?:the\s+)?contact(?:\s+link)?[.!]?\s*$/i.test(text) && existingBindings?.active.some(b=>b.id==='contact-link') ? 'contact-link' : null
    if(removalId){
      setPrompt('');setMessages(prev=>[...prev,{prompt:text,reply:'Confirm removal of this local preview capability and its dependent UI. The prior configuration will be archived; no business records or cloud data will be deleted.',capabilityRemove:{id:removalId,projectId:activeProjectIdRef.current,versionIndex:currentRef.current,status:'pending'}}]);return
    }
    const installKind=detectInstallRequest(text,snapshotItems.length>0)
    if(installKind){
      setPrompt('');setMobilePanel('chat')
      setMessages(prev=>[...prev,{prompt:text,reply:'Dojo can assemble the verified local capability recipe after you answer the required questions. No production adapter is connected.',dependencyTimeline:{context:'capability-preview',state:'waiting',steps:['complete','waiting','pending','unavailable']},capabilityInstall:{kind:installKind,projectId:activeProjectIdRef.current,versionIndex:currentRef.current,status:'pending'}}]);return
    }

    if (intent.kind === 'delete-module') {
      const undoIdx = current
      let nextIntent:Site['dojoIntent']
      try{nextIntent=scopedModuleRemoval(snapshotSite,intent.module.id)}catch(err){setPrompt('');setMessages(prev=>[...prev,{prompt:text,reply:err instanceof Error?err.message:'Required dependency cannot be removed.'}]);return}
      const { site: prunedSite, removedModule, removedDependencyCount } = cascadeDeleteModule(snapshotSite, intent.module.id)
      if (removedModule) {
        setPrompt('')

        setSelectedItems([])
        commitSite(
          {...prunedSite,...(nextIntent?{dojoIntent:nextIntent}:{})},
          `Removed ${removedModule.name} (${removedDependencyCount} deps)`,
          'Cascade Delete',
          `Removed ${removedModule.name} and ${removedDependencyCount} connected dependencies cleanly.`,
          'site-root',
        )
        setNoticeUndoIndex(undoIdx)
        setNotice(`Removed ${removedModule.name} and ${removedDependencyCount} connected dependencies.`)
        setMessages(prev => [
          ...prev,
          {
            prompt: text,
            reply: `Removed ${removedModule.name} and ${removedDependencyCount} connected dependencies. App Core and your other pages were left untouched.`,
            siteSnapshot: prunedSite,
            versionIndex: versionsRef.current.length,
            deletedModule: {
              name: removedModule.name,
              dependencyCount: removedDependencyCount,
              undoVersionIndex: undoIdx,
            },
          },
        ])
        return
      }
    }
    if (intent.kind === 'new-site') {
      runPlanFlow('auto', 'new-site', text, intent.suggestedModuleType ?? undefined)
      return
    }
    if (intent.kind === 'add-module') {
      runPlanFlow('auto', 'add-module', text, intent.moduleType)
      return
    }

    // Intercept natural logo requests when no non-brand element is focused
    const wantsLogo =
      /\b(custom logo|new logo|create logo|make.*logo|brand mark|wordmark|logo options|a\/b logo)\b/i.test(text) &&
      (snapshotItems.length === 0 || snapshotItems.every(item => item.id === 'brand' || item.id === 'footer-brand'))

    if (wantsLogo) {
      setPrompt('')
      handleGenerateLogoPair({
        text: snapshotSite.textOverrides.brand || 'NORTHLINE',
        font: snapshotSite.logo?.kind === 'custom' ? snapshotSite.logo.font : 'manrope',
        accent: snapshotSite.logo?.kind === 'custom' ? snapshotSite.logo.accent : snapshotSite.accent,
        textColor: snapshotSite.logo?.kind === 'custom' ? snapshotSite.logo.textColor : '#ffffff',
      })
      return
    }

    // Intercept explicit AI image generation requests in chat (avoid hijacking general edit follow-ups)
    const wantsImageGen =
      /\b(generate|create|regenerate)\b.*\b(image|photo|picture|artwork)\b|\bai\s+(image|photo|picture)\b|\bnew\s+(hero|card)\s+(image|photo|picture)\b/i.test(text) &&
      !/\b(logo|wordmark|brand mark)\b/i.test(text)
    if (wantsImageGen) {
      const selectedMedia = snapshotItems.find(item => item.kind === 'media')
      const targetId = selectedMedia?.id ?? (/\bcard\b/i.test(text) ? `card-${snapshotSite.journeys[0]?.id || 'dolomites'}-img` : 'hero-img')
      const targetLabel = selectedMedia?.label ?? getElementLabel(targetId)
      setPrompt('')
      startAiImageTurn(text, targetId, targetLabel, 0)
      return
    }

    // Dojo owns the entire composer. Unsupported edits ask for exact input,
    // rather than routing private project state to the legacy always-503 API.
    const question=graphEdit?.question??(snapshotItems.length?'What should change in '+snapshotItems.map(item=>item.label).join(', ')+'?':'I could not identify a change I can verify on '+getActivePage(snapshotSite).name+'. What should look or work differently? For a site-wide repair, say “Check and fix”.')
    setPrompt('');setMobilePanel('chat');setMessages(prev=>[...prev,{prompt:text,reply:question+' Your draft is unchanged.'}])

}
