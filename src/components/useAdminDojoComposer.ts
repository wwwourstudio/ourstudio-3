import {useEffect,useRef,useState,type ChangeEvent,type Dispatch,type SetStateAction,type RefObject} from 'react'
import type {User} from 'firebase/auth'
import {auth} from '../firebase'
import {parseMatrixGraphManifest,validMatrixGraphManifestFile,isMatrixGraphManifestFile,wantsMatrixGraphManifestImport,type MatrixGraphCommand} from '../matrixGraphDraft'
import {validateHomeAttachment} from '../homeComposerContext'
import {createInlinePromptBrief} from '../promptBrief'
import type {Row} from './AdminDojoPresentation'
import type {SourceProjectElement} from '../sourceProjectGraph'
import type {SystemWorkspaceView} from '../workspaceRoute'
type Props={ownerGraphUser?:User;input:string;setInput:Dispatch<SetStateAction<string>>;setBusy:Dispatch<SetStateAction<boolean>>;setRows:Dispatch<SetStateAction<Row[]>>;ready:boolean;busy:boolean;failed:boolean;mounted:RefObject<boolean>;selectedSourceElement?:SourceProjectElement;activeView?:SystemWorkspaceView;composerInput:RefObject<HTMLTextAreaElement|null>;send:(text:string,command?:Extract<MatrixGraphCommand,{kind:'create-many'}>)=>Promise<void>}
/** Owner-scoped attachment staging and prompt preparation. File contents stay local;
 * only an explicitly parsed manifest is dispatched through the existing send seam. */
export function useAdminDojoComposer({ownerGraphUser,input,setInput,setBusy,setRows,ready,busy,failed,mounted,selectedSourceElement,activeView,composerInput,send}:Props){
 const [composerFocus,setComposerFocus]=useState(false)
 const [attachmentOpen,setAttachmentOpen]=useState(false),[attachment,setAttachment]=useState<File|null>(null),[attachmentUrl,setAttachmentUrl]=useState(''),[attachmentNotice,setAttachmentNotice]=useState('')
 const enhancedDraft=useRef<{original:string;text:string;scope:string}|null>(null)
 const attachmentReading=useRef(false)
 const composerScope=JSON.stringify([ownerGraphUser?.uid??null,selectedSourceElement?.id??null,activeView??null])
 const composerExpanded=Boolean(composerFocus||input||attachment||attachmentOpen)
 useEffect(()=>{enhancedDraft.current=null;setAttachment(null);setAttachmentNotice('');setAttachmentOpen(false)},[ownerGraphUser?.uid])
 useEffect(()=>{if(!attachment||isMatrixGraphManifestFile(attachment)){setAttachmentUrl('');return}const url=URL.createObjectURL(attachment);setAttachmentUrl(url);return()=>URL.revokeObjectURL(url)},[attachment])
 const enhanceProtectedDraft=(value:string)=>{const original=value.trim();if(!original||wantsMatrixGraphManifestImport(original)||attachment&&isMatrixGraphManifestFile(attachment)||original.length>1000||original===enhancedDraft.current?.text||original.includes('\n\nGraph review requirements: '))return null;const website=createInlinePromptBrief(original);if(website)return {text:website.text};const focus=selectedSourceElement?'the selected component '+selectedSourceElement.label:'the authorized OurStudio graph';return {text:original+'\n\nGraph review requirements: Identify the exact dependencies in '+focus+'. Preserve unrelated components. Ask for missing information, check the result, and explain the outcome in plain language.'}}
 const handleAttachment=(event:ChangeEvent<HTMLInputElement>)=>{const file=event.target.files?.[0];event.target.value='';if(!file||!ownerGraphUser||auth.currentUser!==ownerGraphUser||!ready||busy||failed)return false;const graphFile=isMatrixGraphManifestFile(file),problem=graphFile?validMatrixGraphManifestFile(file):validateHomeAttachment(file);if(problem){setAttachment(null);setAttachmentNotice(problem);return false}setAttachment(file);setAttachmentNotice(graphFile?'Local graph manifest staged. Type “Import graph manifest” and send to import it. No upload.':'Ready to inspect locally.');return true}
 async function submitComposer(){if(!ready||busy||failed||attachmentReading.current)return;let text=input.trim();const brief=enhancedDraft.current;if(brief&&text===brief.text){if(brief.scope!==composerScope){setAttachmentNotice('The selected component changed. Enhance the request again.');return}text=brief.original} else if(brief&&(text.includes('\n\nGraph review requirements: ')||text.includes('\n\nBuild requirements: '))){setAttachmentNotice('Keep your own request or enhance it again before sending.');return}enhancedDraft.current=null;
  const manifestIntent=wantsMatrixGraphManifestImport(text),manifestFile=Boolean(attachment&&isMatrixGraphManifestFile(attachment))
  if(manifestIntent!==manifestFile){setAttachmentNotice(manifestIntent?'Attach a local .json graph manifest first.':'Type “Import graph manifest” to import the staged JSON, or remove it to send another request.');return}
  if(!attachment){setAttachmentNotice('');void send(text);return}
  const file=attachment,user=ownerGraphUser;if(!user||auth.currentUser!==user||!user.emailVerified)return
  if(manifestFile){
   attachmentReading.current=true;setBusy(true)
   try{
    const problem=validMatrixGraphManifestFile(file);if(problem)throw Error(problem)
    const command=parseMatrixGraphManifest(await file.arrayBuffer())
    if(!mounted.current||auth.currentUser!==user||!user.emailVerified)return
    const name=file.name.replace(/[\x00-\x1f\x7f]/g,'').slice(0,120),summary=text.trim()+' · '+name+' · '+command.graphs.length+' parent branches'
    setAttachment(null);setAttachmentNotice('');setBusy(false)
    await send(summary,command)
   }catch(error){if(mounted.current&&auth.currentUser===user)setAttachmentNotice(error instanceof Error?error.message:'Unable to read the local graph manifest.')}
   finally{attachmentReading.current=false;if(mounted.current&&auth.currentUser===user)setBusy(false)}
   return
  }
  setBusy(true)
  try{const bytes=await file.arrayBuffer(),digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(!mounted.current||auth.currentUser!==user)return;setRows(old=>[...old,{question:(text?text+'\n':'')+'Attachment: '+file.name,reply:'Read '+file.name+' locally ('+file.type+', '+file.size+' bytes). The file itself remains on this device. Image/video interpretation and source placement are not yet qualified in Super Admin, so no source change or upload occurred. File checksum: '+digest+'. Remove the attachment to send a text-only graph request.',nodes:[]}]);setInput('');setAttachmentNotice('File identified locally; no upload or source edit.')}catch{if(mounted.current&&auth.currentUser===user)setAttachmentNotice('Unable to read the attachment. Choose the file again.')}finally{if(mounted.current&&auth.currentUser===user)setBusy(false)}
 }
 const applyEnhancedDraft=ownerGraphUser&&ready&&!busy&&!failed?(text:string)=>{if(auth.currentUser!==ownerGraphUser)return;const brief=enhanceProtectedDraft(input);if(brief?.text!==text)return;enhancedDraft.current={original:input.trim(),text,scope:composerScope};setInput(text);composerInput.current?.focus()}:undefined
 return {attachment,setAttachment,setAttachmentOpen,attachmentUrl,attachmentNotice,setAttachmentNotice,composerFocus,setComposerFocus,composerScope,composerExpanded,enhanceProtectedDraft,handleAttachment,submitComposer,applyEnhancedDraft}
}
