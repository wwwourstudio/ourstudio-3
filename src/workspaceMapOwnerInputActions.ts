import type {RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site,Message,Version,SelectedElement,LogEntry,LogLevel} from './builderData'
import type {Set,ComparisonMutationScope} from './workspaceComparisonTypes'
import {auth} from './firebase'
import {buildDependencyMap} from './dependencyMap'
import {BRAND_KIT_LEAF} from './brandKitWorkflow'
import {draftRepairQuestion,resolveRepairQuestion,typedRepairQuestionKind,type RepairQuestionBinding} from './repairQuestion'
import {queueQuestionBlock as composerQuestionBlock} from './promptQueue'

type Scope={activeRun:unknown;localBuildBusy:boolean;setNotice:Set<string>;siteRef:RefObject<Site>;activeProjectIdRef:RefObject<string>;currentRef:RefObject<number>;prompt:string;repairDraftRef:RefObject<RepairQuestionBinding|null>;setPrompt:Set<string>;setDrawerView:Set<'logs'|'map'>;setDrawerOpen:Set<boolean>;setMobilePanel:Set<'chat'|'preview'>;setSelectedItems:Set<SelectedElement[]>;input:RefObject<HTMLTextAreaElement|null>;setLogoStudioOpen:Set<boolean>;setMemoryExpanded:Set<boolean>;openGuidedBrandKit:()=>Promise<void>;guest:boolean;localMessagesRef:RefObject<Message[]>;setMessages:Set<Message[]>}
export function workspaceMapOwnerInputActions({activeRun,localBuildBusy,setNotice,siteRef,activeProjectIdRef,currentRef,prompt,repairDraftRef,setPrompt,setDrawerView,setDrawerOpen,setMobilePanel,setSelectedItems,input,setLogoStudioOpen,setMemoryExpanded,openGuidedBrandKit,guest,localMessagesRef,setMessages}:Scope){
  function prefillOwnerRepair(nodeId:string){
    if(nodeId===BRAND_KIT_LEAF){void openGuidedBrandKit();return}
    if(activeRun||localBuildBusy){setNotice('Wait for the current request before answering this leaf.');return}
    const binding=draftRepairQuestion(siteRef.current,activeProjectIdRef.current,currentRef.current,nodeId)
    if(!binding){setNotice('This dependency requires separate verification or provider connection.');return}
    if(prompt.trim()&&prompt!==repairDraftRef.current?.prompt){setNotice('Your current unsent prompt is preserved. Clear or send it before opening this fix.');return}
    repairDraftRef.current=binding;setPrompt(binding.prompt);setDrawerView('logs');setDrawerOpen(false);setMobilePanel('chat');setSelectedItems([]);input.current?.focus()
  }

  function revealMapQuestion(index:number,questionIndex?:number){
    setDrawerView('logs');setDrawerOpen(false);setMobilePanel('chat');setSelectedItems([]);setLogoStudioOpen(false);setMemoryExpanded(true)
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const card=document.getElementById('studio-chat-message-'+index)
      card?.scrollIntoView({block:'start'})
      if(questionIndex!==undefined)card?.querySelector<HTMLButtonElement>('[aria-label="Go to question '+(questionIndex+1)+'"]')?.click()
      requestAnimationFrame(()=>card?.querySelector<HTMLElement>('[aria-label="Your answer"]')?.focus({preventScroll:true}))
    }))
  }

  function openMapBrandReview(_nodeId:string){void openGuidedBrandKit()}

  // Direct typed owner task. No fabricated composer prompt and no provider request.
  function openMapOwnerInput(nodeId:string){
    if(activeRun||localBuildBusy){setNotice('Wait for the current request before answering this leaf.');return}
    const base=siteRef.current,project=activeProjectIdRef.current,revision=currentRef.current
    const node=buildDependencyMap(base).nodeMap[nodeId]
    if(!node||!typedRepairQuestionKind(node)||!guest||auth.currentUser){setNotice('This leaf needs its existing editor or independently qualified private repair. No answer was applied.');return}
    const binding=draftRepairQuestion(base,project,revision,nodeId)
    const resolved=binding&&resolveRepairQuestion(base,project,revision,binding)
    if(!binding||!resolved){setNotice('This dependency changed. Reopen its current property map.');return}
    const currentMessages=localMessagesRef.current
    const same=(m:Message)=>!m.clarifySubmitted&&Boolean(m.clarifyingQuestions?.length)&&JSON.stringify(m.repairQuestion)===JSON.stringify(binding)
    const existing=currentMessages.findIndex(same)
    if(existing>=0){revealMapQuestion(existing);return}
    const last=currentMessages.at(-1),lastIndex=currentMessages.length-1
    const staleRepair=Boolean(last?.repairQuestion&&!last.clarifySubmitted&&last.clarifyingQuestions?.length&&!resolveRepairQuestion(base,project,revision,last.repairQuestion))
    if(!staleRepair&&composerQuestionBlock(currentMessages)){revealMapQuestion(lastIndex);setNotice('Finish or cancel the current required questions before opening another repair.');return}
    const question:Message={prompt:'',reply:'To resolve '+node.label+', Dojo needs the exact required value. No assumption has been applied.',repairQuestion:binding,clarifyingQuestions:[{question:resolved.question.question,options:[],depNodeId:nodeId,detail:resolved.question.detail}]}
    setMessages(prev=>{
      if(prev.some(same))return prev
      if(!staleRepair&&composerQuestionBlock(prev))return prev
      const next=staleRepair?prev.map((m,i)=>i===lastIndex?{...m,clarifyingQuestions:undefined,reply:'This repair question belongs to an older revision. No answer was applied.'}:m):prev
      return [...next,question]
    })
    revealMapQuestion(currentMessages.length)
  }

  return {prefillOwnerRepair,revealMapQuestion,openMapBrandReview,openMapOwnerInput}
}
