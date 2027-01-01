import type {Dispatch,SetStateAction,RefObject} from 'react'
import {normalizeSite,type Site,type Version,type Message,type SelectedElement,type LogLevel,type SectionId} from '../builderData'
type Setter<T>=Dispatch<SetStateAction<T>>
import {assistantPlainText,exactRewindVersion,reuseMessagePrompt} from '../chatMessageActions'
type RewindSelection={projectId:string;revision:number;messageIndex:number;message:Message;target:Version;targetIndex:number}
type Scope={
 activeProjectIdRef:RefObject<string>;localMessagesRef:RefObject<Message[]>;setNotice:Setter<string>;activeRun:unknown;localBuildBusy:boolean;prompt:string;input:RefObject<HTMLTextAreaElement|null>;repairDraftRef:RefObject<unknown>;pendingAttachment:unknown;selectedItems:SelectedElement[];setPrompt:Setter<string>;setMobilePanel:Setter<'chat'|'preview'>;
 activeProjectId:string;versionsRef:RefObject<Version[]>;currentRef:RefObject<number>;setRewindConfirm:Setter<RewindSelection|null>;rewindConfirm:RewindSelection|null;rollbackToVersion:(index:number)=>void;setDrawerView:Setter<'logs'|'map'>;formatTime:()=>string;setVersions:Setter<Version[]>;setCurrent:Setter<number>;setMessages:Setter<Message[]>;setSelectedItems:Setter<SelectedElement[]>;setEditMode:Setter<boolean>;setEditDirty:Setter<boolean>;setHoverPreviewSite:Setter<Site|null>;setRevision:Setter<number>;setWavePulse:Setter<number>;addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void
}
export function workspaceMessageActions({activeProjectIdRef,localMessagesRef,setNotice,activeRun,localBuildBusy,prompt,input,repairDraftRef,pendingAttachment,selectedItems,setPrompt,setMobilePanel,activeProjectId,versionsRef,currentRef,setRewindConfirm,rewindConfirm,rollbackToVersion,setDrawerView,formatTime,setVersions,setCurrent,setMessages,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite,setRevision,setWavePulse,addLog}:Scope){
  function messageActionCurrent(projectId:string,messageIndex:number,message:Message){
    return activeProjectIdRef.current===projectId && localMessagesRef.current[messageIndex]===message
  }
  async function copyAssistantMessage(projectId:string,index:number,message:Message){
    if(!messageActionCurrent(projectId,index,message)||!assistantPlainText(message))return
    try{
      await navigator.clipboard.writeText(assistantPlainText(message))
      if(messageActionCurrent(projectId,index,message))setNotice('Response copied.')
    }catch{
      if(messageActionCurrent(projectId,index,message))setNotice('Clipboard is unavailable. Select the response text to copy it.')
    }
  }
  function reuseAssistantMessage(projectId:string,index:number,message:Message){
    if(!messageActionCurrent(projectId,index,message)||activeRun||localBuildBusy)return
    if(prompt.length||input.current?.value.length||repairDraftRef.current||pendingAttachment||selectedItems.length){setNotice('Your current draft is protected. Clear the composer and its attachments or selection before reusing this response.');return}
    const text=reuseMessagePrompt(message)
    setPrompt(previous=>previous.length?previous:text)
    setMobilePanel('chat')
    input.current?.focus()
  }
  function requestRewind(messageIndex:number,message:Message){
    if(activeRun||localBuildBusy||!messageActionCurrent(activeProjectId,messageIndex,message))return
    const targetIndex=exactRewindVersion(message,versionsRef.current)
    if(targetIndex===null)return
    setRewindConfirm(previous=>previous?.messageIndex===messageIndex?null:{projectId:activeProjectId,revision:currentRef.current,messageIndex,message,target:versionsRef.current[targetIndex],targetIndex})
  }
  function currentRewind(messageIndex:number){
    const selection=rewindConfirm
    if(activeRun||localBuildBusy||!selection||selection.messageIndex!==messageIndex||selection.revision!==currentRef.current||
      !messageActionCurrent(selection.projectId,messageIndex,selection.message)||versionsRef.current[selection.targetIndex]!==selection.target||
      exactRewindVersion(selection.message,versionsRef.current)!==selection.targetIndex){
      setRewindConfirm(null);return null
    }
    return selection
  }
  function handleRewindPreview(msgIndex: number) {
    const selection=currentRewind(msgIndex)
    if(!selection)return
    rollbackToVersion(selection.targetIndex)
    setRewindConfirm(null)
    setDrawerView('logs')
    setNotice(`Rewound preview to edit #${msgIndex + 1}.`)
  }

  function handleRewindResetSiteAndChat(msgIndex: number) {
    const selection=currentRewind(msgIndex)
    if(!selection)return
    const restored={...selection.target,site:normalizeSite(selection.target.site),label:`Reset to edit #${msgIndex+1}`,time:formatTime(),published:false}
    setVersions([restored])
    setCurrent(0)
    // Old version indices cannot point into the new one-version history.
    setMessages(prev=>prev.slice(0,msgIndex+1).map((message,index)=>({...message,versionIndex:index===msgIndex?0:undefined})))
    setSelectedItems([])
    setEditMode(false)
    setEditDirty(false)
    setHoverPreviewSite(null)
    setRewindConfirm(null)
    setDrawerView('logs')
    setRevision(r => r + 1)
    setWavePulse(p => p + 1)
    setNotice(`Reset site & chat back to edit #${msgIndex + 1} (unsaved changes cleared).`)
    addLog('info', 'Rewind', `Reset site and chat to message #${msgIndex + 1}.`, 'site-root')
  }

  return {copyAssistantMessage,reuseAssistantMessage,requestRewind,handleRewindPreview,handleRewindResetSiteAndChat}
}
