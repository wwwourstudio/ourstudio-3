import {useState} from 'react'
import {sourceProjectSelectionRequest,type SourceProjectElement} from '../sourceProjectGraph'
import type {SourceLabelRequest} from '../dojoSourceLabelRequest'
/** Visual source selection is the current edit scope. Candidate preparation
 * goes through the existing exact Neo source worker and independent checks. */
export function SourceProjectSelection({element,disabled,onClear,onPrepare}:{element:SourceProjectElement;disabled:boolean;onClear?:()=>void;onPrepare:(request:SourceLabelRequest)=>void}){
 const [value,setValue]=useState(element.value??'')
 const candidate=sourceProjectSelectionRequest(element,value)
 return <section aria-label="Selected project element" className="mb-2 rounded-xl border border-line bg-panel p-2 text-xs"><div className="flex items-center gap-2"><span className="flex-1 text-white">{element.label}</span><button type="button" onClick={onClear} aria-label="Clear selected element" className="rounded px-2 py-1 text-muted">×</button></div><p className="break-all text-[10px] text-muted">{element.path}</p>{element.value?<div className="mt-2 flex flex-col gap-2"><label className="text-muted">{element.kind==='className'?'CSS classes':'Text'}<input aria-label="Selected element value" value={value} onChange={e=>setValue(e.target.value)} className="mt-1 w-full rounded-md border border-line bg-shell px-2 py-1.5 text-white" disabled={disabled}/></label><button type="button" disabled={disabled||!candidate} onClick={()=>candidate&&onPrepare(candidate)} className="self-end rounded-md border border-line px-3 py-1.5 text-white disabled:opacity-40">Prepare change</button></div>:<p className="mt-1 text-muted">Source selected. Ask Dojo for the change; this element has no qualified literal edit yet.</p>}</section>
}
