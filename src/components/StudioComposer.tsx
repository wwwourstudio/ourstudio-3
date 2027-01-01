import type {ComponentPropsWithRef} from 'react'
/** Common Admin composer chrome used by every project scope. The controller
 * supplies only scoped input, send handlers and currently supported controls. */
export function StudioComposerFrame({className='',...props}:ComponentPropsWithRef<'form'>){return <form {...props} data-builder-composer="true" className={`os-builder-composer relative isolate flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/[0.06] transition-colors ${className}`}/>}
/** Collapsed previews are presentation only. The same textarea owns its
 * entire value/placeholder, selection, focus, input and form submission. */
export function StudioComposerTextarea({expanded,showTyping=false,...props}:ComponentPropsWithRef<'textarea'>&{expanded:boolean;showTyping?:boolean}){
 const value=typeof props.value==='string'?props.value:''
 const excerpt=!expanded?(value||(!showTyping?props.placeholder??'':'')):''
 return <>
  <textarea {...props} className={`block min-w-0 w-full resize-none bg-transparent px-2 py-2.5 text-[13px] leading-5 outline-none ${excerpt?'text-transparent placeholder:text-transparent':showTyping?'text-white placeholder:text-transparent':'text-white placeholder:text-white/75'} ${expanded?'field-sizing-content max-h-32':'[field-sizing:fixed] h-10 overflow-hidden whitespace-nowrap'}`}/>
  {excerpt&&<span data-composer-excerpt="true" aria-hidden="true" className={`pointer-events-none absolute inset-x-2 top-2.5 block truncate text-[13px] leading-5 ${value?'text-white':'text-white/75'} ${props.disabled?'opacity-55':''}`}>{excerpt.replace(/\s+/g,' ').trim()}</span>}
 </>
}
export function builderComposerPlaceholder({count,selected,focused,locked,typing}:{count:number;selected?:{label:string;kind:string}|null;focused:boolean;locked:boolean;typing:boolean}){
 if(typing||locked)return ''
 if(count>1)return `Change ${count} selected items…`
 if(selected)return selected.kind==='media'?`Replace or restyle ${selected.label}…`:selected.kind==='container'?`Restyle ${selected.label} colors, spacing, or layout…`:`Change only ${selected.label} text, color, or spacing…`
 return focused?'':'What would you like to change?'
}
