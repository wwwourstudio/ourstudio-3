import {useState} from 'react'
import {sourceProjectEditPrompt,type SourceProjectElement} from '../sourceProjectGraph'
import type {ContextMenuTab} from '../PreviewContextMenu'
/** The same project selection supplies a literal hint to Dojo. The source
 * locator, not the DOM ID or an element-specific endpoint, admits the leaf. */
export function SourceProjectSelection({element,tab,disabled,onClear,onPrompt}:{element:SourceProjectElement;tab:ContextMenuTab;disabled:boolean;onClear?:()=>void;onPrompt:(prompt:string)=>void}){
 const kind=tab==='content'?'label':'className',before=kind==='label'?element.textValue:element.classValue
 const [value,setValue]=useState(before??'')
 const prompt=sourceProjectEditPrompt(element,value,kind)
 return <section aria-label="Selected project element" className="mb-2 rounded-xl border border-line bg-panel p-2 text-xs"><div className="flex items-center gap-2"><span className="flex-1 text-white">{element.label}</span><button type="button" onClick={onClear} aria-label="Clear selected element" className="rounded px-2 py-1 text-muted">×</button></div><p className="break-all text-[10px] text-muted">{element.path}</p>{before?<div className="mt-2 flex flex-col gap-2"><label className="text-muted">{kind==='className'?'Source CSS classes · '+tab:'Text'}<input aria-label="Selected element value" value={value} onChange={e=>setValue(e.target.value)} className="mt-1 w-full rounded-md border border-line bg-shell px-2 py-1.5 text-white" disabled={disabled}/></label><button type="button" disabled={disabled||!prompt} onClick={()=>prompt&&onPrompt(prompt)} className="self-end rounded-md border border-line px-3 py-1.5 text-white disabled:opacity-40">Prepare change with Dojo</button></div>:<p className="mt-1 text-muted">No static {kind==='label'?'text':'class'} found in this rendered leaf. Ask Dojo to inspect its source graph; no preview-only edit will be saved.</p>}</section>
}
