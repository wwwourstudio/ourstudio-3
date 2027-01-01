import {useEffect,useMemo,useRef,useState} from 'react'
import {PublishingDrawerFrame,ReleaseProgressPanel} from './ReleaseProgressPanel'
import type {DepNode} from '../dependencyMap'
import type {OwnerSourceJob} from '../useOwnerSourceJob'
import type {OwnerSourceDiagnostics} from '../ownerSourceDiagnostics'
import type {ReleaseProgress,StepState} from '../releaseProgress'
import type {User} from 'firebase/auth'
import {auth} from '../firebase'
import type {OwnerCiRun} from '../server/githubOwnerCi'
import {validOwnerSourcePublishRequest,type OwnerSourcePublishRequest,type OwnerSourcePublishRun} from '../ownerSourcePublish'
export function sourcePublicationCandidate(run:OwnerCiRun|null|undefined):OwnerSourcePublishRequest|null{
 if(run?.state!=='candidate-branch-verified'||!['account-history-label','static-label','static-class','repair-import'].includes(run.recipe))return null
 const r={base:run.base,requestId:run.requestId,runId:run.runId,branch:run.branch,commit:run.commit,explicit:true};return validOwnerSourcePublishRequest(r)?r:null
}
type PublicationProgress={busy:boolean;publishing:boolean;receipt:OwnerSourcePublishRun|null;message:string}
export function OwnerSourcePublishReview({user,run,recovered,currentBase,onProgress,authorize}:{user:User;run?:OwnerCiRun;recovered?:OwnerSourcePublishRequest;currentBase:string|null;onProgress?:(progress:PublicationProgress)=>void;authorize?:(request:OwnerSourcePublishRequest,signal:AbortSignal)=>Promise<void>}){
 const candidate=recovered&&validOwnerSourcePublishRequest(recovered)?recovered:sourcePublicationCandidate(run),[busy,setBusy]=useState(false),[publishing,setPublishing]=useState(false),[attempted,setAttempted]=useState(false),[receipt,setReceipt]=useState<OwnerSourcePublishRun|null>(null),[message,setMessage]=useState(''),active=useRef<AbortController|null>(null)
 useEffect(()=>()=>active.current?.abort(),[user]);
 useEffect(()=>{onProgress?.({busy,publishing,receipt,message})},[busy,publishing,receipt,message,onProgress]);
 if(!candidate)return <p className="text-xs text-muted">This recipe does not have an independently qualified main publication path.</p>
 const stale=currentBase!==candidate.base,finished=receipt?.state==='main-verified'||receipt?.state==='checks-failed'
 const current=(c:AbortController)=>auth.currentUser===user&&user.emailVerified&&!c.signal.aborted
 const describe=(r:OwnerSourcePublishRun)=>r.state==='main-verified'?'Exact commit verified on GitHub main. Hosting has not been updated.':r.state==='checks-failed'?'Publication checks failed. No verified main update.':r.state==='running'?'Rechecking candidate and GitHub main…':r.state==='queued'?'Queued for independent publication checks.':'Publication not yet confirmed. Check progress.'
 function start(publish:boolean){if(busy||publish&&(attempted||stale))return;const c=new AbortController();active.current?.abort();active.current=c;setBusy(true);setPublishing(publish);if(publish)setAttempted(true);setMessage(publish?'Requesting exact reviewed main publication…':'Checking exact publication…');void (async()=>{try{const client=await import('../ownerSourceCiClient');let denied:string|undefined;const guard=authorize?async()=>{try{await authorize(candidate!,c.signal)}catch(error){denied=error instanceof Error?error.message:'Exact graph publication authorization unavailable. No publication requested.';throw error}}:undefined;let r;try{r=publish?await client.publishOwnerSource(user,candidate!,c.signal,guard):await client.checkOwnerSourcePublish(user,candidate!,c.signal)}catch(error){if(denied){if(current(c))setMessage(denied);return}throw error}if(!current(c))return;if(!r){setMessage('No publication reservation found. No main update confirmed.');return}setReceipt(r);setPublishing(publish&&['queued','running'].includes(r.state));setMessage(describe(r));for(let i=0;i<20&&!['main-verified','checks-failed'].includes(r.state)&&current(c);i++){await new Promise<void>(resolve=>setTimeout(resolve,3000));if(!current(c))return;const next=await client.checkOwnerSourcePublish(user,candidate!,c.signal);if(next){r=next;setReceipt(r);setPublishing(publish&&['queued','running'].includes(r.state));setMessage(describe(r))}}}catch{if(current(c))setMessage('Publication is not confirmed. Check existing progress; do not submit again.')}finally{if(current(c)){setBusy(false);setPublishing(false)}}})()}
 return <section aria-label="Review exact source publication" className="space-y-2 rounded-lg border border-line p-3 text-xs"><h3 className="font-medium">Publish verified source</h3><p>Only this reviewed candidate will advance GitHub main. Your live site is not updated by this action.</p><details className="text-muted"><summary>Exact candidate commit</summary><p className="break-all">{candidate.commit}</p></details>{stale&&!receipt&&<p className="text-muted">Main changed. Prepare a fresh candidate before publishing, or check any prior publication.</p>}{!stale&&!attempted&&!receipt&&<button type="button" disabled={busy} className="rounded-lg bg-white px-3 py-2 text-black disabled:opacity-50" onClick={()=>start(true)}>Publish exact commit to main</button>}{!finished&&<button type="button" disabled={busy} className="rounded-lg border border-line px-3 py-2 disabled:opacity-50" onClick={()=>start(false)}>Check publication</button>}{message&&<p role="status" className="text-muted">{message}</p>}{receipt?.url&&<a className="underline" href={receipt.url} target="_blank" rel="noopener noreferrer">View publication run</a>}</section>
}

