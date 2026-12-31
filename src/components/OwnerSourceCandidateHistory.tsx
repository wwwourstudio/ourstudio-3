import type {OwnerSourceCandidateReceipt} from '../ownerSourceCandidateReceiptStore'
/** Existing verified-history notes; candidate proofs never become live graph completion. */
export function OwnerSourceCandidateHistory({receipts}:{receipts:OwnerSourceCandidateReceipt[]}){
 if(!receipts.length)return null
 return <section aria-label="Verified source candidate history" className="space-y-2 rounded-xl border border-line p-3">
  <h2 className="text-sm font-semibold">Verified source candidates ({receipts.length})</h2>
  <p className="text-xs text-muted">Local checked history. Main and the live site were not changed by these runs.</p>
  {receipts.map(r=><details key={r.requestId} className="rounded-lg border border-line p-3 text-xs"><summary className="flex cursor-pointer flex-wrap justify-between gap-2"><span className="break-all font-medium">{r.path}</span><span className="text-muted">Candidate verified · Run {r.runId}</span></summary>
   <p className="mt-2 text-muted">GitHub checks and the candidate branch were verified. No live completion reported.</p>
   <p className="mt-1 text-muted">Observed {new Date(r.observedAt).toLocaleString()}</p>
   <div className="mt-2 flex flex-wrap gap-3"><a href={r.runUrl} target="_blank" rel="noopener noreferrer" className="underline">View verified run</a><a href={'https://github.com/wwwourstudio/ourstudio-3/tree/'+r.branch} target="_blank" rel="noopener noreferrer" className="underline">View candidate branch</a></div>
   <dl className="mt-2 space-y-1 break-all text-muted"><div><dt>Request</dt><dd>{r.requestId}</dd></div><div><dt>Base</dt><dd>{r.base}</dd></div><div><dt>Candidate commit</dt><dd>{r.commit}</dd></div><div><dt>Local receipt</dt><dd>{r.receiptDigest}</dd></div></dl>
  </details>)}
 </section>
}
