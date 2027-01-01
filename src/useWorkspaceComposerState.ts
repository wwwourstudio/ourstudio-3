import {useState,useRef,useEffect} from 'react'
import type {Message,Version} from './builderData'
import type {TodoRunState} from './ThinkingTodo'
import type {GraphTimelineSnapshot} from './dependencyTimeline'
export function useWorkspaceComposerState(activeProjectId:string,current:number){
  const [rewindConfirm,setRewindConfirm]=useState<{projectId:string;revision:number;messageIndex:number;message:Message;target:Version;targetIndex:number}|null>(null)
  useEffect(()=>setRewindConfirm(null),[activeProjectId,current])
  const [pendingAttachment, setPendingAttachment] = useState<{ name: string; kind: 'image' | 'video'; file: File } | null>(null)
  const [activeRun, setActiveRun] = useState<{ prompt: string; target?: string; run: TodoRunState; dependencyTimeline?: GraphTimelineSnapshot } | null>(null)
  const [builderComposerFocused,setBuilderComposerFocused]=useState(false)
  const [builderAttachmentOpen,setBuilderAttachmentOpen]=useState(false)
  const mediaTurnRef=useRef<{projectId:string;owner:string|null;revision:number}|null>(null)
  const [mediaTurn,setMediaTurn]=useState<{projectId:string;owner:string|null;revision:number}|null>(null)
  useEffect(()=>{setBuilderComposerFocused(false);setBuilderAttachmentOpen(false)},[activeProjectId])
  return {rewindConfirm,setRewindConfirm,pendingAttachment,setPendingAttachment,activeRun,setActiveRun,builderComposerFocused,setBuilderComposerFocused,builderAttachmentOpen,setBuilderAttachmentOpen,mediaTurnRef,mediaTurn,setMediaTurn}
}