const ownerSteps=['Owner and exact source revision','Source dependency audit','Candidate compilation and tests','Verified candidate commit','Comparative benchmark','GitHub main readback','Live Hosting verification'] as const
function ReleaseDependencyBranch({node,diagnosticPaths,onInspect}:{node:DepNode;diagnosticPaths:ReadonlySet<string>;onInspect:(id:string)=>void}){
 const [open,setOpen]=useState(false),[limit,setLimit]=useState(30)
 const compilerError=node.id.startsWith('source-module:')&&diagnosticPaths.has(node.id.slice(14))
 const status=compilerError?'Diagnostic reported':node.ownStatus==='error'?'Graph error':node.ownStatus==='warning'?'Graph warning':'Not individually checked'
 return <li className="min-w-0 border-b border-white/5 py-1.5">
  {node.children.length>0?<details onToggle={event=>setOpen(event.currentTarget.open)}><summary className="cursor-pointer break-words text-white/80">{node.label} <span className="text-white/50">· {node.children.length}</span></summary>
   {open&&<div className="ml-2 border-l border-white/10 pl-2 pt-1">
    <button type="button" onClick={()=>onInspect(node.id)} className="mb-1 text-white/60 underline">Open dependency · {status}</button>
    <ul>{node.children.slice(0,limit).map(child=><ReleaseDependencyBranch key={child.id} node={child} diagnosticPaths={diagnosticPaths} onInspect={onInspect}/>)}</ul>
    {limit<node.children.length&&<button type="button" onClick={()=>setLimit(n=>n+30)} className="w-full py-2 text-center text-white/70">Show more ({node.children.length-limit})</button>}
   </div>}
  </details>:<button type="button" className="w-full text-left break-words" onClick={()=>onInspect(node.id)}><span className="text-white/80">{node.label}</span><span className="block text-[10px] text-white/50">{status}</span></button>}
 </li>
}
function ReleaseDependencyEvidence({graph,diagnostics,onInspect}:{graph:DepNode;diagnostics:OwnerSourceDiagnostics|null;onInspect:(id:string)=>void}){
 const paths=useMemo(()=>new Set(diagnostics?.diagnostics.map(d=>d.path)??[]),[diagnostics])
 return <section aria-label="Dependency compile evidence" className="space-y-2 rounded-lg border border-white/10 p-3 text-xs">
  <h4 className="font-medium">Dependency graph</h4>
  <p className="text-white/60">{diagnostics?diagnostics.status==='clean'?'Whole-project TypeScript check passed for the observed main revision. Candidate checks are separate.':diagnostics.total+' compiler diagnostic'+(diagnostics.total===1?'':'s')+' reported against the observed main revision.':'Source compiler evidence is pending.'} The compiler does not report an independent result for every mapped leaf.</p>
  {diagnostics&&<><p className="break-all text-white/60">Revision {diagnostics.revision.slice(0,12)} · {diagnostics.files} source files checked</p>{diagnostics.diagnostics.map((d,i)=><button key={d.path+':'+d.line+':'+i} type="button" className="w-full break-all rounded border border-white/10 p-2 text-left text-red-300" onClick={()=>onInspect('source-module:'+d.path)}>{d.path}:{d.line}:{d.column} · TS{d.code} <span className="block text-white/60">Inspect component</span></button>)}{diagnostics.total>diagnostics.diagnostics.length&&<p className="text-white/55">Showing the first {diagnostics.diagnostics.length} reported diagnostics.</p>}<details className="text-white/55"><summary>Compiler receipt</summary><p className="break-all">{diagnostics.outputDigest}</p></details></>}
  <ul className="min-w-0"><ReleaseDependencyBranch node={graph} diagnosticPaths={paths} onInspect={onInspect}/></ul>
 </section>
}
export function OwnerSourcePublishDrawer({user,graph,job,priorDiagnostics,onDiagnostics,onClose,onPrepareCandidate,onInspect}:{user:User;graph:DepNode;job:OwnerSourceJob;priorDiagnostics?:OwnerSourceDiagnostics|null;onDiagnostics:(result:OwnerSourceDiagnostics)=>void;onClose:()=>void;onPrepareCandidate:()=>void;onInspect:(id:string)=>void}){
 const previousDiagnostics=useRef(priorDiagnostics),dialog=useRef<HTMLDialogElement>(null),[attempt,setAttempt]=useState(0),[checking,setChecking]=useState(true),[diagnostics,setDiagnostics]=useState<OwnerSourceDiagnostics|null>(null),[base,setBase]=useState<string|null>(null),[failure,setFailure]=useState(''),[publication,setPublication]=useState<PublicationProgress>({busy:false,publishing:false,receipt:null,message:''})
 useEffect(()=>{const el=dialog.current,previous=document.activeElement as HTMLElement|null;if(el&&!el.open)el.showModal();return()=>{if(el?.open)el.close();if(previous?.isConnected)previous.focus({preventScroll:true})}},[])
 useEffect(()=>{const c=new AbortController();setChecking(true);setDiagnostics(null);setBase(null);setFailure('');const current=()=>!c.signal.aborted&&auth.currentUser===user&&user.emailVerified;void(async()=>{
  try{const client=await import('../ownerSourceCiClient');const before=await client.readOwnerSourceMain(user,c.signal);if(!current())return;const prior=attempt===0?previousDiagnostics.current:null;const result=prior?.revision===before?prior:await client.runOwnerSourceDiagnostics(user,c.signal);const after=await client.readOwnerSourceMain(user,c.signal);if(!current())return;if(before!==result.revision||after!==result.revision)throw Error('Main changed while its source was being checked. Recheck the exact revision.');setDiagnostics(result);setBase(after);onDiagnostics(result)}
  catch(error){if(current())setFailure(error instanceof Error?error.message:'Source verification unavailable. No publication requested.')}
  finally{if(current())setChecking(false)}
 })();return()=>c.abort()},[user,attempt,onDiagnostics])
 const run=job.state?.run,candidate=sourcePublicationCandidate(run),qualified=Boolean(candidate&&base===candidate.base&&!checking&&!failure),mainVerified=publication.receipt?.state==='main-verified',publishFailed=publication.receipt?.state==='checks-failed',jobRunning=Boolean(job.state?.busy||run&&['queued','running','accepted-not-confirmed'].includes(run.state))
 const sourceCheck:StepState=checking?'working':failure||diagnostics?.status==='diagnostics'?'blocked':diagnostics?'checked':'pending',candidateCheck:StepState=run?.state==='checks-failed'?'blocked':run?.state==='candidate-branch-verified'||run?.state==='checks-passed'?'checked':jobRunning?'working':'pending'
 const states:StepState[]=[checking?'working':base?'checked':'blocked',sourceCheck,candidateCheck,candidate?(qualified||mainVerified?'checked':'blocked'):'pending','pending',mainVerified?'checked':publishFailed?'blocked':publication.busy?'working':'pending','pending']
 const phase:ReleaseProgress['phase']=publication.publishing?'publishing':checking||jobRunning||publication.busy?'checking':mainVerified||qualified&&!publishFailed?'ready':'blocked'
 const message=failure||publication.message||job.state?.message||(checking?'Checking the exact current source…':qualified?'Review the exact candidate before advancing GitHub main.':'Prepare a source candidate and compile it before publishing.')
 const heading=mainVerified?'GitHub main verified':publication.publishing?'Publishing exact candidate':publication.busy?'Checking publication':checking?'Checking your release':jobRunning?'Checking candidate':qualified?'Ready for main review':'Publication pending'
 const state:ReleaseProgress={phase,steps:states,message}
 const close=()=>{if(!publication.busy)onClose()}
 return <PublishingDrawerFrame dialogRef={dialog} label="Publish OurStudio" heading="Publish OurStudio" busy={publication.busy} onClose={close}>
  <ReleaseProgressPanel state={state} stepLabels={ownerSteps} heading={heading} showActions={false} onBack={close} onPublish={()=>{}} onRetry={()=>setAttempt(n=>n+1)} details={<><ReleaseDependencyEvidence graph={graph} diagnostics={diagnostics} onInspect={id=>{if(!publication.busy)onInspect(id)}}/><p className="text-white/55">Comparative benchmark, Hosting activation, live HTTPS verification and rollback are not qualified by the current source-only adapter. No domain change is requested.</p></>}>
   <section aria-label="Publish target" className="space-y-1 rounded-lg border border-line p-3 text-xs"><h4 className="font-medium">Release target</h4><p>OurStudio · GitHub main</p><p className="text-muted">{base?'Existing source connection verified for this revision.':'Source connection or exact revision not yet verified.'}</p><p className="text-muted">Hosting connection not verified. Existing domain is unchanged.</p></section>
   {candidate&&<OwnerSourcePublishReview key={candidate.requestId} user={user} run={run??undefined} currentBase={checking||failure?null:base} onProgress={setPublication}/>}
   {(!candidate||candidate.base!==base)&&!mainVerified&&!publication.busy&&!jobRunning&&!checking&&<button type="button" className="os-publish-primary min-h-11 w-full rounded-lg bg-white text-sm font-semibold text-black" onClick={onPrepareCandidate}>Prepare source candidate</button>}
   {!checking&&!publication.busy&&<button type="button" className="min-h-9 w-full rounded-lg border border-white/10 text-xs" onClick={()=>setAttempt(n=>n+1)}>Recheck source</button>}
   {job.state?.run&&!job.state.busy&&!candidate&&<button type="button" className="min-h-9 w-full rounded-lg border border-white/10 text-xs" onClick={job.check}>Check candidate progress</button>}
   <p className="text-[11px] text-white/55">This workflow advances only a verified candidate to GitHub main. Live Hosting is a separate verified release.</p>
  </ReleaseProgressPanel>
 </PublishingDrawerFrame>
}
