import type {Dispatch,SetStateAction,RefObject,FormEvent,ReactNode} from 'react'
import type {User} from 'firebase/auth'
import {auth} from '../firebase'
import {OWNER_LOCAL_ONLY} from '../localOnlyMode'
import type {AxiomChatReceipt} from '../axiomBrowserRuntime/chat'
import type {ProjectRecord} from '../projectStorage'
import type {AccountViewId} from '../dependencyMap'
import {HOME_MEDIA_ACCEPT, type homeSuggestions} from '../homeComposerContext'
import {ComposerSuggestionRail} from './ComposerSuggestionRail'
import {PromptAssistActions} from './PromptAssistActions'
import {SendStopButton} from './SendStopButton'
import {ComposerAttachmentButton} from './ComposerAttachmentButton'
import {HomeTypingPlaceholder} from './HomeTypingPlaceholder'
type Setter<T>=Dispatch<SetStateAction<T>>
type Props={
 expanded:boolean;setFocusInside:Setter<boolean>;submit:(event:FormEvent<HTMLFormElement>)=>void;sending:boolean;busy?:boolean;focusInside:boolean;fileDragging:boolean;suggestions:ReturnType<typeof homeSuggestions>;showSuggestions:boolean;sendLock:RefObject<boolean>;selected:ProjectRecord|undefined;openSavedProject:(id:string,confirmed?:boolean)=>void;setValue:(value:string)=>void;input:RefObject<HTMLTextAreaElement|null>;staged?:File;setAttachment:Setter<{scope:string;file:File}|null>;value:string;specialistBusy:boolean;showPlaceholder:boolean;phrases:readonly string[];attach:(file:File)=>boolean;setAttachmentMenuOpen:Setter<boolean>;authUser:User|null;onOpenAccount:(view?:AccountViewId)=>void;scope:string;routeScene:'loading'|'entering'|'settled';accountDialogOpen:boolean;interactivePreview:boolean;attachmentError:string;specialist:{reply:string;receipt?:AxiomChatReceipt}|null;children:ReactNode
}
export function HomeComposer({expanded,setFocusInside,submit,sending,busy,focusInside,fileDragging,suggestions,showSuggestions,sendLock,selected,openSavedProject,setValue,input,staged,setAttachment,value,specialistBusy,showPlaceholder,phrases,attach,setAttachmentMenuOpen,authUser,onOpenAccount,scope,routeScene,accountDialogOpen,interactivePreview,attachmentError,specialist,children}:Props){
  return (<div data-el="source-home-composer" className="w-full space-y-3" data-composer-expanded={expanded?'true':'false'}
          onFocusCapture={event=>{if(event.target instanceof HTMLElement&&event.target.closest('form'))setFocusInside(true)}}
          onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setFocusInside(false)}}>
          <form onSubmit={submit} data-composer-expanded={expanded?"true":"false"} data-home-composer-state={sending?"sending":busy?"pending":expanded?"expanded":"idle"} data-home-composer-focused={focusInside?"true":"false"} aria-busy={sending||busy||undefined} className={`os-home-composer relative isolate flex w-full min-w-0 overflow-hidden rounded-2xl border border-white/[0.06] shadow-[0_20px_70px_#0007] transition-colors ${fileDragging?"ring-1 ring-white/50":""} ${expanded?"flex-col p-2 sm:p-3":"flex-row items-center gap-1 p-1 sm:p-1.5"}`}>
            {expanded&&suggestions.length>0&&<div className="os-home-pill-fold" data-pills-visible={showSuggestions?"true":"false"} inert={!showSuggestions} aria-hidden={!showSuggestions}><div className="min-h-0 overflow-hidden"><ComposerSuggestionRail label="Suggested next actions" className="px-1 pb-2">{suggestions.map(s=><button key={s.label} type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>{if(sendLock.current)return;if(s.kind==='resume'&&selected)openSavedProject(selected.id);else{setValue(s.prompt);input.current?.focus()}}} className="os-composer-suggestion min-h-8 max-w-full rounded-full border border-white/10 bg-white/[0.025] px-2.5 text-xs text-white/75 transition-colors hover:bg-white/[0.08] hover:text-white sm:px-3">{s.label}</button>)}</ComposerSuggestionRail></div></div>}
            {staged&&<div className="flex min-w-0 items-center gap-2 border-b border-white/10 px-2 py-2 text-xs"><span className="min-w-0 flex-1 truncate">{staged.name}</span><span className="shrink-0 text-white/50">Local</span><button type="button" onClick={()=>setAttachment(null)} disabled={sending} aria-label={`Remove ${staged.name}`} className="grid size-8 shrink-0 place-items-center rounded-md hover:bg-white/10">×</button></div>}
            <label data-el="source-home-prompt-label" htmlFor="studio-first-prompt" className="sr-only">What would you like to build?</label>
            <div className="relative min-w-0 flex-1">
            <textarea data-el="source-home-prompt" ref={input} id="studio-first-prompt" rows={expanded?2:1} value={value} readOnly={sending||specialistBusy} maxLength={4096} onChange={event=>setValue(event.target.value)}
              onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();event.currentTarget.form?.requestSubmit()}}}
              placeholder={showPlaceholder||focusInside?'':selected?(suggestions[0]?.label??'What should we improve next?'):'What would you like to build?'}
              className={`block w-full min-w-0 resize-none bg-transparent px-2 py-2 ${expanded?"text-base":"text-sm sm:text-base"} leading-6 text-white outline-none ${showPlaceholder?"placeholder:text-transparent":"placeholder:text-white/75"} ${expanded?"field-sizing-content min-h-16 max-h-48":"[field-sizing:fixed] h-10 min-h-10 max-h-10 overflow-hidden"}`}/>
            {showPlaceholder&&<HomeTypingPlaceholder phrases={phrases}/>}
            </div>
            <div className={`flex min-w-0 items-center gap-1 ${expanded?'justify-between':'shrink-0 justify-end'}`}>
              {expanded&&<ComposerAttachmentButton disabled={sending} accept={HOME_MEDIA_ACCEPT} onChange={e=>{const f=e.target.files?.[0];e.target.value='';return f?attach(f):false}} onMenuOpenChange={setAttachmentMenuOpen} signedIn={Boolean(authUser)} onSignIn={OWNER_LOCAL_ONLY?undefined:()=>onOpenAccount('signin')}/>}
              <div className="flex shrink-0 items-center gap-0"><PromptAssistActions draft={value} alwaysVisible allowBlog scope={JSON.stringify([authUser?.uid??null,scope,routeScene])} onApply={!selected&&!sending&&!busy&&routeScene==='settled'&&!accountDialogOpen?text=>{if(interactivePreview||(auth.currentUser?.uid??null)===(authUser?.uid??null)){setValue(text);input.current?.focus()}}:undefined}/><SendStopButton running={false} canSend={!sending&&!specialistBusy&&Boolean(value.trim()||selected&&staged)} onStop={()=>{}}/></div>
            </div>
            {attachmentError&&<p role="alert" className="px-2 pb-1 text-xs text-red-300">{attachmentError}</p>}
            {staged&&<p className="px-2 pb-1 text-[11px] text-white/60">Local media. Place it explicitly in the editor; chat does not analyze or upload it.</p>}
          </form>
          {specialistBusy&&<p role="status" className="text-xs text-white/70">Dojo is running canonical Axiom locally…</p>}
          {specialist&&<div className="rounded-lg border border-white/10 p-3 text-xs" aria-label="Dojo home reply"><strong>Dojo</strong><p className="mt-1 text-white/80">{specialist.reply}</p>{specialist.receipt&&<details aria-label="Home canonical Axiom receipt"><summary>Canonical Axiom · {specialist.receipt.backend}</summary><pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all">{JSON.stringify(specialist.receipt.result,null,2)}</pre></details>}</div>}
          {children}
        </div>)
}
