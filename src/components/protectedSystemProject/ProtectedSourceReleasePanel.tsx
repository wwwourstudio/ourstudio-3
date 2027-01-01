import {btn} from './protectedSourceStyles'
import type {ProtectedSourceModel} from './useProtectedSourceWorkspace'
export function ProtectedSourceReleasePanel({model}:{model:ProtectedSourceModel}){
 const {message,receipt,busy,qualification,qualify,pushed,push}=model
 return <>
{message&&<p role="status" className="break-words text-xs text-white/75">{message}</p>}{receipt&&<p className="break-all text-[11px] text-muted">Proposal {receipt.id}<br/>Candidate SHA-256 {receipt.candidateSha256}<br/>Next: compile and review</p>}{receipt&&<button type="button" className={btn} disabled={busy||Boolean(qualification)} onClick={()=>void qualify()}>Compile and verify whole project</button>}{qualification&&<div className="space-y-2 text-xs"><p className="break-all">Branch {qualification.branch}<br/>Commit {qualification.commit}</p><button type="button" className={btn} disabled={busy||Boolean(pushed)} onClick={()=>void push()}>Push verified branch and open PR</button>{pushed?.pullRequestUrl&&<a className="block underline" href={pushed.pullRequestUrl} target="_blank" rel="noreferrer">Open pull request</a>}</div>}
 </>
}
