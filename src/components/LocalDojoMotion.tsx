import {LocalDojoLearning} from './LocalDojoLearning'
import {useEffect,useMemo,useState} from 'react'
import {discoverOwnerLocalMotion,executeOwnerLocalMotion,executeOwnerLocalPlan,currentOwnerLocalSession} from '../localMotionClient'
import {CAPABILITIES,MOTION} from '../../kits/axiom-site-dojo-scoped-companion-v1/capability-catalog.mjs'
import {planLocalCapabilityBrief} from '../localCapabilityPlan'
import {LocalReviewedMotionPanel} from '../capabilities/verifiedMotion/LocalReviewedMotionPanel'
type Props={projectId:string;version:number;serializedSite:string;brief:string;onVerified:(capabilities:string[])=>void}
export function LocalDojoMotion({projectId,version,serializedSite,brief,onVerified}:Props){
 const [available,setAvailable]=useState<string[]>([]),[selected,setSelected]=useState<string>(MOTION),[open,setOpen]=useState(false),[code,setCode]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[paired,setPaired]=useState(false)
 const revision=useMemo(()=>({projectId,version,serializedSite}),[projectId,version,serializedSite])
 const plan=useMemo(()=>planLocalCapabilityBrief(brief),[brief])
 useEffect(()=>{let cancelled=false;void discoverOwnerLocalMotion().then(value=>{if(!cancelled)setAvailable(value)});void currentOwnerLocalSession(revision).then(v=>{if(!cancelled)setPaired(Boolean(v))});return()=>{cancelled=true}},[revision])
 if(!available.length)return null
 async function verify(){
  setBusy(true);setStatus('')
  try{
   if(selected==='plan'){const ids=await executeOwnerLocalPlan(revision,plan,code);onVerified(ids);setStatus('Verified requested local capability graph. Preview only; not published.')}
   else{const x=await executeOwnerLocalMotion({...revision,capability:selected},code);onVerified([selected]);setStatus(x.replayed?'Verified saved local motion receipt.':selected===MOTION?'Verified local motion recipe. Preview only; not published.':'Verified local peel recipe. Preview only; not published.')}
   setPaired(true);setOpen(false);setCode('')
  }catch(e){setStatus(e instanceof Error?e.message:'Local Dojo unavailable.');setPaired(Boolean(await currentOwnerLocalSession(revision)))}
  finally{setBusy(false)}
 }
 const openPair=(id:string)=>{setSelected(id);setOpen(true);setStatus('');void currentOwnerLocalSession(revision).then(v=>setPaired(Boolean(v)))}
 const ready=plan.requested.length>0&&!plan.blocked.length&&!plan.uncertain.length&&plan.requested.every(x=>available.includes(x))
 return <div className="mt-2 space-y-2 text-xs">
  {plan.requested.length>0&&<p className="text-muted">Requested local graph: {CAPABILITIES.filter(c=>plan.requested.includes(c.id)).map(c=>c.title.replace('Verify local ','')).join(' · ')}</p>}
  {(plan.blocked.length>0||plan.uncertain.length>0)&&<p role="status" className="text-muted">Review unsupported or uncertain effects before building: {[...plan.blocked,...plan.uncertain].join(', ')}. Nothing is activated automatically.</p>}
  {ready&&<button type="button" disabled={busy} className="rounded-lg bg-white px-3 py-2 text-black" onClick={()=>openPair('plan')}>Build requested local graph</button>}
  <div className="flex flex-wrap gap-2">{CAPABILITIES.filter(c=>available.includes(c.id)).map(c=><button key={c.id} type="button" disabled={busy} className="rounded-lg bg-white/10 px-3 py-2 text-white" onClick={()=>openPair(c.id)}>{c.title}</button>)}</div>
  {open&&<div className="space-y-2">{!paired&&<label className="block">Local pairing code<input aria-label="Local pairing code" type="password" autoComplete="off" className="mt-1 w-full rounded-lg bg-white/10 p-2" value={code} onChange={e=>setCode(e.target.value)}/></label>}<button type="button" className="rounded-lg bg-white px-3 py-2 text-black disabled:opacity-50" disabled={busy||!paired&&! /^[a-f0-9]{64}$/.test(code)} onClick={()=>void verify()}>{busy?'Checking…':paired?'Verify with paired session':'Pair and verify'}</button></div>}
  {status&&<p role="status" className="text-muted">{status}</p>}
  {paired&&<LocalReviewedMotionPanel revision={revision}/>}
  <LocalDojoLearning {...revision}/>
 </div>
}
