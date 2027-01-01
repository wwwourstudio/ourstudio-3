import {useEffect,type DragEvent,type RefObject,type ReactNode,type Dispatch,type SetStateAction} from 'react'
type Scope={busy?:boolean;planning?:ReactNode;sending:boolean;setFileDragging:Dispatch<SetStateAction<boolean>>;sendLock:RefObject<boolean>;setFocusInside:Dispatch<SetStateAction<boolean>>;setAttachmentError:Dispatch<SetStateAction<string>>;attach:(file:File)=>boolean;input:RefObject<HTMLTextAreaElement|null>}
export function useHomeFileDrag({busy,planning,sending,setFileDragging,sendLock,setFocusInside,setAttachmentError,attach,input}:Scope){
  // Only real file drags are accepted. Text/URL drags retain native behavior.
  function hasFiles(event:DragEvent<HTMLElement>){return Array.from(event.dataTransfer.types).includes('Files')}
  function overFiles(event:DragEvent<HTMLElement>){
    if(!hasFiles(event))return
    event.preventDefault()
    event.dataTransfer.dropEffect=busy||planning||sending?'none':'copy'
    if(!busy&&!planning&&!sending)setFileDragging(true)
  }
  function leaveFiles(event:DragEvent<HTMLElement>){
    if(!hasFiles(event))return
    const rect=event.currentTarget.getBoundingClientRect()
    if(event.clientX<=rect.left||event.clientX>=rect.right||event.clientY<=rect.top||event.clientY>=rect.bottom)setFileDragging(false)
  }
  function dropFiles(event:DragEvent<HTMLElement>){
    if(!hasFiles(event))return
    event.preventDefault()
    setFileDragging(false)
    if(busy||planning||sendLock.current)return
    setFocusInside(true)
    if(event.dataTransfer.files.length!==1){setAttachmentError('Choose one image or video at a time.')}
    else attach(event.dataTransfer.files[0])
    input.current?.focus()
  }
  useEffect(()=>{
    const clear=()=>setFileDragging(false)
    window.addEventListener('dragend',clear)
    window.addEventListener('blur',clear)
    return()=>{window.removeEventListener('dragend',clear);window.removeEventListener('blur',clear)}
  },[])
  return {overFiles,leaveFiles,dropFiles}
}
