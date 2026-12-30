import {useEffect,useRef,useState} from 'react'
import {discoverOwnerLocalTutorial,executeOwnerLocalTutorial} from '../localTutorialClient'
import type {LocalMotionRevision} from '../localMotionReceipt'
import {runReviewedStudyQueue,type StudyQueueSummary} from '../localStudyQueueClient'
import type {TutorialLearningSummary} from '../localTutorialReceipt'
/** Explicit fixed fixture, never a general training UI nor a queued chat action. */
export function LocalDojoLearning(revision:LocalMotionRevision){
 const [study,setStudy]=useState<StudyQueueSummary|null>(null)
 const sourceFiles:Record<string,string>={'ghost-trails':'ghost-engine.mjs','pixel-transition':'pixel-mechanics.mjs','cursor-trail':'cursor-field.mjs','square-lens':'square-mechanics.mjs'}
 const studyScope=JSON.stringify([revision.projectId,revision.version,revision.serializedSite])
 const latestStudyScope=useRef(studyScope);latestStudyScope.current=studyScope
 useEffect(()=>{setStudy(null)},[studyScope])
 const [available,setAvailable]=useState(false),[open,setOpen]=useState(false),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState<TutorialLearningSummary|null>(null)
 useEffect(()=>{let cancelled=false;void discoverOwnerLocalTutorial().then(value=>{if(!cancelled)setAvailable(value)});return()=>{cancelled=true}},[])
 if(!available)return null
 async function run(){
  if(busy)return
  setBusy(true);setError('');setResult(null)
  try{setResult(await executeOwnerLocalTutorial(revision,code||undefined));setCode('');setOpen(false)}catch(e){setError(e instanceof Error?e.message:'Local tutorial unavailable.')}finally{setBusy(false)}
 }
 async function runReviewed(){
  if(busy)return
  setBusy(true);setError('');setStudy(null)
  try{await runReviewedStudyQueue(revision,code||undefined,summary=>{if(latestStudyScope.current===studyScope)setStudy(summary)},()=>latestStudyScope.current===studyScope);if(latestStudyScope.current===studyScope){setCode('');setOpen(false)}}catch(e){setError(e instanceof Error?e.message:'Reviewed study queue unavailable.')}finally{setBusy(false)}
 }
 return <div className="mt-2 min-w-0 space-y-2 text-xs">
  <button type="button" disabled={busy} className="rounded-lg bg-white/10 px-3 py-2 text-white disabled:opacity-50" onClick={()=>{setOpen(v=>!v);setError('')}}>Verify local learning procedure</button>
  {open&&<div className="min-w-0 space-y-2"><p className="text-muted">Original fixed fixture only. Saves verified procedure receipts to the configured private folder; no model training.</p>
   <label className="block">Pairing code (if not already paired)<input aria-label="Learning pairing code" type="password" autoComplete="off" disabled={busy} className="mt-1 w-full min-w-0 rounded-lg bg-white/10 p-2" value={code} onChange={e=>setCode(e.target.value)}/></label>
   <button type="button" className="rounded-lg bg-white px-3 py-2 text-black disabled:opacity-50" disabled={busy||Boolean(code&&! /^[a-f0-9]{64}$/.test(code))} onClick={()=>void run()}>{busy?'Verifying…':'Pair and verify learning'}</button>
   <button type="button" className="rounded-lg bg-white/10 px-3 py-2 text-white disabled:opacity-50" disabled={busy||Boolean(code&&! /^[a-f0-9]{64}$/.test(code))} onClick={()=>void runReviewed()}>Run reviewed tutorial studies</button>
   <p className="text-muted">17 indexed original studies; 4 scoped kernels qualified for execution. Up to two local Neo instances, resource gated; no new learned model or copied tutorial.</p>
  </div>}
  {error&&<p role="status" className="text-muted">{error}</p>}
  {study&&<div className="space-y-1"><p role="status" className="text-muted">{study.jobs.filter(j=>j.state==='verified').length} of 4 scoped kernels verified; 17 indexed studies. Reference-only entries are not executed.</p><details className="rounded-lg border border-white/10 p-2"><summary className="cursor-pointer">Study queue · {study.slotLimit} local {study.slotLimit===1?'slot':'slots'}</summary><ol className="max-h-56 overflow-y-auto space-y-2 pt-2">{study.jobs.map(j=><li key={j.id} className="break-words"><span>{j.position}. {j.title}</span><span className="block text-muted">{j.state}</span>{j.receipt&&<details className="mt-1 rounded border border-white/10 p-1"><summary className="cursor-pointer">Notes, code &amp; graph receipt</summary><p className="pt-1 text-muted">{j.receipt.note}</p><p className="break-all">Original local source: <code>{sourceFiles[j.id]}</code></p><p className="break-all text-muted">Graph: {j.receipt.graphDigest}</p><div className="space-y-1">{j.receipt.stages.map(stage=><p key={stage.id} className="break-all border-l border-white/20 pl-2">{stage.id} · <code>{stage.digest}</code></p>)}</div></details>}</li>)}</ol></details></div>}
  {result&&<div className="space-y-2"><p role="status" className="text-muted">{result.replayed?'Reverified saved learning receipt.':'Verified and saved local learning receipt.'} 26 stage checks, 2 fixed jobs.</p><details className="min-w-0 rounded-lg border border-white/10 p-2"><summary className="cursor-pointer">26 stage receipts</summary><p className="break-all pt-2 text-muted">Procedure: {result.receiptHash}</p><ol className="max-h-48 space-y-1 overflow-y-auto pt-2">{result.stages.map((n,i)=><li className="min-w-0 break-all" key={n.receiptHash}>{i+1}. {n.stage} · {n.receiptHash}</li>)}</ol></details></div>}
 </div>
}
