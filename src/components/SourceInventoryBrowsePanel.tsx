import {useEffect,useRef,useState} from 'react'
import type {User} from 'firebase/auth'
import {auth} from '../firebase'
import type {SourceInventoryIndex,SourceInventoryPage} from '../sourceInventoryPageContract'
import type {openOwnerSourceInventory} from '../ownerSourceCiClient'
type Pager=Awaited<ReturnType<typeof openOwnerSourceInventory>>
const field='h-8 w-full min-w-0 rounded-md border border-line bg-shell px-2.5 text-[11px] text-white focus-visible:outline focus-visible:outline-white/50 disabled:opacity-40'
const button='inline-flex h-7 shrink-0 items-center justify-center rounded-md px-2.5 text-[11px] font-medium text-muted hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-white/50 disabled:opacity-40'
/** Explicit read-only browse path: only file metadata and one 100-region page are rendered. */
export function SourceInventoryBrowsePanel({user,onClose,compact=false}:{user:User;onClose?:()=>void;compact?:boolean}){
 const [expanded,setExpanded]=useState(!compact)
 const [index,setIndex]=useState<SourceInventoryIndex|null>(null),[path,setPath]=useState(''),[filter,setFilter]=useState(''),[filePage,setFilePage]=useState(0),[page,setPage]=useState<SourceInventoryPage|null>(null),[issue,setIssue]=useState(''),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0),[stats,setStats]=useState<ReturnType<Pager['stats']>|null>(null)
 const pager=useRef<Pager|null>(null),pageController=useRef<AbortController|null>(null),alive=useRef(false),isCurrent=()=>alive.current&&auth.currentUser===user&&user.emailVerified
 useEffect(()=>{alive.current=true;const c=new AbortController();setIndex(null);setPath('');setPage(null);setStats(null);setIssue('');setBusy(true);void import('../ownerSourceCiClient').then(m=>m.openOwnerSourceInventory(user,c.signal,isCurrent)).then(p=>{if(!isCurrent()||c.signal.aborted){p.close();return}pager.current=p;setIndex(p.metadata());setStats(p.stats())}).catch(e=>{if(isCurrent()&&!c.signal.aborted)setIssue(e instanceof Error?e.message:'Paged source inventory unavailable.')}).finally(()=>{if(isCurrent()&&!c.signal.aborted)setBusy(false)});return()=>{alive.current=false;c.abort();pageController.current?.abort();pager.current?.close();pager.current=null}},[user,refresh])
 async function open(value:string,ordinal:number){if(!pager.current||!isCurrent()||busy)return;pageController.current?.abort();const c=new AbortController();pageController.current=c;setPath(value);setPage(null);setIssue('');setBusy(true);try{const p=await pager.current.page(value,ordinal,c.signal);if(isCurrent()&&!c.signal.aborted){setPage(p);setStats(pager.current.stats())}}catch(e){if(isCurrent()&&!c.signal.aborted)setIssue(e instanceof Error?e.message:'Exact source page unavailable.')}finally{if(isCurrent()&&!c.signal.aborted)setBusy(false)}}
 const matching=index?.files.filter(f=>f.path.toLowerCase().includes(filter.trim().toLowerCase()))??[],file=index?.files.find(f=>f.path===path),maxFilePage=Math.max(0,Math.ceil(matching.length/50)-1),visible=matching.slice(filePage*50,filePage*50+50)
 return <section aria-label="Paged source inventory" className={compact?'min-w-0 space-y-3 text-xs':'min-w-0 space-y-3 rounded-lg border border-line bg-shell p-4 text-xs'}>
 <header className="flex flex-wrap items-start justify-between gap-3">
   <div className="min-w-0 space-y-1"><h3 className="text-xs font-semibold text-white">Source inventory</h3><p className="max-w-xl text-[11px] leading-relaxed text-muted">Browse the files mapped to this project. Read-only; nothing is edited or compiled.</p></div>
   <div className="flex min-w-0 flex-wrap items-center gap-1"><button className={button} type="button" disabled={busy} onClick={()=>setRefresh(x=>x+1)}>Refresh inventory</button>{compact?<button className={button} type="button" aria-expanded={expanded} onClick={()=>setExpanded(x=>!x)}>{expanded?'Hide source files':'Browse source files'}</button>:<button className={button} type="button" onClick={onClose}>Close</button>}</div>
 </header>
 {busy&&<p role="status" className="text-[11px] leading-relaxed text-muted">{index?'Checking the selected file page…':'Reading the source file list…'}</p>}
 {issue&&<p role="alert" className="break-words text-[11px] leading-relaxed text-amber-300">{issue}</p>}
 {index&&<>
  <p className="text-[11px] font-medium text-white/80">{index.files.length.toLocaleString()} mapped source files available. Choose a file to inspect its exact records.</p>
  {!index.sourceParseComplete&&<p role="status" className="text-[11px] text-amber-300">Some source parsing is unavailable at this revision.</p>}
  {expanded&&<div className="space-y-3 border-t border-white/[0.07] pt-3">
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      <label className="min-w-0 space-y-1 text-[11px] text-muted"><span className="block">Find source file</span><input className={field} value={filter} onChange={e=>{setFilter(e.target.value);setFilePage(0)}}/></label>
      <label className="min-w-0 space-y-1 text-[11px] text-muted"><span className="block">Source file</span><select className={field+' truncate'} aria-label="Inventory source file" disabled={busy} value={path} onChange={e=>{const v=e.target.value;setPath(v);setPage(null);if(index.files.find(f=>f.path===v)?.pages.length)void open(v,0)}}><option value="">Choose source file…</option>{path&&!visible.some(f=>f.path===path)&&<option value={path}>{path}</option>}{visible.map(f=><option key={f.path} value={f.path}>{f.path} ({f.regionCount})</option>)}</select></label>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted"><button className={button} disabled={filePage===0} type="button" onClick={()=>setFilePage(n=>n-1)}>Previous files</button><span className="tabular-nums">{matching.length?filePage*50+1:0}–{Math.min(matching.length,filePage*50+50)} of {matching.length}</span><button className={button} disabled={filePage>=maxFilePage} type="button" onClick={()=>setFilePage(n=>n+1)}>Next files</button></div>
    {file&&<div className="space-y-2 border-t border-white/[0.07] pt-3">
      <p className="break-all font-medium text-white">{file.path}</p><p className="text-[11px] text-muted">{file.regionCount} regions · {file.functions.length} functions · {file.imports.length} imports · {file.syntax}</p>
      {page&&<><div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted"><button className={button} type="button" disabled={busy||page.ordinal===0} onClick={()=>void open(path,page.ordinal-1)}>Previous regions</button><span aria-label="Source region page" className="tabular-nums">{page.ordinal+1} / {file.pages.length}</span><button className={button} type="button" disabled={busy||page.ordinal+1===file.pages.length} onClick={()=>void open(path,page.ordinal+1)}>Next regions</button></div>
       <ul aria-label="Exact source region records" className="max-h-64 min-w-0 divide-y divide-white/[0.07] overflow-auto">{page.records.map(r=><li key={r.start} className="py-2"><details><summary className="cursor-pointer break-words text-[11px] text-white/80 hover:text-white">{r.kind} · {r.start}–{r.end}</summary><p className="mt-1 break-all text-[11px] text-muted">SHA-256 {r.sha256}</p></details></li>)}</ul></>}
    </div>}
  </div>}
  <details className="border-t border-white/[0.07] pt-2 text-[11px] leading-relaxed text-muted"><summary className="w-fit cursor-pointer rounded-md py-1 hover:text-white">Technical inventory details</summary><div className="mt-2 space-y-2"><p>{index.files.length} source files · {index.regionCount.toLocaleString()} exact region records indexed</p><p>Pinned revision {index.revision.slice(0,12)}. Indexed region receipts are not all loaded. {index.sourceParseComplete?'Source parsing complete at this pin.':'Some source parsing is unavailable.'} Read-only, not execution or compilation.</p>{stats&&<p>{stats.residentRegions} region records resident · {stats.verifiedPages}/{stats.indexedPages} pages independently checked. Full inventory audit is separate.</p>}<p className="break-all">Git tree {index.tree}<br/>Canonical graph SHA-256 {index.sourceGraphDigest}<br/>Index receipt {index.indexDigest}</p></div></details>
 </>}
 </section>
}
