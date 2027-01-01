import type {Dispatch,SetStateAction,RefObject,FormEvent,ComponentProps} from 'react'
import type {PromptAssistActions} from './components/PromptAssistActions'
import type {User} from 'firebase/auth'
import {auth} from './firebase'
import {createBuilderEditBrief,type BuilderEditBrief} from './builderEditBrief'
import {canonicalJson} from './releaseProtocol'
import type {buildElementGraph} from './elementGraph'
import type {Message} from './builderData'
import {getActivePage,type Site,type SelectedElement} from './builderData'
type Setter<T>=Dispatch<SetStateAction<T>>
type Scope={activeRunMetaRef:RefObject<unknown>;localBuildLock:RefObject<boolean>;mediaTurnRef:RefObject<unknown>;input:RefObject<HTMLTextAreaElement|null>;activeProjectIdRef:RefObject<string>;activeProjectId:string;currentRef:RefObject<number>;current:number;authUser:User|null;hasDraft:boolean;siteRef:RefObject<Site>;activePage:{id:string};selectedItemsRef:RefObject<SelectedElement[]>;selectedItems:SelectedElement[];setPrompt:Setter<string>;setMobilePanel:Setter<'chat'|'preview'>;setBuilderComposerFocused:Setter<boolean>;builderComposerLocked:boolean;runPrompt:(text:string)=>void;prompt:string;enhancedBuilderDraft:RefObject<{brief:BuilderEditBrief;owner:string|null;projectId:string;version:number;site:string}|null>;site:Site;selectionGraph:ReturnType<typeof buildElementGraph>|null;messages:Message[];repairDraftRef:RefObject<unknown>;pendingAttachment:unknown;activeRun:unknown;localBuildBusy:boolean}
export function workspaceComposerActions({activeRunMetaRef,localBuildLock,mediaTurnRef,input,activeProjectIdRef,activeProjectId,currentRef,current,authUser,hasDraft,siteRef,activePage,selectedItemsRef,selectedItems,setPrompt,setMobilePanel,setBuilderComposerFocused,builderComposerLocked,runPrompt,prompt,enhancedBuilderDraft,site,selectionGraph,messages,repairDraftRef,pendingAttachment,activeRun,localBuildBusy}:Scope){
  function prefillBuilderDraft(text:string){
    if(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||input.current?.value.trim()||
      activeProjectIdRef.current!==activeProjectId||currentRef.current!==current||(auth.currentUser?.uid??null)!==(authUser?.uid??null))return
    if(hasDraft&&(getActivePage(siteRef.current).id!==activePage.id||JSON.stringify(selectedItemsRef.current.map(item=>item.id))!==JSON.stringify(selectedItems.map(item=>item.id))))return
    setPrompt(text);setMobilePanel('chat');setBuilderComposerFocused(true);requestAnimationFrame(()=>input.current?.focus())
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    if(builderComposerLocked||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current)return
    runPrompt(prompt)
  }

  const onDraftChange=(value:string)=>{if(!value.trim())enhancedBuilderDraft.current=null;setPrompt(value)}
  const promptAssistProps:ComponentProps<typeof PromptAssistActions>={draft:prompt,alwaysVisible:true,scope:JSON.stringify([authUser?.uid??null,activeProjectId,current,activePage.id,selectedItems.map(i=>i.id)]),enhanceDraft:hasDraft?value=>value===enhancedBuilderDraft.current?.brief.text?null:createBuilderEditBrief(value,site,selectedItems,selectionGraph):undefined,onApply:(hasDraft||!messages.length&&!selectedItems.length)&&!repairDraftRef.current&&!pendingAttachment&&!activeRun&&!localBuildBusy?text=>{if(activeProjectIdRef.current===activeProjectId&&currentRef.current===current&&getActivePage(siteRef.current).id===activePage.id&&JSON.stringify(selectedItemsRef.current.map(i=>i.id))===JSON.stringify(selectedItems.map(i=>i.id))&&(auth.currentUser?.uid??null)===(authUser?.uid??null)&&input.current?.value===prompt){if(hasDraft){const brief=createBuilderEditBrief(prompt,site,selectedItems,selectionGraph);if(brief?.text!==text)return;enhancedBuilderDraft.current={brief,owner:authUser?.uid??null,projectId:activeProjectId,version:current,site:canonicalJson(siteRef.current)}}else enhancedBuilderDraft.current=null;setPrompt(text);input.current?.focus()}}:undefined}
  return {prefillBuilderDraft,submit,onDraftChange,promptAssistProps}
}
