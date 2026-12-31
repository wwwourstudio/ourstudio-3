import {useEffect,useRef,useState} from 'react'
import type {User} from 'firebase/auth'
import {auth} from '../firebase'
import {recoveredSourcePublishRequest} from '../ownerSourceCandidateReceiptStore'
import type {OwnerSourcePublishRequest} from '../ownerSourcePublish'
import {OwnerSourcePublishReview} from './OwnerSourcePublishReview'
import type {OwnerSourceCandidateReceipt} from '../ownerSourceCandidateReceiptStore'
/** Existing verified-history notes; candidate proofs never become live graph completion. */
export function OwnerSourceCandidateHistory({receipts,user}:{receipts:OwnerSourceCandidateReceipt[];user?:User}){
 const [selection,setSelection]=useState<{uid:string;id:string;request?:OwnerSourcePublishRequest;base?:string;error?:string}|null>(null),active=useRef<AbortController|null>(null)
 useEffect(()=>{active.current?.abort();setSelection(null);return()=>active.current?.abort()},[user]);
 const current=(c:AbortController)=>!!user&&auth.currentUser===user&&user.emailVerified&&!c.signal.aborted
 function review(r:OwnerSourceCandidateReceipt){if(!user||auth.currentUser!==user||!user.emailVerified)return;active.current?.abort();const c=new AbortController();active.current=c;const initial={uid:user.uid,id:r.requestId};setSelection(initial);void (async()=>{try{const request=await recoveredSourcePublishRequest(user.uid,r);if(!request||!current(c))throw Error('The receipt is not eligible for publication review.');const base=await import('../ownerSourceCiClient').then(m=>m.readOwnerSourceMain(user,c.signal));if(current(c))setSelection({...initial,request,base})}catch(e){if(current(c))setSelection({...initial,error:e instanceof Error?e.message:'Candidate review unavailable.'})}})()}
 if(!receipts.length)return null
 return <section aria-label="Verified source candidate history" className="space-y-2 rounded-xl border border-line p-3">
  <h2 className="text-sm font-semibold">Verified source candidates ({receipts.length})</h2>
  <p className="text-xs text-muted">Local checked history. Candidate qualification alone did not change main or Hosting.</p>
  {receipts.map(r=><details key={r.requestId} className="rounded-lg border border-line p-3 text-xs"><summary className="flex cursor-pointer flex-wrap justify-between gap-2"><span className="break-all font-medium">{r.path}</span><span className="text-muted">Candidate verified · Run {r.runId}</span></summary>
   <p className="mt-2 text-muted">GitHub checks and the candidate branch were verified. No live completion reported.</p>
   <p className="mt-1 text-muted">Observed {new Date(r.observedAt).toLocaleString()}</p>
   <div className="mt-2 flex flex-wrap gap-3"><a href={r.runUrl} target="_blank" rel="noopener noreferrer" className="underline">View verified run</a><a href={'https://github.com/wwwourstudio/ourstudio-3/tree/'+r.branch} target="_blank" rel="noopener noreferrer" className="underline">View candidate branch</a></div>
   <dl className="mt-2 space-y-1 break-all text-muted"><div><dt>Request</dt><dd>{r.requestId}</dd></div><div><dt>Base</dt><dd>{r.base}</dd></div><div><dt>Candidate commit</dt><dd>{r.commit}</dd></div><div><dt>Local receipt</dt><dd>{r.receiptDigest}</dd></div></dl>
   {user&&auth.currentUser===user&&user.emailVerified&&<><button type="button" onClick={()=>review(r)} className="mt-2 rounded-lg border border-line px-3 py-2">Review publication</button>{selection?.uid===user.uid&&selection.id===r.requestId&&(selection.request&&selection.base?<OwnerSourcePublishReview key={r.requestId} user={user} recovered={selection.request} currentBase={selection.base}/>:<p role="status" className="mt-2 text-muted">{selection.error??'Checking exact current main…'}</p>)}</>}
  </details>)}
 </section>
}
