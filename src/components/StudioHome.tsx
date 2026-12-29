import {PromptAssistActions} from './PromptAssistActions'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type DragEvent, type ReactNode } from 'react'
import type { User } from 'firebase/auth'
import { WaveguideBackground } from '../WaveguideBackground'
import { AnimatedSiteMenu } from './AnimatedSiteMenu'
import { BrandLogo } from './BrandLogo'
import { Icon } from './Icon'
import { AccountSettingsMenu } from './AccountSettingsMenu'
import type { AccountViewId } from '../dependencyMap'
import { SendStopButton } from './SendStopButton'
import { ComposerAttachmentButton } from './ComposerAttachmentButton'
import { HomeTypingPlaceholder } from './HomeTypingPlaceholder'
import { HOME_MEDIA_ACCEPT, homeSuggestions, validateHomeAttachment, homePlaceholderPhrases } from '../homeComposerContext'
import { listPublishedSites, type PublishedSiteSummary } from '../releaseClient'
import type { ProjectRecord } from '../projectStorage'

export function StudioHome({ onStart, routeScene='settled', routeParticlePulse=0, planning, onImport, importError, projects, onOpenProject, onRenameProject, onCreateNew, authUser, canViewPublished=false, accountDialogOpen=false, busy, planningAttachment, onRemovePlanningAttachment, onOpenAccount, onSignOut, getAdminToken,onOpenPrivateAdmin, cloudStatus='idle' }: {
  routeScene?:'loading'|'entering'|'settled'
  routeParticlePulse?:number
  onStart: (prompt: string, attachment?: File) => void
  onResume?: () => void
  planning?: ReactNode
  onImport?: (file: File) => void
  importError?: string
  projects: ProjectRecord[]
  onOpenProject:(id:string, prompt?:string, attachment?:File)=>void
  onRenameProject:(id:string,name:string)=>Promise<void>
  onCreateNew:()=>void
  authUser:User|null
  canViewPublished?:boolean
  accountDialogOpen?:boolean
  onOpenAccount:(view?:AccountViewId)=>void
  getAdminToken?:()=>Promise<string>
  onOpenPrivateAdmin?:()=>void
  onSignOut:()=>void
  cloudStatus?:'idle'|'syncing'|'synced'|'error'
  busy?:boolean
  planningAttachment?:string
  onRemovePlanningAttachment?:()=>void
}) {
  const accountRef=useRef<HTMLDivElement>(null)
  const [accountOpen,setAccountOpen]=useState(false)
  const [selectedId, setSelectedId] = useState('')
  const selected=projects.find(p=>p.id===selectedId)
  const [values,setValues]=useState<Record<string,string>>({})
  const [focusInside,setFocusInside]=useState(false)
  const [attachmentMenuOpen,setAttachmentMenuOpen]=useState(false)
  const [attachment,setAttachment]=useState<{scope:string;file:File}|null>(null)
  const [attachmentError,setAttachmentError]=useState('')
  const [fileDragging,setFileDragging]=useState(false)
  const [menuOpen,setMenuOpen]=useState(false)
  const [rename,setRename]=useState<{id:string;name:string}|null>(null)
  const [renaming,setRenaming]=useState(false)
  const [renameError,setRenameError]=useState('')
  const [pendingOpenId,setPendingOpenId]=useState<string|null>(null)
  const [liveOpen,setLiveOpen]=useState(false)
  const [liveState,setLiveState]=useState<'idle'|'loading'|'ready'|'error'>('idle')
  const [liveLinks,setLiveLinks]=useState<PublishedSiteSummary[]>([])
  const input=useRef<HTMLTextAreaElement>(null)
  const menu=useRef<HTMLDivElement>(null)
  const menuTrigger=useRef<HTMLButtonElement>(null)
  const scope=selected?.id??''
  const value=values[scope]??''
  const staged=attachment?.scope===scope?attachment.file:undefined
  const expanded=focusInside||attachmentMenuOpen||Boolean(value.trim()||staged)
  const setValue=(value:string)=>setValues(prev=>({...prev,[scope]:value}))
  function closeMenu(){if(renaming)return;setMenuOpen(false);setLiveOpen(false);setPendingOpenId(null);setRename(null);setRenameError('')}
  function select(id:string) {
    if(renaming)return
    setSelectedId(id);setAttachment(null);setAttachmentError('');closeMenu()
    requestAnimationFrame(()=>input.current?.focus())
  }
  // A row's name selects chat context; the arrow opens the saved editor only.
  // Home composer text/media is unsent, local, and not silently transferred.
  function openSavedProject(id:string,confirmed=false){
    if(busy||renaming||!projects.some(project=>project.id===id))return
    const hasUnsent=Object.values(values).some(text=>Boolean(text.trim()))||Boolean(attachment)
    if(hasUnsent&&!confirmed){setPendingOpenId(id);setMenuOpen(true);setLiveOpen(false);return}
    closeMenu();onOpenProject(id)
  }
  useEffect(()=>{
    if(!pendingOpenId)return
    const confirmation=menu.current?.querySelector<HTMLButtonElement>('[data-open-cancel]')
    confirmation?.focus()
  },[pendingOpenId])
  function openGuestAccount(){
    if(renaming)return
    menuTrigger.current?.focus();closeMenu();onOpenAccount('signin')
  }
  function createNew() {
    if (busy||renaming) return
    if(!authUser){openGuestAccount();return}
    select('');setValues(prev=>({...prev,'':''}));onCreateNew()
  }
  function attach(file:File) {
    setAttachmentError('')
    const problem=validateHomeAttachment(file)
    if(problem){setAttachmentError(problem);setAttachment(null);return false}
    setAttachment({scope,file});return true
  }
  // Only real file drags are accepted. Text/URL drags retain native behavior.
  function hasFiles(event:DragEvent<HTMLElement>){return Array.from(event.dataTransfer.types).includes('Files')}
  function overFiles(event:DragEvent<HTMLElement>){
    if(!hasFiles(event))return
    event.preventDefault()
    event.dataTransfer.dropEffect=busy||planning?'none':'copy'
    if(!busy&&!planning)setFileDragging(true)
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
    if(busy||planning)return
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
  useLayoutEffect(()=>{
    if(!menuOpen||!menu.current||!menuTrigger.current)return
    const holder=menu.current,trigger=menuTrigger.current
    const place=()=>{
      const rect=trigger.getBoundingClientRect(),viewport=window.visualViewport
      const top=viewport?.offsetTop??0,height=viewport?.height??window.innerHeight
      const above=Math.max(0,rect.top-top-15),below=Math.max(0,top+height-rect.bottom-15)
      holder.dataset.menuSide=below>=280||below>=above?'below':'above'
      holder.style.setProperty('--os-menu-height',Math.min(320,holder.dataset.menuSide==='above'?above:below)+'px')
    }
    place()
    const observer=new ResizeObserver(place)
    const layout=holder.closest('.os-home-layout')
    if(layout)observer.observe(layout)
    window.addEventListener('resize',place)
    window.visualViewport?.addEventListener('resize',place)
    window.visualViewport?.addEventListener('scroll',place)
    return()=>{observer.disconnect();window.removeEventListener('resize',place);window.visualViewport?.removeEventListener('resize',place);window.visualViewport?.removeEventListener('scroll',place)}
  },[menuOpen])
  useEffect(()=>{
    if(!menuOpen)return
    const outside=(event:PointerEvent)=>{if(!menu.current?.contains(event.target as Node))closeMenu()}
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();closeMenu();menuTrigger.current?.focus()}}
    document.addEventListener('pointerdown',outside)
    document.addEventListener('keydown',key)
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key)}
  },[menuOpen,renaming])
  useEffect(()=>{
    if(!liveOpen||!menuOpen||!authUser||!canViewPublished){setLiveLinks([]);setLiveState('idle');return}
    let active=true
    setLiveState('loading');setLiveLinks([])
    void listPublishedSites(authUser).then(rows=>{if(active){setLiveLinks(rows);setLiveState('ready')}}).catch(()=>{if(active)setLiveState('error')})
    return()=>{active=false}
  },[liveOpen,menuOpen,authUser,canViewPublished])
  async function saveRename(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(renaming||!rename||rename.id!==selected?.id)return
    setRenaming(true);setRenameError('')
    try{await onRenameProject(rename.id,rename.name);setRename(null);requestAnimationFrame(()=>menu.current?.querySelector<HTMLButtonElement>('[aria-label="Rename active site"]')?.focus())}
    catch(error){setRenameError(error instanceof Error?error.message:'Site name could not be saved.')}
    finally{setRenaming(false)}
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = value.trim()
    if(busy||renaming||(!text&&!selected)||(!text&&!staged))return
    if(selected)onOpenProject(selected.id,text,staged)
    else onStart(text,staged)
    setValue('');setAttachment(null);closeMenu()
  }
  const suggestions=useMemo(()=>homeSuggestions(selected),[selected])
  const phrases=homePlaceholderPhrases(suggestions)
  const showPlaceholder=routeScene==='settled'&&!expanded&&!value
  const showSuggestions=expanded&&!value.length&&suggestions.length>0
  const compactAction='flex min-h-8 w-full items-center gap-1.5 rounded-md px-2 py-1 text-left text-xs text-white/75 hover:bg-white/[0.07] hover:text-white focus-visible:outline focus-visible:outline-white'
  function contextRequest(text:string){if(selected&&!renaming){onOpenProject(selected.id,text,staged);setValue('');setAttachment(null);closeMenu()}}
  return (
    <main data-home-file-dragging={fileDragging?"true":"false"} onDragEnter={overFiles} onDragOver={overFiles} onDragLeave={leaveFiles} onDrop={dropFiles} className="relative isolate flex min-h-dvh items-center justify-center overflow-x-clip bg-shell px-4 py-6 sm:px-5 sm:py-12 text-ink">
      <WaveguideBackground pulseKey={routeParticlePulse} mode="ambient" active={routeScene!=='loading'} background="#101012" interactive={routeScene==='settled'} />
      <div data-studio-route-group="account" className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6"><AccountSettingsMenu accountRef={accountRef} authUser={authUser} accountOpen={accountOpen} dialogOpen={accountDialogOpen} setAccountOpen={setAccountOpen} cloudStatus={cloudStatus} getAdminToken={getAdminToken} onOpenPrivateAdmin={onOpenPrivateAdmin} onOpenAccount={onOpenAccount} onSignIn={()=>onOpenAccount('signin')} onSignOut={onSignOut}/></div>
      <div data-studio-route-group="home-vignette" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(20,20,20,0.18)_0%,rgba(10,10,12,0.74)_100%)]" aria-hidden="true" />
      <div data-studio-route-group="home" className={`os-home-layout relative z-10 flex w-full max-w-[640px] flex-col items-center gap-4 sm:gap-7 ${expanded?staged?"-mt-12":"-mt-4":""}`}>
        <BrandLogo size="lg" />
        {planning ?? <div className="w-full space-y-3" data-composer-expanded={expanded?'true':'false'}
          onFocusCapture={event=>{if(event.target instanceof HTMLElement&&event.target.closest('form'))setFocusInside(true)}}
          onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setFocusInside(false)}}>
          <form onSubmit={submit} data-composer-expanded={expanded?"true":"false"} data-home-composer-state={busy?"pending":expanded?"expanded":"idle"} className={`os-home-composer relative isolate flex w-full min-w-0 overflow-hidden rounded-2xl border border-white/15 bg-[#181818]/95 shadow-[0_20px_70px_#0007] transition-colors focus-within:border-white/40 ${fileDragging?"ring-1 ring-white/50":""} ${expanded?"flex-col p-2 sm:p-3":"flex-row items-center gap-1 p-1 sm:p-1.5"}`}>
            {expanded&&suggestions.length>0&&<div className="os-home-pill-fold" data-pills-visible={showSuggestions?"true":"false"} inert={!showSuggestions} aria-hidden={!showSuggestions}><div className="min-h-0 overflow-hidden"><div aria-label="Suggested next actions" className="flex min-w-0 flex-wrap gap-1.5 px-1 pb-2">{suggestions.map(s=><button key={s.label} type="button" onClick={()=>{if(s.kind==='resume'&&selected)openSavedProject(selected.id);else{setValue(s.prompt);input.current?.focus()}}} className="min-h-8 max-w-full rounded-full border border-white/10 bg-[#181818]/60 px-2.5 text-xs text-white/65 hover:border-white/30 hover:text-white focus-visible:outline focus-visible:outline-white sm:px-3">{s.label}</button>)}</div></div></div>}
            {staged&&<div className="flex min-w-0 items-center gap-2 border-b border-white/10 px-2 py-2 text-xs"><span className="min-w-0 flex-1 truncate">{staged.name}</span><span className="shrink-0 text-white/50">Local</span><button type="button" onClick={()=>setAttachment(null)} aria-label={`Remove ${staged.name}`} className="grid size-8 shrink-0 place-items-center rounded-md hover:bg-white/10">×</button></div>}
            <label htmlFor="studio-first-prompt" className="sr-only">What would you like to build?</label>
            <div className="relative min-w-0 flex-1">
            <textarea ref={input} id="studio-first-prompt" rows={expanded?2:1} value={value} maxLength={1000} onChange={event=>setValue(event.target.value)}
              onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();event.currentTarget.form?.requestSubmit()}}}
              placeholder={selected?(suggestions[0]?.label??'What should we improve next?'):'What would you like to build?'}
              className={`block w-full min-w-0 resize-none bg-transparent px-2 py-2 text-base leading-6 text-white outline-none ${showPlaceholder?"placeholder:text-transparent":"placeholder:text-white/55"} ${expanded?"field-sizing-content min-h-16 max-h-48":"[field-sizing:fixed] h-10 min-h-10 max-h-10 overflow-hidden"}`}/>
            {showPlaceholder&&<HomeTypingPlaceholder phrases={phrases}/>}
            </div>
            {!expanded&&<SendStopButton running={false} canSend={false} onStop={()=>{}}/>}
            {expanded&&<div className="flex min-w-0 items-center justify-between gap-2">
              <ComposerAttachmentButton accept={HOME_MEDIA_ACCEPT} onChange={e=>{const f=e.target.files?.[0];e.target.value='';return f?attach(f):false}} onMenuOpenChange={setAttachmentMenuOpen} signedIn={Boolean(authUser)} onSignIn={()=>onOpenAccount('signin')}/>
              <div className="flex items-center gap-1"><PromptAssistActions hasText={Boolean(value.trim())}/><SendStopButton running={false} canSend={Boolean(value.trim()||selected&&staged)} onStop={()=>{}}/></div>
            </div>}
            {attachmentError&&<p role="alert" className="px-2 pb-1 text-xs text-red-300">{attachmentError}</p>}
            {staged&&<p className="px-2 pb-1 text-[11px] text-white/60">Local media. Place it explicitly in the editor; chat does not analyze or upload it.</p>}
          </form>
          <div ref={menu} className="os-home-project-chooser relative flex justify-start">
            <button ref={menuTrigger} type="button" aria-label="Choose site" aria-expanded={menuOpen} aria-controls="index-project-menu" onClick={()=>{if(menuOpen)closeMenu();else setMenuOpen(true)}} className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.025] px-2.5 text-xs font-medium text-white/65 hover:bg-white/[0.05] hover:text-white focus-visible:outline focus-visible:outline-white">
              <span className="max-w-[60vw] truncate">{selected?.name??'New site'}</span><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 9 6 6 6-6"/></svg>
            </button>
            <AnimatedSiteMenu open={menuOpen} id="index-project-menu" label="Projects" onEscape={()=>{closeMenu();menuTrigger.current?.focus()}} className="os-home-project-menu absolute left-0 z-30 w-[min(100%,248px)] overflow-y-auto overscroll-contain rounded-xl border border-white/12 bg-[#191919] p-1 shadow-[0_12px_40px_#0008]">
              {selected&&<div className="mb-1 border-b border-white/[0.06] pb-1">
                <div className="mb-1 flex items-center justify-between px-1"><span className="text-[10px] font-semibold uppercase tracking-wider text-muted/75">Active site</span><span className="text-[10px] text-muted/60 tabular-nums">V{selected.current+1}</span></div>
                {rename?.id===selected.id?<form onSubmit={saveRename} className="flex min-w-0 items-center gap-1.5">
                  <input autoFocus maxLength={100} disabled={renaming} aria-label="Edit active site name" value={rename.name} onChange={event=>setRename({...rename,name:event.target.value})} className="h-9 min-w-0 flex-1 rounded-md border border-line bg-shell px-2 text-xs font-medium text-white focus-visible:ring-1 focus-visible:ring-white/40"/>
                  <button type="submit" disabled={renaming||!rename.name.trim()} className="h-9 shrink-0 rounded-md bg-white px-2.5 text-[11px] font-semibold text-black disabled:opacity-50">{renaming?'Saving…':'Save'}</button>
                  <button type="button" disabled={renaming} aria-label="Cancel rename" className="grid size-9 shrink-0 place-items-center rounded-md text-white/60 hover:bg-white/10" onClick={()=>{setRename(null);setRenameError('');requestAnimationFrame(()=>menu.current?.querySelector<HTMLButtonElement>('[aria-label="Rename active site"]')?.focus())}}>×</button>
                </form>:<div className="flex items-center justify-between gap-1 rounded-md bg-white/[0.06] px-2 py-1"><span className="min-w-0 flex-1 truncate text-xs font-semibold text-white">{selected.name}</span><button type="button" aria-label="Rename active site" onClick={()=>{setRename({id:selected.id,name:selected.name});setRenameError('')}} className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-md px-1.5 text-[10px] font-medium text-muted hover:bg-white/10 hover:text-white"><Icon name="pencil" size={11}/>Edit</button></div>}
                {renameError&&<p role="alert" className="mt-1 break-words px-1 text-[11px] text-red-300">{renameError}</p>}
              </div>}
              {projects.length>0&&<div className="mb-1.5 flex items-center justify-between px-1"><span className="text-[10px] font-semibold uppercase tracking-wider text-muted/75">In progress</span><span className="text-[10px] text-muted/60 tabular-nums">{projects.length} editable</span></div>}
              {projects.map(p=><div key={p.id} className="min-w-0">
                <div className="flex min-w-0 items-center gap-1 rounded-lg">
                  <button type="button" disabled={renaming} className={compactAction+' min-w-0 flex-1'} aria-current={scope===p.id?'true':undefined} onClick={()=>select(p.id)}><span className="min-w-0 flex-1 truncate">{p.name}</span><span className="shrink-0 text-[10px] text-white/45">{p.versions[p.current]?.site.buildPhase==='awaiting-clarification'?'Planning':'Draft'} · V{p.current+1}</span>{scope===p.id&&<span aria-hidden="true">✓</span>}</button>
                  <button type="button" aria-label={`Open ${p.name} in editor`} title={`Open ${p.name} in editor`} data-open-project={p.id} disabled={busy||renaming} onClick={()=>openSavedProject(p.id)} className="grid min-h-8 min-w-11 shrink-0 place-items-center rounded-md text-white/55 hover:bg-white/[0.08] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40 sm:min-h-8 sm:min-w-9"><Icon name="diagonal" size={14}/></button>
                </div>
                {pendingOpenId===p.id&&<div className="mx-1 mb-1 space-y-2 rounded-lg border border-white/10 bg-white/[0.04] p-2.5" role="group" aria-label="Confirm opening without sending"><p className="text-[11px] leading-relaxed text-white/75">Open this editor without sending? Your unsent text and attachments will be discarded.</p><div className="flex flex-wrap items-center justify-end gap-1.5"><button data-open-cancel type="button" onClick={()=>{setPendingOpenId(null);Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('[data-open-project]')??[]).find(button=>button.dataset.openProject===p.id)?.focus()}} className="min-h-9 rounded-md px-2 text-xs text-white/60 hover:bg-white/10 focus-visible:outline focus-visible:outline-white">Cancel</button><button type="button" disabled={busy} onClick={()=>openSavedProject(p.id,true)} className="min-h-9 rounded-md bg-white px-2 text-xs font-medium text-black hover:bg-white/85 focus-visible:outline focus-visible:outline-white disabled:opacity-40">Open without sending</button></div></div>}
              </div>)}
              {projects.length>0&&<div className="my-1 border-t border-white/10"/>}
              <button type="button" onClick={createNew} disabled={busy||renaming} className={compactAction}><span aria-hidden="true">+</span> Create new</button>
              {selected&&<><button type="button" onClick={()=>contextRequest('Show recent changes')} className={compactAction}>Recent changes</button><button type="button" onClick={()=>contextRequest('What needs verification?')} className={compactAction}>Needs verification?</button></>}
              {!authUser&&<button type="button" onClick={openGuestAccount} disabled={renaming} className={compactAction}>Sign up / Sign in</button>}
              {canViewPublished&&authUser&&<button type="button" aria-expanded={liveOpen} onClick={()=>setLiveOpen(v=>!v)} className={compactAction}>Published links <span aria-hidden="true" className="ml-auto">{liveOpen?'−':'+'}</span></button>}
              {canViewPublished&&authUser&&liveOpen&&<div aria-label="Published site links" className="space-y-1 rounded-md bg-white/[0.03] px-2.5 py-2 text-[11px] leading-relaxed text-white/60">
                {liveState==='loading'?<p role="status">Checking owned live links…</p>:liveState==='error'?<p role="status">Live links are unavailable.</p>:liveLinks.length===0?<p>No confirmed live links.</p>:liveLinks.map(link=><a key={link.slug} className="block min-h-9 break-words py-2 hover:text-white" href={link.url} target="_blank" rel="noreferrer">{link.title} · {link.versionLabel} ↗</a>)}
              </div>}
              {onImport&&<label className={compactAction+' cursor-pointer'}>Import private project<input type="file" accept=".json,application/json" className="sr-only" onChange={e=>{const f=e.target.files?.[0];if(f)onImport(f);e.target.value='';closeMenu()}}/></label>}
            </AnimatedSiteMenu>
          </div>

        </div>}
        {planning&&planningAttachment&&<div className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-[#181818]/95 px-3 py-2 text-xs"><span className="min-w-0 flex-1 truncate">{planningAttachment} · Local media, ready for editor</span><button type="button" onClick={onRemovePlanningAttachment} aria-label={`Remove ${planningAttachment}`} className="grid size-8 shrink-0 place-items-center rounded-md hover:bg-white/10">×</button></div>}
        {!planning && importError && <p role="alert" className="text-xs text-red-300">{importError}</p>}
      </div>
    </main>
  )
}
