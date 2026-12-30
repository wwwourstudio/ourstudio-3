import {auditStatus,repairPlan,verifyGithubAuditReceipt,type GithubAuditReceipt} from './neoGithubAudit'
export function GithubAuditCard({receipt}:{receipt:GithubAuditReceipt}){
 if(!verifyGithubAuditReceipt(receipt?.intent,receipt))return null
 const base='https://github.com/'+receipt.intent.repo
 return <section className="mt-2 space-y-2 rounded-lg border border-line p-3 text-xs" aria-label="GitHub audit evidence">
 <p>{receipt.stable?'Exact head snapshot rechecked':'Head snapshot not stable'} · {receipt.observedAt.slice(0,19)} UTC</p>
 {receipt.reports.map(r=><details key={r.pin.number??'default'} className="rounded-lg bg-white/[0.04] p-2"><summary>{r.pin.number===null?'Default branch':`PR #${r.pin.number}`} · {auditStatus(r)}</summary><a className="block break-all" href={base+'/commit/'+r.pin.sha} target="_blank" rel="noopener noreferrer">{r.pin.sha}</a>
 {r.runs.map(run=><div key={run.id} className="mt-2"><a href={base+'/actions/runs/'+run.id} target="_blank" rel="noopener noreferrer">{run.name}: {run.conclusion??run.status}</a>{run.jobs.map(job=><p key={job.id}><a href={base+'/actions/runs/'+run.id+'/job/'+job.id} target="_blank" rel="noopener noreferrer">{job.name}</a>{job.firstFailure?' · First failed step: '+job.firstFailure:''}</p>)}</div>)}
 <ul className="mt-2 list-disc pl-4">{repairPlan(receipt,r).map((step,i)=><li key={i}>{step}</li>)}</ul>
 </details>)}
 </section>
}
