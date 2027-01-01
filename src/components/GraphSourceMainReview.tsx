import {useEffect,useRef,useState} from 'react'
import type {CompiledHomePreviewScope} from './CompiledHomeCandidatePreview'
import type {GraphSourceHandoffReview} from '../graphBoundSourceHandoff'
import type {GraphSourceMainReview as MainReview} from '../graphBoundSourceMainReview'
import type {OwnerCiRun} from '../server/githubOwnerCi'
import {OwnerSourcePublishReview} from './OwnerSourcePublishReview'
import {secondary} from './ComponentModelReviewFields'

export function GraphSourceMainReview({scope,handoff,run}:{scope:CompiledHomePreviewScope;handoff:GraphSourceHandoffReview;run:OwnerCiRun}){
 const [prepared,setPrepared]=useState<MainReview|null>(null),[busy,setBusy]=useState(false),[issue,setIssue]=useState('')
 const alive=useRef(false),latest=useRef({scope,handoff,run}),controller=useRef<AbortController|null>(null);latest.current={scope,handoff,run}
 useEffect(()=>{alive.current=true;setPrepared(null);setIssue('');setBusy(false);return()=>{alive.current=false;controller.current?.abort()}},[scope.user,scope.site,scope.graph,scope.matrixRevision,handoff.reviewDigest,run.requestId,run.commit])
 const current=()=>alive.current&&latest.current.scope.user===scope.user&&latest.current.scope.site===scope.site&&latest.current.scope.graph===scope.graph&&latest.current.scope.matrixRevision===scope.matrixRevision&&latest.current.handoff.reviewDigest===handoff.reviewDigest&&latest.current.run.commit===run.commit&&latest.current.run.requestId===run.requestId
 async function prepare(){
  if(busy||!current())return;controller.current?.abort();const c=new AbortController();controller.current=c;setBusy(true);setIssue('')
  try{const port=await import('../ownerGraphSourceHandoffChat'),value=await port.prepareOwnerGraphMainReview(scope,handoff,run,()=>current()&&!c.signal.aborted,c.signal);if(current()&&!c.signal.aborted)setPrepared(value)}
  catch(e){if(current()&&!c.signal.aborted)setIssue(e instanceof Error?e.message:'Exact graph main review unavailable.')}
  finally{if(current()&&!c.signal.aborted)setBusy(false)}
 }
 return <section aria-label="Graph-bound main publication" className="space-y-2">
  {!prepared?<button className={secondary} type="button" disabled={busy} onClick={()=>void prepare()}>Review main publication</button>:<>
   <details className="text-muted"><summary>Exact graph publication review</summary><p className="break-all">Review: {prepared.reviewDigest}<br/>Candidate: {prepared.candidateDigest}<br/>Graph receipt: {prepared.graphReceiptDigest}<br/>Compiler: {prepared.compilerOutputDigest}<br/>Exact after-file: {prepared.afterFileDigest}</p></details>
   <OwnerSourcePublishReview key={prepared.reviewDigest} user={scope.user} recovered={prepared.request} currentBase={prepared.request.base} authorize={async(request,signal)=>{if(!current())throw Error('Protected graph publication scope changed. No publication requested.');const port=await import('../ownerGraphSourceHandoffChat');await port.authorizeOwnerGraphMainReview(scope,prepared,request,handoff,run,current,signal)}}/>
   <button className={secondary} type="button" onClick={()=>setPrepared(null)}>Close main review</button>
  </>}{issue&&<p role="alert" className="text-amber-300">{issue}</p>}
 </section>
}
