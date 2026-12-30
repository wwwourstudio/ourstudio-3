import {useState} from 'react'
import {lookupPublicDns} from '../publicDns'
type Kind='NS'|'A'|'AAAA'|'CNAME'|'TXT'
// Public lookup proves only observation of a DNS value, never ownership or Hosting release.
export function ExistingDomainSetup({hostname}:{hostname:string}){
 const [recordType,changeType]=useState<Kind>('TXT'),[recordHost,changeHost]=useState(hostname),[expected,changeExpected]=useState(''),[status,setStatus]=useState(''),[nameservers,setNameservers]=useState<string[]>([]),[busy,setBusy]=useState(false)
 const lookup=lookupPublicDns
 const discover=async()=>{setBusy(true);setStatus('');try{const r=await lookup(hostname,'NS');setNameservers(r);setStatus(r.length?'Public DNS nameservers observed. This does not verify ownership or retail availability.':'No nameserver result. Registration, availability and ownership remain unknown.')}catch{setStatus('DNS lookup unavailable.')}finally{setBusy(false)}}
 const check=async()=>{
  const host=recordHost.trim().toLowerCase().replace(/\.$/,'')
  if(!(host===hostname||host.endsWith('.'+hostname))||!expected.trim()){setStatus('Enter the exact record issued by Firebase for this domain.');return}
  setBusy(true);setStatus('')
  try{const r=await lookup(host,recordType);const norm=(v:string)=>recordType==='CNAME'?v.toLowerCase().replace(/\.$/,''):v
   setStatus(r.some(v=>norm(v)===norm(expected.trim()))?'Exact DNS value observed. Return to Firebase to complete ownership, routing and HTTPS verification. Not published here.':'Expected DNS value not observed yet. Check your DNS provider and allow propagation.')
  }catch{setStatus('DNS lookup unavailable; do not treat this domain as connected.')}finally{setBusy(false)}
 }
 return <section className="space-y-2 rounded-lg bg-black/20 p-2.5" aria-label="Connect your existing domain">
  <p className="text-[10px] text-white/55">Public DNS checks use Google Public DNS. Only hostname and record type are sent.</p>
  <p className="text-[11px] font-medium">Connect {hostname} using your own Firebase project.</p>
  <button type="button" disabled={busy} onClick={()=>void discover()} className="min-h-9 w-full rounded bg-white/[.09] text-xs">Find DNS nameservers</button>
  {nameservers.length>0&&<ul className="text-[10px] break-all">{nameservers.map(s=><li key={s}>{s}</li>)}</ul>}
  <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="block rounded bg-white/[.09] p-2 text-xs">Open your Firebase console</a>
  <p className="text-[11px] text-white/65">Select your project → Hosting → Add custom domain. Enter {hostname}. Copy the exact DNS records Firebase supplies into your registrar's DNS management. Do not change nameservers, email records, or unrelated records.</p>
  <p className="text-[10px] text-white/55">Paste each provider-issued record below to check whether public DNS sees it. OurStudio has no verified Hosting authority for your project yet.</p>
  <label className="block text-xs">Record type <select disabled={busy} value={recordType} onChange={e=>{changeType(e.target.value as Kind);setStatus('')}} className="bg-[#242424]">{['TXT','A','AAAA','CNAME'].map(t=><option key={t}>{t}</option>)}</select></label>
  <label className="block text-xs">DNS hostname<input disabled={busy} value={recordHost} onChange={e=>{changeHost(e.target.value);setStatus('')}} className="block w-full rounded bg-white/[.09] p-1"/></label>
  <label className="block text-xs">Exact Firebase record value<input disabled={busy} value={expected} onChange={e=>{changeExpected(e.target.value);setStatus('')}} className="block w-full rounded bg-white/[.09] p-1"/></label>
  <button type="button" disabled={!expected} onClick={()=>void navigator.clipboard.writeText(expected).then(()=>setStatus('Record value copied.'),()=>setStatus('Select and copy the value manually.'))} className="min-h-8 text-[10px]">Copy record value</button>
  <button type="button" disabled={!expected||busy} onClick={()=>void check()} className="min-h-9 w-full rounded bg-white/[.09] text-xs disabled:opacity-40">Check DNS record</button>
  <p role="status" className="text-[11px] text-white/65">{status}</p>
 </section>
}
