import {useEffect,useRef} from 'react'
import {createInlinePromptBrief} from '../promptBrief'
import './PromptAssistActions.css'

/** Only the qualified initial-site route may use this local rules-based brief.
 * No other surface, model, provider or execution is implicitly enabled. */
export function PromptAssistActions({draft,alwaysVisible=false,onApply,scope,allowBlog=false}:{draft:string;alwaysVisible?:boolean;onApply?:(text:string)=>void;scope?:string;allowBlog?:boolean}){
 const candidate=(value:string)=>{
   const brief=createInlinePromptBrief(value.trim())
   return brief&&(allowBlog||brief.category!=='blog')?brief:null
 }
 const proposal=onApply&&scope?candidate(draft):null
 const ready=Boolean(proposal)
 function apply(){
   if(!scope||!onApply||!proposal)return
   // The composer stays editable; only its explicit Send can submit.
   onApply(proposal.text)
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
 return <button type="button" aria-label={ready?'Enhance prompt locally':'AI enhance prompt'} aria-disabled={!ready} aria-description={ready?'Replace the editable draft with a local graph-based brief. No model, send or build.':'Unavailable for this draft. Your prompt is unchanged.'} title={ready?'Enhance prompt locally (rules)':'AI prompt enhancement unavailable'} className="os-prompt-assist grid size-10 shrink-0 place-items-center rounded-xl text-white/65 " data-prompt-enhance={ready?'local-ready':'unavailable'} onClick={apply}>
   <svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    <path className="os-assist-star" d="M12 3l1.9 5.6 5.6 1.9-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9L12 3z"/>
    <g ref={satellites} className="os-assist-glint"><path d="M19.5 15v5M17 17.5h5M5 3v4M3 5h4"/></g>
   </svg>
 </button>
}
