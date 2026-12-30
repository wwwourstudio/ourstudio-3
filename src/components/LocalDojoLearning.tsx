import {useEffect,useState} from 'react'
import {discoverOwnerLocalTutorial,executeOwnerLocalTutorial} from '../localTutorialClient'
import type {LocalMotionRevision} from '../localMotionReceipt'
import type {TutorialLearningSummary} from '../localTutorialReceipt'
/** Explicit fixed fixture, never a general training UI nor a queued chat action. */
export function LocalDojoLearning(revision:LocalMotionRevision){
 const [available,setAvailable]=useState(false),[open,setOpen]=useState(false),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState<TutorialLearningSummary|null>(null)
 useEffect(()=>{let cancelled=false;void discoverOwnerLocalTutorial().then(value=>{if(!cancelled)setAvailable(value)});return()=>{cancelled=true}},[])
 if(!available)return null
 async function run(){
  if(busy)return
  setBusy(true);setError('');setResult(null)
  try{setResult(await executeOwnerLocalTutorial(revision,code||undefined));setCode('');setOpen(false)}catch(e){setError(e instanceof Error?e.message:'Local tutorial unavailable.')}finally{setBusy(false)}
 }
 return <div className="mt-2 min-w-0 space-y-2 text-xs">
  <button type="button" disabled={busy} className="rounded-lg bg-white/10 px-3 py-2 text-white disabled:opacity-50" onClick={()=>{setOpen(v=>!v);setError('')}}>Verify local learning procedure</button>
  {open&&<div className="min-w-0 space-y-2"><p className="text-muted">Original fixed fixture only. Saves verified procedure receipts to the configured private folder; no model training.</p>
   <label className="block">Pairing code (if not already paired)<input aria-label="Learning pairing code" type="password" autoComplete="off" disabled={busy} className="mt-1 w-full min-w-0 rounded-lg bg-white/10 p-2" value={code} onChange={e=>setCode(e.target.value)}/></label>
   <button type="button" className="rounded-lg bg-white px-3 py-2 text-black disabled:opacity-50" disabled={busy||Boolean(code&&! /^[a-f0-9]{64}$/.test(code))} onClick={()=>void run()}>{busy?'Verifying…':'Pair and verify learning'}</button>
  </div>}
  {error&&<p role="status" className="text-muted">{error}</p>}
  {result&&<div className="space-y-2"><p role="status" className="text-muted">{result.replayed?'Reverified saved learning receipt.':'Verified and saved local learning receipt.'} 26 stage checks, 2 fixed jobs.</p><details className="min-w-0 rounded-lg border border-white/10 p-2"><summary className="cursor-pointer">26 stage receipts</summary><p className="break-all pt-2 text-muted">Procedure: {result.receiptHash}</p><ol className="max-h-48 space-y-1 overflow-y-auto pt-2">{result.stages.map((n,i)=><li className="min-w-0 break-all" key={n.receiptHash}>{i+1}. {n.stage} · {n.receiptHash}</li>)}</ol></details></div>}
 </div>
}
