import type {FormEvent,RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {ProjectRecord} from '../projectStorage'
import {projectDisplayName} from '../projectDisplayName'
import {OWNER_LOCAL_ONLY} from '../localOnlyMode'
import {AnimatedSiteMenu} from './AnimatedSiteMenu'
import {Icon} from './Icon'

type RenameDraft={id:string;name:string}
type Props={
 menu:RefObject<HTMLDivElement|null>;menuTrigger:RefObject<HTMLButtonElement|null>
 selected:ProjectRecord|undefined;projects:ProjectRecord[];scope:string
 sending:boolean;menuOpen:boolean;setMenuOpen:(open:boolean)=>void;closeMenu:()=>void
 rename:RenameDraft|null;setRename:(draft:RenameDraft|null)=>void;renaming:boolean
 renameError:string;setRenameError:(error:string)=>void;saveRename:(event:FormEvent<HTMLFormElement>)=>Promise<void>
 showAdminMode:boolean;onOpenPrivateAdmin?:()=>void
 busy?:boolean;select:(id:string)=>void;openSavedProject:(id:string,confirmed?:boolean)=>void
 pendingOpenId:string|null;setPendingOpenId:(id:string|null)=>void
 createNew:()=>void;contextRequest:(text:string)=>void;authUser:User|null;openGuestAccount:()=>void
}
/** Existing project chooser presentation; navigation and scope remain owned by Home. */
export function HomeProjectChooser({menu,menuTrigger,selected,projects,scope,sending,menuOpen,setMenuOpen,closeMenu,rename,setRename,renaming,renameError,setRenameError,saveRename,showAdminMode,onOpenPrivateAdmin,busy,select,openSavedProject,pendingOpenId,setPendingOpenId,createNew,contextRequest,authUser,openGuestAccount}:Props){
  const compactAction='flex min-h-8 w-full items-center gap-1.5 rounded-md px-2 py-1 text-left text-xs text-white/75 hover:bg-white/[0.07] hover:text-white '
  return (
          <div ref={menu} className="os-home-project-chooser relative flex justify-start">
            <button ref={menuTrigger} type="button" aria-label="Choose site" aria-description={selected?"Current site: "+projectDisplayName(selected):"New site"} title={selected?"Choose site · "+projectDisplayName(selected):"Choose site · New site"} disabled={sending} aria-expanded={menuOpen} aria-controls="index-project-menu" onClick={()=>{if(menuOpen)closeMenu();else setMenuOpen(true)}} className="os-home-site-trigger relative inline-flex size-10 shrink-0 items-center justify-center gap-0.5 rounded-xl border-none text-white/65 transition-colors hover:text-white disabled:opacity-40">
              <Icon name="globe" size={17}/><Icon name="chevron" size={11}/>
            </button>
            <AnimatedSiteMenu open={menuOpen} id="index-project-menu" label="Projects" onEscape={()=>{closeMenu();menuTrigger.current?.focus()}} className="os-home-project-menu absolute left-0 z-30 w-[min(100%,248px)] overflow-y-auto overscroll-contain rounded-xl border border-white/[0.06] p-1 shadow-[0_12px_40px_#0008]">
              {selected&&<div className="mb-1 border-b border-white/[0.06] pb-1">
                <div className="mb-1 flex items-center justify-between px-1"><span className="text-[10px] font-semibold uppercase tracking-wider text-muted/75">Active site</span><span className="text-[10px] text-muted/60 tabular-nums">V{selected.current+1}</span></div>
                {rename?.id===selected.id?<form onSubmit={saveRename} className="flex min-w-0 items-center gap-1.5">
                  <input autoFocus maxLength={100} disabled={renaming} aria-label="Edit active site name" value={rename.name} onChange={event=>setRename({...rename,name:event.target.value})} className="h-9 min-w-0 flex-1 rounded-md border border-line bg-shell px-2 text-xs font-medium text-white "/>
                  <button type="submit" disabled={renaming||!rename.name.trim()} className="h-9 shrink-0 rounded-md bg-white px-2.5 text-[11px] font-semibold text-black disabled:opacity-50">{renaming?'Saving…':'Save'}</button>
                  <button type="button" disabled={renaming} aria-label="Cancel rename" className="grid size-9 shrink-0 place-items-center rounded-md text-white/60 hover:bg-white/10" onClick={()=>{setRename(null);setRenameError('');requestAnimationFrame(()=>menu.current?.querySelector<HTMLButtonElement>('[aria-label="Rename active site"]')?.focus())}}>×</button>
                </form>:<div className="flex items-center justify-between gap-1 rounded-md bg-white/[0.06] px-2 py-1"><span className="min-w-0 flex-1 truncate text-xs font-semibold text-white">{projectDisplayName(selected)}</span><button type="button" aria-label="Rename active site" onClick={()=>{setRename({id:selected.id,name:projectDisplayName(selected)});setRenameError('')}} className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-md px-1.5 text-[10px] font-medium text-muted hover:bg-white/10 hover:text-white"><Icon name="pencil" size={11}/>Edit</button></div>}
                {renameError&&<p role="alert" className="mt-1 break-words px-1 text-[11px] text-red-300">{renameError}</p>}
              </div>}
              {showAdminMode&&onOpenPrivateAdmin&&<button type="button" onClick={onOpenPrivateAdmin} className="mb-1 flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-[12px] hover:bg-white/10"><span>OurStudio</span><span className="text-[10px] text-muted">Protected · Super Admin</span></button>}
              {projects.length>0&&<div className="mb-1.5 flex items-center justify-between px-1"><span className="text-[10px] font-semibold uppercase tracking-wider text-muted/75">In progress</span><span className="text-[10px] text-muted/60 tabular-nums">{projects.length} editable</span></div>}
              {projects.map(p=><div key={p.id} className="min-w-0">
                <div className="flex min-w-0 items-center gap-1 rounded-lg">
                  <button type="button" disabled={renaming} className={compactAction+' min-w-0 flex-1'} aria-current={scope===p.id?'true':undefined} onClick={()=>select(p.id)}><span className="min-w-0 flex-1 truncate">{projectDisplayName(p)}</span><span className="shrink-0 text-[10px] text-white/45">{p.versions[p.current]?.site.buildPhase==='awaiting-clarification'?'Planning':'Draft'} · V{p.current+1}</span>{scope===p.id&&<span aria-hidden="true">✓</span>}</button>
                  <button type="button" aria-label={`Open ${projectDisplayName(p)} in editor`} title={`Open ${projectDisplayName(p)} in editor`} data-open-project={p.id} disabled={busy||renaming} onClick={()=>openSavedProject(p.id)} className="grid min-h-8 min-w-11 shrink-0 place-items-center rounded-md text-white/55 hover:bg-white/[0.08] hover:text-white disabled:opacity-40 sm:min-h-8 sm:min-w-9"><Icon name="diagonal" size={14}/></button>
                </div>
                {pendingOpenId===p.id&&<div className="mx-1 mb-1 space-y-2 rounded-lg border border-white/10 bg-white/[0.04] p-2.5" role="group" aria-label="Confirm opening without sending"><p className="text-[11px] leading-relaxed text-white/75">Open this editor without sending? Your unsent text and attachments will be discarded.</p><div className="flex flex-wrap items-center justify-end gap-1.5"><button data-open-cancel type="button" onClick={()=>{setPendingOpenId(null);Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('[data-open-project]')??[]).find(button=>button.dataset.openProject===p.id)?.focus()}} className="min-h-9 rounded-md px-2 text-xs text-white/60 hover:bg-white/10 ">Cancel</button><button type="button" disabled={busy} onClick={()=>openSavedProject(p.id,true)} className="min-h-9 rounded-md bg-white px-2 text-xs font-medium text-black hover:bg-white/85 disabled:opacity-40">Open without sending</button></div></div>}
              </div>)}
              {projects.length>0&&<div className="my-1 border-t border-white/10"/>}
              <button type="button" onClick={createNew} disabled={busy||renaming} className={compactAction}><span aria-hidden="true">+</span> Create new</button>
              {selected&&<><button type="button" onClick={()=>contextRequest('Show recent changes')} className={compactAction}>Recent changes</button><button type="button" onClick={()=>contextRequest('What needs verification?')} className={compactAction}>Needs verification?</button></>}
              {!OWNER_LOCAL_ONLY&&!authUser&&<button type="button" onClick={openGuestAccount} disabled={renaming} className={compactAction}>Sign up / Sign in</button>}
            </AnimatedSiteMenu>
          </div>
  )
}
