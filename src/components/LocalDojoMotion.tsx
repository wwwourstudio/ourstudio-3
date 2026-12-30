import {useEffect,useState} from 'react'
import {discoverOwnerLocalMotion,executeOwnerLocalMotion} from '../localMotionClient'
type Props={projectId:string;version:number;serializedSite:string;onVerified:()=>void}
export function LocalDojoMotion({projectId,version,serializedSite,onVerified}:Props){
 const [available,setAvailable]=useState(false),[open,setOpen]=useState(false),[code,setCode]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false)
 useEffect(()=>{let cancelled=false;void discoverOwnerLocalMotion().then(value=>{if(!cancelled)setAvailable(value)});return()=>{cancelled=true}},[])
 if(!available)return null
 async function verify(){
  setBusy(true);setStatus('')
  try{
   const x=await executeOwnerLocalMotion({projectId,version,serializedSite},code)
   onVerified();setStatus(x.replayed?'Verified saved local motion receipt.':'Verified local motion recipe. Preview only; not published.');setOpen(false);setCode('')
  }catch(e){setStatus(e instanceof Error?e.message:'Local Dojo unavailable.')}
  finally{setBusy(false)}
 }
 return <div className="mt-2 space-y-2 text-xs"><button type="button" className="rounded-lg bg-white/10 px-3 py-2 text-white" onClick={()=>setOpen(v=>!v)}>Verify local hero motion</button>{open&&<div className="space-y-2"><label className="block">Local pairing code<input aria-label="Local pairing code" type="password" autoComplete="off" className="mt-1 w-full rounded-lg bg-white/10 p-2" value={code} onChange={e=>setCode(e.target.value)}/></label><button type="button" className="rounded-lg bg-white px-3 py-2 text-black disabled:opacity-50" disabled={busy||! /^[a-f0-9]{64}$/.test(code)} onClick={()=>void verify()}>{busy?'Checking…':'Pair and verify'}</button></div>}{status&&<p role="status" className="text-muted">{status}</p>}</div>
}
