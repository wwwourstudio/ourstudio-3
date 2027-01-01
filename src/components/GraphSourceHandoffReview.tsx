import {GraphSourceMainReview} from './GraphSourceMainReview'
import {useEffect,useRef,useState} from 'react'
import type {CompiledHomePreviewScope} from './CompiledHomeCandidatePreview'
import type {GraphSourceHandoffReview as Review} from '../graphBoundSourceHandoff'
import type {OwnerCiRun} from '../server/githubOwnerCi'
import {primary,secondary} from './ComponentModelReviewFields'

export function GraphSourceHandoffReview({scope,digest}:{scope:CompiledHomePreviewScope;digest:string}){
 const [review,setReview]=useState<Review|null>(null),[run,setRun]=useState<OwnerCiRun|null>(null),[issue,setIssue]=useState(''),[busy,setBusy]=useState(false),[attempted,setAttempted]=useState(false),[reservation,setReservation]=useState<'unchecked'|'absent'|'existing'|'unavailable'>('unchecked')
 const live=useRef({scope,digest}),controller=useRef<AbortController|null>(null),active=useRef(false),locked=useRef(false);live.current={scope,digest}
 useEffect(()=>{active.current=true;locked.current=false;setReview(null);setRun(null);setIssue('');setBusy(false);setAttempted(false);setReservation('unchecked');return()=>{active.current=false;controller.current?.abort()}},[scope.user,scope.site,scope.graph,scope.matrixRevision,digest])
 async function action(kind:'review'|'confirm'|'check'){
  if(locked.current||kind!=='review'&&!review||kind==='confirm'&&(attempted||reservation!=='absent'))return
  locked.current=true;controller.current?.abort();const c=new AbortController();controller.current=c
  const current=()=>active.current&&!c.signal.aborted&&live.current.digest===digest&&live.current.scope.user===scope.user&&live.current.scope.site===scope.site&&live.current.scope.graph===scope.graph&&live.current.scope.matrixRevision===scope.matrixRevision
  setBusy(true);setIssue('')
  try{const port=await import('../ownerGraphSourceHandoffChat')
   const exact=kind==='review'?await port.reviewOwnerGraphHandoff(scope,digest,current,c.signal):review!
   if(!current())return;if(kind==='review')setReview(exact)
   if(kind==='confirm')setAttempted(true)
   const found=await port.recoverOwnerGraphHandoff(scope,exact,current,c.signal)
   if(!current())return;setReservation(found.kind)
   if(found.kind==='existing'){setAttempted(true);setRun(found.run);return}
   setRun(null)
   if(found.kind==='unavailable'||attempted){setIssue('Existing branch status or reservation absence is not verified. Check again; do not start a duplicate.');return}
   if(kind==='confirm'&&found.kind==='absent'){const r=await port.confirmOwnerGraphHandoff(scope,exact,current,c.signal);if(current()){setRun(r);setReservation('existing')}}
  }catch(e){if(current()){setReservation('unavailable');setRun(null);setIssue(e instanceof Error?e.message:'Branch handoff unavailable.')}}
  finally{if(current()){setBusy(false);locked.current=false}}
 }
 const terminal=run?.state==='candidate-branch-verified'||run?.state==='checks-failed'
 return <section aria-label="Exact candidate branch handoff" className="space-y-2 rounded border border-line p-2">
  {!review?<button className={secondary} disabled={busy} type="button" onClick={()=>void action('review')}>Review GitHub candidate branch</button>:<>
   <p className="text-white font-medium">Exact GitHub candidate branch</p>
   <p className="break-all text-muted">{review.request.path}</p><p className="break-words"><span className="text-red-200">{review.request.before}</span> → <span className="text-green-200">{review.request.after}</span></p>
   <details className="text-muted"><summary>Exact review evidence</summary><p className="break-all">Candidate: {review.candidateDigest}<br/>After file: {review.afterFileDigest}<br/>Review: {review.reviewDigest}<br/>Graph: {review.graphReceiptDigest}<br/>Compiler: {review.compilerOutputDigest}</p></details>
   <p className="text-muted">GitHub must independently pass typecheck, tests and build. This can create only one candidate branch; main and hosting stay unchanged.</p>
   {!attempted&&reservation==='absent'?<div className="flex flex-wrap gap-2"><button type="button" className={primary} disabled={busy} onClick={()=>void action('confirm')}>Confirm and qualify branch</button><button type="button" className={secondary} disabled={busy} onClick={()=>{setReview(null);setReservation('unchecked')}}>Cancel</button></div>:<>
   <p role="status" className="text-muted">{run?.state==='candidate-branch-verified'?'Candidate branch verified. Nothing published.':run?.state==='checks-failed'?'GitHub checks failed. No qualified candidate branch.':run?.state==='checks-passed'?'Checks passed; branch not yet verified.':run?'GitHub '+run.state+'. Check progress.':reservation==='unchecked'?'Checking existing branch reservation…':'Branch status not confirmed. Check existing progress.'}</p>
   {run?.url&&<a href={run.url} target="_blank" rel="noreferrer" className="text-white underline">GitHub CI run</a>}{run?.branch&&<p className="break-all">{run.branch} · {run.commit}</p>}
   {run?.state==='candidate-branch-verified'&&<GraphSourceMainReview scope={scope} handoff={review} run={run}/>}
   {!terminal&&<button type="button" className={secondary} disabled={busy} onClick={()=>void action('check')}>Check branch progress</button>}</>}
  </>}
  {issue&&<p role="alert" className="text-amber-300">{issue}</p>}
 </section>
}
