import type { ChangeEvent } from 'react'

export function ComposerAttachmentButton({accept='image/*,video/*',onChange,label='Attach image or video',disabled=false}: {
  accept?:string;onChange:(event:ChangeEvent<HTMLInputElement>)=>void;label?:string;disabled?:boolean
}) {
  return <label className={`relative grid size-10 shrink-0 place-items-center rounded-xl text-muted/80 transition-colors duration-150 focus-within:ring-2 focus-within:ring-white/40 ${disabled?'opacity-40':'cursor-pointer hover:bg-white/[0.08] hover:text-white'}`} title={label}>
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} strokeLinecap="round" strokeLinejoin="round"><path d="m21.4 11.6-8.9 8.9a5 5 0 0 1-7.1-7.1l9.9-9.9a3.3 3.3 0 0 1 4.7 4.7l-9.9 9.9a1.7 1.7 0 0 1-2.4-2.4l8.9-8.9" /></svg>
    <input type="file" accept={accept} onChange={onChange} aria-label="Attach image or video" title={label} disabled={disabled} className="absolute inset-0 size-full cursor-pointer opacity-0 file:cursor-pointer" />
  </label>
}
