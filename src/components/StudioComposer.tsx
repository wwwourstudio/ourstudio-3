import type {ComponentPropsWithRef} from 'react'
/** Common Admin composer chrome used by every project scope. The controller
 * supplies only scoped input, send handlers and currently supported controls. */
export function StudioComposerFrame({className='',...props}:ComponentPropsWithRef<'form'>){return <form {...props} data-builder-composer="true" className={`os-builder-composer relative isolate flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/[0.06] transition-colors ${className}`}/>}
export function StudioComposerTextarea({expanded,showTyping=false,...props}:ComponentPropsWithRef<'textarea'>&{expanded:boolean;showTyping?:boolean}){return <textarea {...props} className={`block min-w-0 w-full resize-none bg-transparent px-2 py-2.5 text-[13px] leading-5 text-white outline-none ${showTyping?'placeholder:text-transparent':'placeholder:text-white/75'} ${expanded?'field-sizing-content max-h-32':'[field-sizing:fixed] h-10 overflow-hidden'}`}/>}
