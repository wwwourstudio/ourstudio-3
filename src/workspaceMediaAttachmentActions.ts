import type {ChangeEvent,Dispatch,SetStateAction} from 'react'
import type {User} from 'firebase/auth'
import {auth} from './firebase'
import {validateHomeAttachment} from './homeComposerContext'
import type {SelectedElement,LogLevel} from './builderData'
export type WorkspacePendingAttachment={name:string;kind:'image'|'video';file:File}
type Set<T>=Dispatch<SetStateAction<T>>
type Scope={builderComposerLocked:boolean;interactionLocked:()=>boolean;authUser:User|null;selected:SelectedElement|null;editMode:boolean;setNotice:Set<string>;addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void;applyMediaFile:(id:string,file:File)=>void;setPendingAttachment:Set<WorkspacePendingAttachment|null>}
/** Existing owner-scoped staging and explicit media placement. No automatic send or build. */
export function workspaceMediaAttachmentActions({builderComposerLocked,interactionLocked,authUser,selected,editMode,setNotice,addLog,applyMediaFile,setPendingAttachment}:Scope){
  function routeMediaFile(file: File) {
    if(builderComposerLocked||interactionLocked())return
    const isVideo = file.type.startsWith('video/')
    const isImage = file.type.startsWith('image/')
    if (!isVideo && !isImage) {
      setNotice('Choose an image or video file.')
      addLog('warning', 'Media', `Unsupported file type: ${file.type || file.name}.`)
      return
    }
    if (selected && (selected.kind === 'media' || selected.id === 'section-hero')) {
      applyMediaFile(selected.id === 'section-hero' ? 'hero-img' : selected.id, file)
      setPendingAttachment(null)
    } else if (editMode) {
      applyMediaFile('hero-img', file)
      setPendingAttachment(null)
    } else {
      setPendingAttachment({ name: file.name, kind: isVideo ? 'video' : 'image', file })
      addLog('info', 'Attach', `Staged ${file.name}. Enable Edit to place it on an image or video.`)
      setNotice(`Ready to apply ${file.name} — enter Edit mode to place it.`)
    }
  }

  function handleAttachFile(event: ChangeEvent<HTMLInputElement>): boolean {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (builderComposerLocked||interactionLocked()||!file || (authUser ? auth.currentUser?.uid!==authUser.uid : !!auth.currentUser)) return false
    const problem=validateHomeAttachment(file)
    if(problem){setNotice(problem);addLog('warning','Media',problem);return false}
    // The plus control confirms only local staging; placement remains an explicit editor action.
    setPendingAttachment({name:file.name,kind:file.type.startsWith('video/')?'video':'image',file})
    addLog('info','Attach',`Staged ${file.name}. Choose where to place it in Edit mode.`)
    return true
  }
  return {routeMediaFile,handleAttachFile}
}
