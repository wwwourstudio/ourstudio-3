import {useEffect,useRef,useState,type ReactNode} from 'react'
import {ThinkingTodo,type TodoRunState} from '../ThinkingTodo'
import type {SourceLeafEvent} from '../runDojoSourceLeafPlan'
import type {openOwnerDojoTranscript} from '../ownerDojoTranscript'
import type {AdminNode} from '../adminHealthContract'
import type {GithubAuditReceipt} from '../neoGithubAudit'
import type {OwnerSourceDiagnostics} from '../ownerSourceDiagnostics'
import type {UnscopedSourceLabelRequest,SourceLocatorResult} from '../dojoSourceLabelRequest'
import type {NaturalGraphReviewCard} from '../naturalGraphPlanner'
export type Row={graphReview?:NaturalGraphReviewCard;question:string;reply:string;speaker?:string;trace?:SourceLeafEvent;nodes:AdminNode[];githubAuditReceipt?:GithubAuditReceipt;sourceDiagnostics?:OwnerSourceDiagnostics;sourceLocator?:{query:UnscopedSourceLabelRequest;receipt:SourceLocatorResult}}
export function ArchivedSourceDiff({digest,revision,archive,getCurrent}:{digest:string;revision:string;archive:NonNullable<Awaited<ReturnType<typeof openOwnerDojoTranscript>>>;getCurrent:()=>boolean}){
 const [record,setRecord]=useState<import('../ownerDojoTranscript').StoredLeafCandidate|null>(null),[status,setStatus]=useState(''),[busy,setBusy]=useState(false)
 const alive=useRef(false)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
 const current=()=>alive.current&&getCurrent()
 async function load(){
  if(busy||!current())return;setBusy(true);setStatus('');setRecord(null)
  try{const saved=await archive.loadCandidateByDigest(digest);if(!current())return
   if(!saved||saved.candidate.revision!==revision){setStatus('Exact archived source diff is unavailable for this run.');return}
   setRecord(saved);setStatus('Verified encrypted archive readback.')
  }catch{if(current())setStatus('Encrypted source archive could not be read.')}finally{if(current())setBusy(false)}
 }
 if(!getCurrent())return null
 return <section aria-label="Archived source diff" className="mt-2 space-y-2 rounded border border-line p-2 text-xs">
  <button type="button" className="rounded border border-line px-2 py-1" disabled={busy} onClick={()=>void load()}>{busy?'Reading archive…':record?'Reload archived source diff':'Read archived source diff'}</button>
  {status&&<p role="status">{status}</p>}
  {record&&<><p>Exact candidate · {record.receipt?.status??'No compiler receipt'}</p>{record.receipt&&<p className="break-all">Compiler receipt: {record.receipt.outputDigest}</p>}{record.candidate.edits.map(edit=><details key={edit.id}><summary className="break-all">{edit.id}</summary><p className="break-all">Before SHA-256: {edit.beforeSha256}</p><pre aria-label="Archived before source" className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded bg-shell p-2 text-red-200">{record.before[edit.id]}</pre><p>Candidate replacement</p><pre aria-label="Archived candidate replacement" className="max-h-72 overflow-auto whitespace-pre-wrap break-all rounded bg-shell p-2">{edit.replacement}</pre></details>)}</>}
 </section>
}
export function CompactAdminTask({label,state,run,stepDetails,archived=false}:{label:string;state:string;run:TodoRunState;stepDetails?:Parameters<typeof ThinkingTodo>[0]['stepDetails'];archived?:boolean}){
 const [expanded,setExpanded]=useState(false)
 const done=run.steps.filter(s=>s.status==='done').length,total=run.steps.length
 const failed=state==='error'||run.failed||run.steps.some(s=>s.status==='failed'),working=state==='working'||run.running||run.steps.some(s=>s.status==='in_progress'),verified=total>0&&done===total&&!failed&&!working
 const status=archived?'Archived':failed?'Failed':working?'Working':verified?'Verified':state==='blocked'?'Blocked':'Planned'
 return <div className="min-w-0 os-fade-up motion-reduce:animate-none"><button type="button" aria-expanded={expanded} title={label} onClick={()=>setExpanded(v=>!v)} className="flex min-h-8 w-full min-w-0 items-center gap-1.5 px-2 py-1 text-left hover:bg-white/5 focus-visible:outline focus-visible:outline-white"><span aria-hidden="true" className="grid size-3.5 shrink-0 place-items-center text-muted">{expanded?'−':'+'}</span><span className="min-w-0 flex-1 truncate text-[11px] font-medium text-white">{label}</span><span className="shrink-0 text-[10px] tabular-nums text-muted">{done}/{total}</span><span className={'shrink-0 rounded-full px-1.5 py-0.5 text-[9px] '+(failed&&!archived?'bg-red-400/10 text-red-300':working&&!archived?'bg-white/10 text-white':verified&&!archived?'bg-emerald-400/10 text-emerald-300':'bg-white/5 text-muted')}>{status}</span></button>{expanded&&<div className="min-w-0 border-t border-white/5 px-2 py-2 os-fade-up motion-reduce:animate-none"><p className="mb-1 break-words text-[11px] font-medium text-white">{label}</p><ThinkingTodo run={run} stepDetails={stepDetails}/></div>}</div>
}
export function DojoMessageOutcome({row}:{row:Row}){
 const trace=row.trace,diagnostics=row.sourceDiagnostics
 let outcome:string,next:string
 if(row.graphReview){outcome='A scoped graph plan is ready for review. No changes were saved.';next='Approve exactly this plan, clarify it, or cancel.'}
 else if(trace){
  const kind=trace.kind==='compile'?'candidate compile':trace.kind==='assembly'?'candidate assembly':'assigned leaf'
  if(trace.state==='running'){outcome='Neo started work on the '+kind+'.';next='Wait for the worker result and independent verification.'}
  else if(trace.state==='verified'){outcome=trace.kind==='compile'?'This exact candidate passed its compiler check.':trace.kind==='assembly'?'The verified leaf results were assembled into a candidate.':'The returned leaf result passed its independent check.';next=trace.kind==='compile'?'Review the candidate and remaining release checks before publishing.':trace.kind==='assembly'?'Compile the assembled candidate.':'Continue with the remaining dependencies and compile the branch.'}
  else if(trace.state==='planned'){outcome='Dojo prepared the '+kind+' for work.';next='Run the assigned work when its prerequisites are ready.'}
  else{outcome='The '+kind+' '+(trace.state==='blocked'?'is blocked.':'did not pass verification.');next='Open the affected dependency, inspect its evidence, repair it and rerun the check.'}
 }else if(diagnostics){outcome=diagnostics.total?`${diagnostics.total} compiler ${diagnostics.total===1?'error was':'errors were'} found in the checked source.`:'The checked source passed TypeScript.';next=diagnostics.total?'Inspect the reported source dependencies and prepare a repair.':'Continue with the remaining project and release checks.'}
 else if(row.sourceLocator){outcome=row.sourceLocator.receipt.status==='ambiguous'?'More than one source match was found.':'Dojo checked the source matches.';next='Select the exact intended component before editing.'}
 else if(row.githubAuditReceipt){outcome='Dojo checked the repository evidence.';next='Review the results before changing or publishing the source.'}
 else if(row.nodes.length){outcome='Dojo returned platform evidence for '+row.nodes.length+' graph records.';next='Open the relevant dependency to inspect the result.'}
 else if(row.reply.includes('The file itself remains on this device.')){outcome='Dojo read the attached file locally; no media interpretation or upload occurred.';next='Remove the attachment for text-only graph work, or add a qualified media capability.'}
 else{const plain=row.reply.trim(),lower=plain.toLowerCase();const count=plain.match(/Created (\d+) planned graph records/i);outcome=count?`Added ${count[1]} planned graph records.`:lower.includes('encrypted owner-local draft')?'The owner-local draft was updated.':lower.includes('exact static source match')?'Dojo located a source component.':lower.includes('ask about ourstudio')?'Dojo is ready for a request.':/\b(?:blocked|failed|unavailable|cannot|could not)\b/i.test(plain)?'Dojo identified a blocker or unavailable capability.':/\b(?:planned|plan|mapping)\b/i.test(plain)?'Dojo described the next work to plan.':row.question?'Dojo responded to your request.':'Dojo returned an update.';next=/\b(?:blocked|failed|unavailable|cannot|could not|no source changed)\b/i.test(plain)?'Review the stated blocker or missing input before continuing.':/\b(?:created|saved|updated|revision|graph)\b/i.test(plain)?'Review the affected graph or result and choose the next change.':'Ask a follow-up or request the next task.'}
 return <div className="mt-2 space-y-0.5 border-t border-white/[0.07] pt-2 text-[11px] leading-snug text-muted"><p><strong className="font-medium text-white/85">What happened: </strong>{outcome}</p><p><strong className="font-medium text-white/85">Next: </strong>{next}</p></div>
}
export function ChatDisclosure({summary,children,question=false,progress}:{summary:string;children:ReactNode;question?:boolean;progress?:{events:readonly SourceLeafEvent[];active:boolean;phase?:string}}) {
 const [open,setOpen]=useState(false)
 return <>{progress&&<DojoReplyProgress {...progress}/>}<details className={question?'rounded-xl rounded-tr-sm border border-line bg-raised p-3.5':'mt-2 text-xs text-muted'} onToggle={event=>setOpen(event.currentTarget.open)}><summary className={question?'cursor-pointer text-white':'cursor-pointer'}>{summary}</summary>{open&&<>{progress&&progress.events.length>0&&<ol aria-label="Observed execution notes" className="mt-2 max-h-48 space-y-1 overflow-auto border-b border-white/5 pb-2">{progress.events.map((e,i)=><li key={e.runId+':'+i} className="break-words"><span className="text-white/75">{e.speaker}</span> · {e.message}</li>)}</ol>}{children}</>}</details></>
}
/** Read-only projection of real original objectives and terminal receipts. */
export function deriveDojoReplyProgress(events:readonly SourceLeafEvent[]){
 const latest=events.at(-1)
 if(!latest)return null
 const exact=events.filter(e=>e.runId===latest.runId&&e.revision===latest.revision),hex=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
 const first=exact.findIndex(e=>e.kind!=='leaf'||e.state!=='planned'),roots=new Map<string,string>()
 if(first<0)return null
 for(const e of exact.slice(0,first)){if(e.kind!=='leaf'||!hex(e.beforeSha256)||roots.has(e.id))return null;roots.set(e.id,e.beforeSha256!)}
 // Without an observed original leaf plan, a partial historical leaf stream
 // cannot supply a reliable denominator. Assembly/compile-only traces can.
 if(exact.some(e=>e.kind==='leaf')&&!roots.size)return null
 type Step={id:string;state:SourceLeafEvent['state']}
 const steps=new Map<string,Step>([...roots].map(([id])=>[id,{id,state:'planned'}]))
 for(const e of exact.slice(first)){
  const original=e.kind==='leaf'
  if(original&&(!roots.has(e.id)||e.message.includes(' · scoped subleaf ')))continue
  const id=original?e.id:e.kind+':'+e.id,prior=steps.get(id)
  let state=e.state
  if(state==='verified'&&!(original?hex(e.receiptDigest)&&e.beforeSha256===roots.get(id)&&hex(e.afterSha256):hex(e.candidateDigest)&&(e.kind!=='compile'||hex(e.compilerOutputDigest))))state='blocked'
  if(state==='running'&&original&&e.workerObserved!==true)state='planned'
  // A decomposed/failed root stays red during child work. A fragment receipt is
  // never root completion; only its exact independent original receipt clears it.
  if(prior?.state==='failed'&&state!=='verified')state='failed'
  steps.set(id,{id,state})
 }
 const values=[...steps.values()]
 return values.length?{steps:values,verified:values.filter(s=>s.state==='verified').length,failed:values.filter(s=>s.state==='failed').length,blocked:values.filter(s=>s.state==='blocked').length}:null
}
export function DojoReplyProgress({events,active,phase}:{events:readonly SourceLeafEvent[];active:boolean;phase?:string}){
 const progress=deriveDojoReplyProgress(events)
 if(!progress)return active?<div role="progressbar" aria-label={phase??'Operation in progress'} className="relative mt-2 h-1 overflow-hidden rounded-full bg-white/10"><span className="absolute inset-y-0 left-0 w-full bg-white/30 motion-safe:animate-pulse motion-reduce:animate-none"/></div>:null
 const {steps,verified,failed,blocked}=progress,total=steps.length,text=verified+'/'+total+' verified'+(failed?' · '+failed+' failed':'')+(blocked?' · '+blocked+' blocked':'')
 return <div className="mt-2 min-w-0"><div role="progressbar" aria-label="Verified observed dependency checks" aria-valuemin={0} aria-valuemax={total} aria-valuenow={verified} aria-valuetext={text+(active?' · work in progress':'')} className="relative flex h-2 items-center justify-between gap-px"><span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px bg-white/15"/>{steps.map(step=><span key={step.id} title={step.id+' · '+step.state} aria-hidden="true" className={'relative aspect-square min-w-0 max-w-[6px] flex-1 rounded-full '+(step.state==='verified'?'bg-emerald-400':step.state==='failed'?'bg-red-400':step.state==='blocked'?'bg-amber-400':step.state==='running'&&active?'bg-white motion-safe:animate-pulse motion-reduce:animate-none':'bg-white/20')}/>)}</div><p className="mt-1 text-[10px] tabular-nums text-muted">{text}{active&&verified===total?' · awaiting next event':''}</p></div>
}
export function TechnicalQuestion({text}:{text:string}) {
 const raw=text.replace(/^\[Dot\]\s+/i,'')
 const command=raw.replace(/^dojo[,!:]\s*/i,'')
 const title=/^create source module\s*[:\n]/i.test(command)?'Prepare one new source module':/^edit source leaves?\s*[:\n]/i.test(command)?'Prepare exact source edits':/^create (?:dependency |matrix )?graphs\s*[:\n]/i.test(command)?'Create dependency graphs':/^create (?:dependency |matrix )?graph\s*[:\n]/i.test(command)?'Create a dependency graph':/^edit (?:dependency |matrix )?graph\s*[:\n]/i.test(command)?'Update a dependency graph':/^(?:build|create) component(?: graph)?\s*[:\n]/i.test(command)?'Build a component graph':/\x60\x60\x60|source-(?:function|region):|\{\s*"(?:edits|graph|leaves|code)"\s*:/i.test(raw)?'Review technical request':null
 return title?<ChatDisclosure summary={title} question><pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-all text-xs text-muted">{raw}</pre></ChatDisclosure>:<p data-chat-copy className="rounded-xl rounded-tr-sm border border-line bg-raised p-3.5 wrap-break-word">{raw}</p>
}
export function plainDojoReply(row:Row) {
 if(row.graphReview)return 'Your graph plan is ready to review.'
 const text=row.reply.trim(),trace=row.trace,diagnostics=row.sourceDiagnostics
 if(trace){const subject=trace.kind==='compile'?'source candidate':trace.kind==='assembly'?'source changes':'assigned dependency';return trace.state==='running'?'I started checking the '+subject+'.':trace.state==='verified'?(trace.kind==='compile'?'The exact candidate compiled successfully. Nothing has been published.':'The '+subject+' passed its independent check.'):trace.state==='planned'?'I prepared the '+subject+' for work.':trace.state==='blocked'?'The '+subject+' is blocked. Open Details to see why.':'The '+subject+' did not pass its check. Open Details to see what needs fixing.'}
 if(diagnostics)return diagnostics.total===0?'The current source passed its TypeScript check. No source was changed.':`I found ${diagnostics.total} compiler ${diagnostics.total===1?'error':'errors'}. Open Details to inspect the affected components.`
 const created=text.match(/Created (\d+) planned graph records(?: across (\d+) branches)?/i)
 if(created)return `I added ${created[1]} planned graph records${created[2]?' across '+created[2]+' branches':''} and saved the draft. No source has been published.`
 if(text.includes('Updated a planned component record')&&text.includes('was saved and read back'))return 'I updated the planned component and verified the saved draft. No source has been published.'
 if(text.startsWith('Graph record compilation passed'))return 'The graph structure passed its checks. Its planned functions still need to be implemented and verified.'
 if(text.startsWith('Observed graph-record worker start'))return 'Neo started checking the assigned graph records.'
 if(/\x60\x60\x60|source-(?:function|region):|\{\s*"(?:edits|graph|leaves|code)"\s*:|\b[a-f0-9]{40,64}\b/i.test(text)){
  const simple=text.match(/^[^\n]{1,220}?[.!?](?=\s|$)/)?.[0]
  if(simple&&!/source-(?:function|region):|\{|\x60|\b[a-f0-9]{40,64}\b/i.test(simple))return simple
  return 'The technical result is in Details below.'
 }
 if(text.length>340){const first=text.match(/^[^\n]{1,300}?[.!?](?=\s|$)/)?.[0];return first??'I have a detailed response for you. Open Details to read it.'}
 return text
}
