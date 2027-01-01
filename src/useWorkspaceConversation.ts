import {useState,useEffect,useRef,useMemo,useCallback,type SetStateAction} from 'react'
import type {User} from 'firebase/auth'
import type {ProjectRecord} from './projectStorage'
import type {Version,Message} from './builderData'
import {timestampAppendedMessages} from './chatMessageActions'
import {useProjectChatRollup} from './components/PrivateChatMemoryCard'
export function useWorkspaceConversation(activeProject:ProjectRecord,activeProjectId:string,versions:Version[],current:number,authUser:User|null){
  const [messages, setStoredMessages] = useState<Message[]>(activeProject.messages)
  const setMessages = useCallback((next:SetStateAction<Message[]>)=>{
    if(typeof next!=='function'){setStoredMessages(next);return}
    const now=Date.now()
    setStoredMessages(previous=>timestampAppendedMessages(previous,next(previous),now))
  },[])
  const [messageClock,setMessageClock]=useState(()=>Date.now())
  useEffect(()=>{const timer=window.setInterval(()=>setMessageClock(Date.now()),30000);return()=>window.clearInterval(timer)},[])
  const memoryProject=useMemo(()=>({...activeProject,id:activeProjectId,versions,current,messages}),[activeProjectId,activeProject.cloudRevision,activeProject.initialPrompt,versions,current,messages])
  const {memory:conversationMemory,rollup:chatRollup,expanded:memoryExpanded,setExpanded:setMemoryExpanded}=useProjectChatRollup(memoryProject,authUser?.uid??null)

  const localMessagesRef = useRef(messages)
  localMessagesRef.current = messages
  return {messages,setMessages,messageClock,conversationMemory,chatRollup,memoryExpanded,setMemoryExpanded,localMessagesRef}
}
