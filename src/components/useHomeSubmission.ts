import {useEffect,type FormEvent,type Dispatch,type SetStateAction,type RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {ProjectRecord} from '../projectStorage'
import {auth} from '../firebase'
import {isAxiomChatCommand,parseAxiomChatCommand,runAxiomChat,axiomChatReply,specialistHelp,type AxiomChatReceipt} from '../axiomBrowserRuntime/chat'
type Setter<T>=Dispatch<SetStateAction<T>>
type Scope={
 value:string;busy?:boolean;renaming:boolean;sendLock:RefObject<boolean>;specialistBusy:boolean;selected:ProjectRecord|undefined;staged?:File;interactivePreview:boolean;onStart:(prompt:string,attachment?:File)=>void;setValue:(value:string)=>void;setAttachment:Setter<{scope:string;file:File}|null>;closeMenu:()=>void;accountDialogOpen:boolean;specialistEpoch:RefObject<number>;setSpecialist:Setter<{reply:string;receipt?:AxiomChatReceipt}|null>;setSpecialistBusy:Setter<boolean>;sendTimer:RefObject<number|null>;setSending:Setter<boolean>;onOpenProject:(id:string,prompt?:string,attachment?:File)=>void;scope:string;authUser:User|null;routeScene:'loading'|'entering'|'settled'
}
export function useHomeSubmission({value,busy,renaming,sendLock,specialistBusy,selected,staged,interactivePreview,onStart,setValue,setAttachment,closeMenu,accountDialogOpen,specialistEpoch,setSpecialist,setSpecialistBusy,sendTimer,setSending,onOpenProject,scope,authUser,routeScene}:Scope){
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = value.trim()
    if(busy||renaming||sendLock.current||specialistBusy||(!text&&!selected)||(!text&&!staged))return
    // The trusted interactive source preview can only stage a local request.
    // It must not run a specialist with the outer owner session or mutate the actual project.
    if(interactivePreview){onStart(text,staged);setValue('');setAttachment(null);closeMenu();return}
    if(isAxiomChatCommand(text)&&!staged&&!selected&&!accountDialogOpen){
      const request=parseAxiomChatCommand(text)
      setValue('')
      if(!request){setSpecialist({reply:specialistHelp});return}
      const owner=auth.currentUser,token=++specialistEpoch.current
      let visible=true;const hidden=()=>{if(document.visibilityState!=='visible')visible=false}
      document.addEventListener('visibilitychange',hidden)
      const current=()=>visible&&specialistEpoch.current===token&&auth.currentUser===owner
      setSpecialistBusy(true);setSpecialist(null)
      void runAxiomChat(request,current).then(receipt=>{if(current())setSpecialist({reply:axiomChatReply(receipt),receipt})}).catch(e=>{if(current())setSpecialist({reply:e instanceof Error?e.message:'Local model failed.'})}).finally(()=>{document.removeEventListener('visibilitychange',hidden);if(specialistEpoch.current===token)setSpecialistBusy(false)})
      return
    }
    // A short, single decorative handoff sweep. No AI completion or simulated
    // progress is claimed. Retain the exact prompt and attachment; repeated
    // Enter/click cannot queue a second dispatch.
    sendLock.current=true
    const handoff=()=>{
      sendTimer.current=null;sendLock.current=false;setSending(false)
      if(selected)onOpenProject(selected.id,text,staged)
      else onStart(text,staged)
      setValue('');setAttachment(null);closeMenu()
    }
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){handoff();return}
    setSending(true)
    sendTimer.current=window.setTimeout(handoff,480)
  }
  // A user/account/route change cancels an unsent decorative handoff, leaving
  // the old owner's prompt in its existing scoped draft rather than dispatching.
  useEffect(()=>{
    if(sendTimer.current!==null){
      window.clearTimeout(sendTimer.current)
      sendTimer.current=null;sendLock.current=false;setSending(false)
    }
  },[scope,authUser?.uid,routeScene,accountDialogOpen,busy])
  useEffect(()=>()=>{if(sendTimer.current!==null)window.clearTimeout(sendTimer.current)},[])
  return submit
}
