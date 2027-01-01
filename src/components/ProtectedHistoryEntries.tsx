import type {ProtectedHistory} from '../protectedHistory'
export function ProtectedHistoryEntries({history,loading,error,onRefresh}:{history:ProtectedHistory|null;loading:boolean;error:boolean;onRefresh:()=>void}){
 return <div aria-label="OurStudio protected history" className="min-w-0 space-y-5">
  <div className="flex items-start justify-between gap-2"><p className="text-xs text-muted">Only saved OurStudio source and Matrix evidence. Draft checks are not live publication.</p><button type="button" disabled={loading} onClick={onRefresh} className="shrink-0 rounded-md border border-line px-2 py-1 text-xs text-muted hover:text-white disabled:opacity-40">Refresh</button></div>
  {loading&&<p role="status" className="text-xs text-muted">Reading verified owner history…</p>}
  {error&&<p role="alert" className="text-xs text-muted">Verified owner history is unavailable. No other project history is shown.</p>}
  {history?.sections.map(section=><section key={section.name} aria-label={section.name} className="min-w-0 space-y-2">
   <h3 className="flex items-baseline justify-between gap-2 text-xs font-semibold text-white"><span>{section.name}</span><span className="tabular-nums text-[10px] font-normal text-muted">{section.records.length}</span></h3>
   {section.unavailable&&<p className="text-xs text-muted">History readback unavailable. No entry inferred.</p>}
   {!section.unavailable&&!section.records.length&&<p className="text-xs text-muted">No saved records on this device.</p>}
   {section.unreadable>0&&<p className="text-xs text-muted">{section.unreadable} saved record{section.unreadable===1?'':'s'} could not be verified.</p>}
   {section.total>section.records.length+section.unreadable&&<p className="text-xs text-muted">Showing {section.records.length} verified records from {section.total} saved addresses.</p>}
   <ol className="relative space-y-3 before:absolute before:top-3 before:bottom-3 before:left-[11px] before:w-px before:bg-line">
    {section.records.map(record=><li key={record.id} className="relative pl-7"><span aria-hidden="true" className="absolute top-2.5 left-1.5 size-2.5 rounded-full border-2 border-panel bg-line"/><details className="group rounded-xl bg-white/[0.035] p-3 text-xs transition-colors hover:bg-white/[0.06]">
     <summary className="cursor-pointer list-none"><span className="flex items-start justify-between gap-2 font-medium text-white"><span className="min-w-0 break-all">{record.title}</span><span aria-hidden="true" className="shrink-0 text-muted group-open:rotate-90">›</span></span><span className="mt-1 block break-words text-muted">{record.status}</span>{record.at!==undefined&&<time className="mt-1 block tabular-nums text-[10px] text-muted">{new Date(record.at).toLocaleString()}</time>}{record.elapsedMs!==undefined&&<span className="block text-[10px] tabular-nums text-muted">Observed worker-to-compiler: {(record.elapsedMs/1000).toFixed(1)}s</span>}</summary>
     <dl className="mt-3 space-y-1.5 break-all text-[10px] text-muted">{record.details.map(d=><div key={d.label}><dt className="font-medium text-white/75">{d.label}</dt><dd>{d.value}</dd></div>)}</dl>
     {record.link&&<a href={record.link.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs text-white underline">{record.link.label}</a>}
    </details></li>)}
   </ol>
  </section>)}
 </div>
}
