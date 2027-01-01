import {useEffect,useState} from 'react'
import type {User} from 'firebase/auth'
import {auth} from '../firebase'
import {checkOwnerAdminGraphAccess} from '../firebaseOwnerAdminGraph'
import {readCandidateDiagnostic,type CandidateDiagnosticSelection,type CandidateDiagnosticExcerpt} from '../sourceCandidateDiagnostic'

/** Read-only archived compiler evidence; never substitute current main or run a worker. */
export function CandidateSourceDiagnosticViewer({user,selection}:{user:User;selection:CandidateDiagnosticSelection}){
 const [state,setState]=useState<{excerpt?:CandidateDiagnosticExcerpt;error?:string}>({})
 const [retry,setRetry]=useState(0)
 useEffect(()=>{
  const controller=new AbortController();setState({})
  const current=()=>!controller.signal.aborted&&auth.currentUser===user&&user.emailVerified
  void (async()=>{
   if(!current()||!await checkOwnerAdminGraphAccess(user)||!current())throw Error('Verified owner access unavailable.')
   const excerpt=await readCandidateDiagnostic(user.uid,selection,controller.signal)
   if(!current())return
   if(!await checkOwnerAdminGraphAccess(user))throw Error('Verified owner access unavailable.')
   if(current())setState({excerpt})
  })().catch(e=>{if(current())setState({error:e instanceof Error?e.message:'Candidate source unavailable.'})})
  return()=>controller.abort()
 },[user,selection,retry])
 const item=state.excerpt
 return <section aria-label="Exact candidate diagnostic" className="min-w-0 space-y-3 rounded-xl border border-line bg-panel p-4">
  <header className="flex items-center justify-between gap-2"><h2 className="text-sm font-semibold">Candidate source · diagnostic</h2><button type="button" className="rounded border border-line px-3 py-1.5 text-xs" onClick={()=>setRetry(x=>x+1)}>Retry source</button></header>
  {state.error?<p role="alert" className="text-xs text-muted">{state.error} Current main was not substituted.</p>:!item?<p role="status" className="text-xs text-muted">Reading exact historical candidate…</p>:<>
   <p className="break-all text-sm text-red-300">{item.path}:{item.line}:{item.column} · TS{item.code}</p>
   <pre aria-label="Verified candidate diagnostic excerpt" className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-all rounded-lg bg-shell p-2 text-xs">{item.lines.map(row=><span key={row.number} className={'block '+(row.number===item.line?'bg-red-950/50 text-red-200':'text-muted')}><span aria-hidden="true">{String(row.number).padStart(5)}  </span>{row.text}</span>)}</pre>
   <details className="text-xs text-muted"><summary>Exact candidate provenance</summary><p className="break-all">Base revision {item.revision}<br/>Git tree {item.tree}<br/>Candidate {item.digest}</p></details>
   <p className="text-xs text-muted">Read-only assembled candidate. Not current main; not published.</p>
  </>}
 </section>
}
