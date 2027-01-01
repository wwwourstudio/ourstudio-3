import {useEffect,useMemo,useState,type RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site,SelectedElement} from './builderData'
import type {deriveProjectChecklist} from './projectChecklist'
import type {buildDependencyMap} from './dependencyMap'
import {builderComposerDrafts} from './builderComposerDrafts'
import {planningStarterSuggestions} from './revisionCoherence'
import {rankDojoSuggestions,type SuggestionRequest} from './neoComposerRank'
import {isSystemGraphLocation} from './workspaceRoute'
type Scope={
 hasDraft:boolean;site:Site;checklist:ReturnType<typeof deriveProjectChecklist>;selectedItems:SelectedElement[];selectedRole:string;checklistGraph?:ReturnType<typeof buildDependencyMap>;activeProjectId:string;current:number;activePage:{id:string};authUser:User|null;workspaceView:'home'|'builder';systemUser:User|null;builderComposerLocked:boolean;builderComposerDialog:boolean;prompt:string;repairDraftRef:RefObject<unknown>;pendingAttachment:unknown;builderComposerExpanded:boolean
}
export function useWorkspaceComposerSuggestions({hasDraft,site,checklist,selectedItems,selectedRole,checklistGraph,activeProjectId,current,activePage,authUser,workspaceView,systemUser,builderComposerLocked,builderComposerDialog,prompt,repairDraftRef,pendingAttachment,builderComposerExpanded}:Scope){
  const candidateDrafts=useMemo(()=>hasDraft?builderComposerDrafts(site,checklist,selectedItems,selectedRole,checklistGraph):planningStarterSuggestions(),[hasDraft,site,checklist,selectedItems,selectedRole,checklistGraph])
  const suggestionKey=JSON.stringify([activeProjectId,current,activePage.id,selectedItems.map(i=>i.id),authUser?.uid??null,candidateDrafts]);
  const suggestionRequest:SuggestionRequest=useMemo(()=>({scope:suggestionKey,drafts:candidateDrafts}),[suggestionKey])
  const expectedRank=useMemo(()=>rankDojoSuggestions(suggestionRequest),[suggestionRequest]);
  const [neoRank,setNeoRank]=useState<ReturnType<typeof rankDojoSuggestions>|null>(null)
  useEffect(()=>{
    if(workspaceView!=='builder'||systemUser||isSystemGraphLocation(window.location)||!hasDraft||builderComposerLocked||builderComposerDialog||!candidateDrafts.length||typeof Worker==='undefined'||document.visibilityState!=='visible')return
    let live=true,worker:Worker|undefined;let timer:number|undefined;
    try{worker=new Worker(new URL('./neoComposerRank.worker.ts',import.meta.url),{type:'module',name:'Neo current suggestion ranking'});worker.onmessage=event=>{if(live&&JSON.stringify(event.data)===JSON.stringify(expectedRank))setNeoRank(event.data);worker?.terminate();if(timer!==undefined)window.clearTimeout(timer)};worker.onerror=()=>worker?.terminate();timer=window.setTimeout(()=>worker?.terminate(),3000);worker.postMessage(suggestionRequest)}catch{}
    return()=>{live=false;worker?.terminate();if(timer!==undefined)window.clearTimeout(timer)}
  },[workspaceView,systemUser,suggestionRequest,hasDraft,builderComposerLocked,builderComposerDialog])
  const rank=neoRank?.scope===suggestionKey?neoRank:expectedRank
  const builderDraftOptions=rank.keys.flatMap(key=>candidateDrafts.filter(d=>d.key===key))
  const builderComposerSuggestionsVisible=Boolean(!builderComposerLocked&&!builderComposerDialog&&!prompt.trim()&&!repairDraftRef.current&&!pendingAttachment)
  const builderDrafts=builderComposerSuggestionsVisible?builderDraftOptions:[]
  const builderIdlePhrases=builderDraftOptions.map(suggestion=>suggestion.label)
  const builderShowTyping=!builderComposerExpanded&&!builderComposerDialog&&!prompt&&builderIdlePhrases.length>0
  return {builderDraftOptions,builderDrafts,builderIdlePhrases,builderShowTyping,ranked:neoRank?.scope===suggestionKey}
}
