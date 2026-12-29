import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {createLocalPromptBrief} from '../promptBrief'
import './PromptAssistActions.css'

/** Only the qualified initial-site route may use this local rules-based brief.
 * No other surface, model, provider or execution is implicitly enabled. */
export function PromptAssistActions({draft,alwaysVisible=false,onApply,scope,allowBlog=false}:{draft:string;alwaysVisible?:boolean;onApply?:(text:string)=>void;scope?:string;allowBlog?:boolean}){
 const [review,setReview]=useState<{source:string;scope:string;editing:string}|null>(null)
 const dialog=useRef<HTMLDialogElement>(null)
 const trigger=useRef<HTMLButtonElement>(null)
 const candidate=(value:string)=>{
   const brief=createLocalPromptBrief(value.trim())
   return brief&&(allowBlog||brief.category!=='blog')?brief:null
 }
 const ready=Boolean(onApply&&scope&&candidate(draft))
 const currentReview=Boolean(review&&ready&&review.source===draft&&review.scope===scope)
 const proposal=currentReview&&review?candidate(review.editing):null
 useEffect(()=>{if(review&&!currentReview)setReview(null)},[review,currentReview])
 useEffect(()=>{
   if(!currentReview)return
   const el=dialog.current
   if(!el)return
   el.showModal()
   return()=>{if(el.open)el.close();trigger.current?.focus()}
 },[currentReview])
 function close(){setReview(null)}
 function apply(){
   if(!currentReview||!proposal||!onApply)return
   onApply(proposal.text);close()
 }
 const previousDraft=useRef('')
 const satellites=useRef<SVGGElement>(null)
 const pulse=useRef<Animation|null>(null)
 useEffect(()=>{
   const changed=previousDraft.current!==draft
   previousDraft.current=draft
   if(!draft.trim()){pulse.current?.cancel();pulse.current=null;return}
   if(!changed||!satellites.current||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
   // Coalesce fast typing into a subtle one-shot glint, never a busy loop.
   if(pulse.current?.playState==='running')return
   pulse.current=satellites.current.animate(
     [{opacity:.72,transform:'scale(.84)'},{opacity:1,transform:'scale(1.14)',offset:.4},{opacity:.72,transform:'scale(1)'}],
     {duration:440,easing:'cubic-bezier(.2,.65,.3,1)'}
   )
 },[draft])
 useEffect(()=>{
   const media=window.matchMedia('(prefers-reduced-motion: reduce)')
   const cancel=()=>{if(media.matches) pulse.current?.cancel()}
   media.addEventListener('change',cancel)
   return()=>{media.removeEventListener('change',cancel);pulse.current?.cancel()}
 },[])
 if(!draft.trim()&&!alwaysVisible)return null
 return <><button ref={trigger} type="button" aria-label={ready?'Enhance prompt locally':'AI enhance prompt'} aria-disabled={!ready} aria-description={ready?'Review a structured local-rules brief. No model, send or build.':'Unavailable for this draft. Your prompt is unchanged.'} title={ready?'Enhance prompt locally (rules)':'AI prompt enhancement unavailable'} className="os-prompt-assist grid size-10 shrink-0 place-items-center rounded-xl text-white/65 " data-prompt-enhance={ready?'local-ready':'unavailable'} onClick={()=>{if(ready&&scope)setReview({source:draft,scope,editing:draft})}}>
   <svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    <path className="os-assist-star" d="M12 3l1.9 5.6 5.6 1.9-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9L12 3z"/>
    <g ref={satellites} className="os-assist-glint"><path d="M19.5 15v5M17 17.5h5M5 3v4M3 5h4"/></g>
   </svg>
 </button>{currentReview&&review&&createPortal(<dialog ref={dialog} aria-labelledby="os-local-brief-title" onCancel={event=>{event.preventDefault();close()}} onKeyDown={event=>event.stopPropagation()} className="os-local-brief rounded-2xl border border-white/15 bg-[#171719] p-4 text-sm text-white shadow-2xl">
 <div className="flex items-center justify-between gap-3"><h2 id="os-local-brief-title" className="text-base font-semibold">Review local website brief</h2><button type="button" onClick={close} aria-label="Close brief" className="grid min-h-10 min-w-10 place-items-center rounded-lg hover:bg-white/10">×</button></div>
 <p className="mb-3 text-xs text-white/65">Local rules organize recognized requests, not a general AI rewrite. Nothing is sent or built until you send it separately.</p>
 <label className="block text-xs font-medium">Edit your original request<textarea aria-label="Edit original request" value={review.editing} onChange={event=>setReview({...review,editing:event.target.value})} maxLength={1000} rows={3} className="mt-1 block w-full resize-y rounded-lg border border-white/10 bg-black/20 p-2 text-sm text-white"/></label>
 {proposal?<div className="mt-3 rounded-lg bg-white/[0.04] p-3"><p className="text-xs font-medium text-white/75">Proposed brief</p><p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed">{proposal.text}</p></div>:<p role="status" className="mt-3 text-xs text-white/65">This request is outside the verified local scope. Try a doctor, service-business or product catalog website{allowBlog?', or a direct blog request':''}. Your draft is unchanged.</p>}
 <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={close} className="min-h-10 rounded-lg px-3 hover:bg-white/10">Cancel</button><button type="button" disabled={!proposal} onClick={apply} className="min-h-10 rounded-lg bg-white px-3 font-medium text-black disabled:opacity-40">Use brief</button></div>
 </dialog>,document.body)}</>
}
