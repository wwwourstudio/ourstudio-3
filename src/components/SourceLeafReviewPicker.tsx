import {useMemo,useState} from 'react'
import {sourceLeafChoices,selectedSourceLeaf,type SourceLeafInventory} from '../sourceLeafReview'
import {fieldClass,secondary} from './ComponentModelReviewFields'
type Props={inventory:SourceLeafInventory|null;selected:string;onSelect:(id:string)=>void;onInspect?:(id:string)=>boolean;onAudit?:()=>void}
/** Select one existing file, then one exact function or region. No text supplied
 * by the user can become an unaudited path or invented source identifier. */
export function SourceLeafReviewPicker({inventory,selected,onSelect,onInspect,onAudit}:Props){
 const initial=selectedSourceLeaf(inventory,selected)
 const [path,setPath]=useState(initial?.path??''),[fileQuery,setFileQuery]=useState(''),[kind,setKind]=useState<'function'|'region'>(selected.startsWith('source-region:')?'region':'function'),[query,setQuery]=useState(initial?.id??''),[offset,setOffset]=useState(0),[notice,setNotice]=useState('')
 const files=useMemo(()=>inventory?.files.filter(f=>f.path===path||f.path.toLowerCase().includes(fileQuery.trim().toLowerCase()))??[],[inventory,path,fileQuery])
 const visibleFiles=files.length<=200?files:[...files.filter(f=>f.path===path),...files.filter(f=>f.path!==path).slice(0,path?199:200)]
 const results=useMemo(()=>sourceLeafChoices(inventory,path,kind,query,offset),[inventory,path,kind,query,offset])
 const choice=useMemo(()=>selectedSourceLeaf(inventory,selected),[inventory,selected])
 const reset=()=>{onSelect('');setQuery('');setOffset(0);setNotice('')}
 return <div className="min-w-0 space-y-2">
  {!inventory?<><p className="text-muted">Audit source code before selecting a range.</p>{onAudit&&<button type="button" className={secondary} onClick={onAudit}>Audit source code</button>}</>:<>
   <label className="block text-muted">Find source file<input className={fieldClass} value={fileQuery} onChange={e=>setFileQuery(e.target.value)} placeholder="Search audited source files"/></label>
   <label className="block text-muted">Source file<select aria-label="Source file" className={fieldClass} value={path} onChange={e=>{setPath(e.target.value);reset()}}><option value="">Select source file</option>{visibleFiles.map(f=><option key={f.path} value={f.path}>{f.path}</option>)}</select></label>{files.length>200&&<p className="text-muted">Showing up to 200 files. Narrow the search to find the exact file.</p>}
   {path&&<><label className="block text-muted">Source range type<select aria-label="Source range type" className={fieldClass} value={kind} onChange={e=>{setKind(e.target.value as 'function'|'region');reset()}}><option value="function">Named functions</option><option value="region">Exact source ranges</option></select></label>
    <label className="block text-muted">Find exact range<input className={fieldClass} value={query} onChange={e=>{setQuery(e.target.value);setOffset(0);onSelect('')}} placeholder="Function or range name"/></label>
    <label className="block text-muted">Exact source leaf<select aria-label="Exact source leaf" className={fieldClass} value={selected} onChange={e=>{onSelect(e.target.value);setNotice('')}}><option value="">Select source leaf</option>{results.choices.map(l=><option key={l.id} value={l.id}>{l.name+' · '+l.start+'–'+l.end}</option>)}</select></label>
    <div className="flex items-center justify-between gap-2 text-muted"><button type="button" className={secondary} disabled={offset===0} onClick={()=>{setOffset(Math.max(0,offset-100));onSelect('')}}>Previous</button><span>{results.total?offset+1:0}–{Math.min(offset+100,results.total)} of {results.total}</span><button type="button" className={secondary} disabled={offset+100>=results.total} onClick={()=>{setOffset(offset+100);onSelect('')}}>Next</button></div>
   </>}
   {choice&&<div className="rounded-lg border border-line p-2 text-muted break-words"><p className="font-medium text-white">{choice.name}</p><p className="break-all">{choice.path}</p><p>Exact source range {choice.start}–{choice.end}</p>{onInspect&&<button type="button" className={secondary+' mt-2'} onClick={()=>setNotice(onInspect(choice.id)?'Opening the existing verified source inspector. Return here to review your replacement.':'The exact source inspector is unavailable. Audit the source and retry.')}>Inspect original in Code</button>}{notice&&<p role="status" className="mt-1">{notice}</p>}<p className="mt-1">Original code is verified in the existing Code inspector. This card does not fetch or guess source.</p></div>}
  </>}
 </div>
}
