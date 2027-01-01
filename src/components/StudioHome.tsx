import type {AxiomChatReceipt} from '../axiomBrowserRuntime/chat'
import {useHomeSubmission} from './useHomeSubmission'
import {HomeComposer} from './HomeComposer'
import { useEffect, useMemo, useRef, useState } from 'react'
import {useHomeProjectMenu,useHomeProjectOpenFocus} from './useHomeProjectMenu'
import {useHomeFileDrag} from './useHomeFileDrag'
import type {StudioHomeProps} from './StudioHomeProps'
import { WaveguideBackground } from '../WaveguideBackground'
import {HomeProjectChooser} from './HomeProjectChooser'
import { BrandLogo } from './BrandLogo'
import { AccountSettingsMenu } from './AccountSettingsMenu'
import { homeSuggestions, validateHomeAttachment, homePlaceholderPhrases } from '../homeComposerContext'

export function StudioHome({ onStart, routeScene='settled', routeParticlePulse=0, readOnlyPreview=false, interactivePreview=false, initialDraft, onInitialDraftConsumed, previewFeedback, planning, onImport, importError, projects, onOpenProject, onRenameProject, onCreateNew, authUser, accountDialogOpen=false, busy, planningAttachment, onRemovePlanningAttachment, onOpenAccount, onSignOut, getAdminToken,onOpenPrivateAdmin,onOpenDepMapAccount,showAdminMode=false, cloudStatus='idle' }: StudioHomeProps) {
  const accountRef=useRef<HTMLDivElement>(null)
  const [accountOpen,setAccountOpen]=useState(false)
  const [selectedId, setSelectedId] = useState('')
  const selected=projects.find(p=>p.id===selectedId)
  const [values,setValues]=useState<Record<string,string>>(()=>({ '':initialDraft?.text??'' }))
  useEffect(()=>{if(initialDraft)onInitialDraftConsumed?.()},[])
  const [focusInside,setFocusInside]=useState(false)
  const [sending,setSending]=useState(false)
  const [specialist,setSpecialist]=useState<{reply:string;receipt?:AxiomChatReceipt}|null>(null)
  const [specialistBusy,setSpecialistBusy]=useState(false)
  const specialistEpoch=useRef(0)
  useEffect(()=>{specialistEpoch.current++;setSpecialist(null);setSpecialistBusy(false);return ()=>{specialistEpoch.current++}},[authUser?.uid,selectedId,routeScene,accountDialogOpen])
  const sendTimer=useRef<number|null>(null)
  const sendLock=useRef(false)
  const [attachmentMenuOpen,setAttachmentMenuOpen]=useState(false)
  const [attachment,setAttachment]=useState<{scope:string;file:File}|null>(()=>initialDraft?.attachment&&!validateHomeAttachment(initialDraft.attachment)?{scope:'',file:initialDraft.attachment}:null)
  const [attachmentError,setAttachmentError]=useState('')
  const [fileDragging,setFileDragging]=useState(false)
  const [menuOpen,setMenuOpen]=useState(false)
  const [rename,setRename]=useState<{id:string;name:string}|null>(null)
  const [renaming,setRenaming]=useState(false)
  const [renameError,setRenameError]=useState('')
  const [pendingOpenId,setPendingOpenId]=useState<string|null>(null)
  const input=useRef<HTMLTextAreaElement>(null)
  const menu=useRef<HTMLDivElement>(null)
  const menuTrigger=useRef<HTMLButtonElement>(null)
  const scope=selected?.id??''
  const value=values[scope]??''
  const staged=attachment?.scope===scope?attachment.file:undefined
  const expanded=sending||focusInside||attachmentMenuOpen||Boolean(value.trim()||staged)
  const setValue=(value:string)=>setValues(prev=>({...prev,[scope]:value}))
  function closeMenu(){if(renaming)return;setMenuOpen(false);setPendingOpenId(null);setRename(null);setRenameError('')}
  function select(id:string) {
    if(renaming||sendLock.current)return
    setSelectedId(id);setAttachment(null);setAttachmentError('');closeMenu()
    requestAnimationFrame(()=>input.current?.focus())
  }
  // A row's name selects chat context; the arrow opens the saved editor only.
  // Home composer text/media is unsent, local, and not silently transferred.
  function openSavedProject(id:string,confirmed=false){
    if(busy||renaming||sendLock.current||!projects.some(project=>project.id===id))return
    const hasUnsent=Object.values(values).some(text=>Boolean(text.trim()))||Boolean(attachment)
    if(hasUnsent&&!confirmed){setPendingOpenId(id);setMenuOpen(true);return}
    closeMenu();onOpenProject(id)
  }
  useHomeProjectOpenFocus(pendingOpenId,menu)
  function openGuestAccount(){
    if(renaming||sendLock.current)return
    menuTrigger.current?.focus();closeMenu();onOpenAccount('signin')
  }
  function createNew() {
    if (busy||renaming||sendLock.current) return
    if(!authUser&&!interactivePreview){openGuestAccount();return}
    select('');setValues(prev=>({...prev,'':''}));onCreateNew()
  }
  function attach(file:File) {
    if(sendLock.current)return false
    setAttachmentError('')
    const problem=validateHomeAttachment(file)
    if(problem){setAttachmentError(problem);setAttachment(null);return false}
    setAttachment({scope,file});return true
  }
  const {overFiles,leaveFiles,dropFiles}=useHomeFileDrag({busy,planning,sending,setFileDragging,sendLock,setFocusInside,setAttachmentError,attach,input})
  const {saveRename}=useHomeProjectMenu({menuOpen,menu,menuTrigger,renaming,closeMenu,rename,selected,setRenaming,setRenameError,onRenameProject,setRename})
  const submit=useHomeSubmission({value,busy,renaming,sendLock,specialistBusy,selected,staged,interactivePreview,onStart,setValue,setAttachment,closeMenu,accountDialogOpen,specialistEpoch,setSpecialist,setSpecialistBusy,sendTimer,setSending,onOpenProject,scope,authUser,routeScene})
  const suggestions=useMemo(()=>homeSuggestions(selected),[selected])
  const phrases=homePlaceholderPhrases(suggestions)
  const showPlaceholder=routeScene==='settled'&&!expanded&&!value
  const showSuggestions=expanded&&!value.length&&suggestions.length>0
  function contextRequest(text:string){if(selected&&!renaming&&!sendLock.current){onOpenProject(selected.id,text,staged);setValue('');setAttachment(null);closeMenu()}}
  return (
    <main data-el="source-home" data-home-file-dragging={fileDragging?"true":"false"} onDragEnter={overFiles} onDragOver={overFiles} onDragLeave={leaveFiles} onDrop={dropFiles} inert={readOnlyPreview} aria-hidden={readOnlyPreview||undefined} data-system-home-preview={readOnlyPreview||interactivePreview||undefined} className={`relative isolate flex ${readOnlyPreview||interactivePreview?'min-h-full':'min-h-dvh'} items-center justify-center overflow-x-clip bg-shell px-4 py-6 sm:px-5 sm:py-12 text-ink`}>
      <WaveguideBackground pulseKey={routeParticlePulse} mode="ambient" active={routeScene!=='loading'} background="#101012" interactive={!readOnlyPreview&&!interactivePreview&&routeScene==='settled'} />
      <div data-el="source-home-account" data-studio-route-group="account" className="absolute right-4 top-4 z-20 flex gap-[12px] sm:right-6 sm:top-6"><AccountSettingsMenu verifiedPlatformAdmin={showAdminMode} accountRef={accountRef} authUser={authUser} accountOpen={accountOpen} dialogOpen={accountDialogOpen} setAccountOpen={setAccountOpen} cloudStatus={cloudStatus} getAdminToken={getAdminToken} onOpenPrivateAdmin={onOpenPrivateAdmin} onOpenDepMapAccount={onOpenDepMapAccount} onOpenAccount={onOpenAccount} onSignIn={()=>onOpenAccount('signin')} onSignOut={onSignOut}/></div>
      <div data-el="source-home-background" data-studio-route-group="home-vignette" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(20,20,20,0.18)_0%,rgba(10,10,12,0.74)_100%)]" aria-hidden="true" />
      <div data-studio-route-group="home" className={`os-home-layout relative z-10 flex w-full max-w-[700px] flex-col items-center gap-4 sm:gap-7 ${expanded?staged?"-mt-12":"-mt-4":""}`}>
        <BrandLogo size="lg" className="os-home-brandmark" />
        {planning ?? <HomeComposer expanded={expanded} setFocusInside={setFocusInside} submit={submit} sending={sending} busy={busy} focusInside={focusInside} fileDragging={fileDragging} suggestions={suggestions} showSuggestions={showSuggestions} sendLock={sendLock} selected={selected} openSavedProject={openSavedProject} setValue={setValue} input={input} staged={staged} setAttachment={setAttachment} value={value} specialistBusy={specialistBusy} showPlaceholder={showPlaceholder} phrases={phrases} attach={attach} setAttachmentMenuOpen={setAttachmentMenuOpen} authUser={authUser} onOpenAccount={onOpenAccount} scope={scope} routeScene={routeScene} accountDialogOpen={accountDialogOpen} interactivePreview={interactivePreview} attachmentError={attachmentError} specialist={specialist}><HomeProjectChooser menu={menu} menuTrigger={menuTrigger} selected={selected} projects={projects} scope={scope} sending={sending} menuOpen={menuOpen} setMenuOpen={setMenuOpen} closeMenu={closeMenu} rename={rename} setRename={setRename} renaming={renaming} renameError={renameError} setRenameError={setRenameError} saveRename={saveRename} showAdminMode={showAdminMode} onOpenPrivateAdmin={onOpenPrivateAdmin} busy={busy} select={select} openSavedProject={openSavedProject} pendingOpenId={pendingOpenId} setPendingOpenId={setPendingOpenId} createNew={createNew} contextRequest={contextRequest} authUser={authUser} openGuestAccount={openGuestAccount}/></HomeComposer>}
        {planning&&planningAttachment&&<div className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-[#181818]/95 px-3 py-2 text-xs"><span className="min-w-0 flex-1 truncate">{planningAttachment} · Local media, ready for editor</span><button type="button" onClick={onRemovePlanningAttachment} aria-label={`Remove ${planningAttachment}`} className="grid size-8 shrink-0 place-items-center rounded-md hover:bg-white/10">×</button></div>}
        {interactivePreview&&previewFeedback}
        {!planning && importError && <p role="alert" className="text-xs text-red-300">{importError}</p>}
      </div>
    </main>
  )
}
