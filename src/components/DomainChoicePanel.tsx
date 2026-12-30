import {useEffect,useId,useRef,useState} from 'react'
import type {User} from 'firebase/auth'
import {Check,Copy,ExternalLink,Search} from 'lucide-react'
import {customerCheckoutUrl,formatRegistrarMoney,quoteRegistrarDomain,searchRegistrarDomain,type RegistrarQuote,type RegistrarSearch} from '../domainRegistrarClient'
import {ExistingDomainSetup} from './ExistingDomainSetup'

export type DomainMode='platform'|'existing'|'buy'
export type DomainFormDraft={mode:DomainMode;hostname:string;consent:boolean;autoRenew:boolean}
export const initialDomainDraft=():DomainFormDraft=>({mode:'platform',hostname:'',consent:false,autoRenew:false})
type DnsRecord={type:'A'|'AAAA'|'CNAME'|'TXT';hostname:string;value:string}
type DomainConnectionState=
 | {status:'idle'}
 | {status:'searching'|'discovering'|'registration-pending'|'ownership-pending'|'dns-pending'|'certificate-pending'|'verifying'|'failed'|'unknown';hostname:string}
 | {status:'registered'|'unavailable';hostname:string}
 | {status:'available';hostname:string;indicativeRegistration:string;indicativeRenewal:string|null}
 | {status:'owner-details';hostname:string;registrar:string|null;dnsProvider:string|null;automaticSupported:boolean}
 | {status:'quote';quoteId:string;hostname:string;registration:string;renewal:string;years:number;expiresAt:number;registrantVerified:boolean}
 | {status:'dns-instructions';hostname:string;records:readonly DnsRecord[]}
 | {status:'ready';hostname:string;url:string}
/** Only mount a qualified server-controlled integration. Search must distinguish an
 * authoritative registered result, an actual registrar quote, and unknown; DNS
 * absence alone is never availability. connect performs read-only discovery.
 * Provider approvals and payment require a separately verified owner/session. */
export type DomainConnectionUI={
 state:DomainConnectionState
 search:(hostname:string)=>void
 connect:(hostname:string)=>void
 requestConnection?:(hostname:string,method:'automatic'|'manual')=>void
 requestQuote?:(hostname:string)=>void
 confirmRegistration:(quoteId:string,autoRenew:boolean)=>void
 chooseMode?:(mode:DomainMode)=>void
 check:()=>void
}
const pending:Partial<Record<DomainConnectionState['status'],string>>={
 searching:'Checking availability…',discovering:'Finding your registrar and DNS provider…',
 'registration-pending':'Waiting for confirmed registration…',
 'ownership-pending':'Waiting for ownership verification…','dns-pending':'Waiting for DNS to update…',
 'certificate-pending':'Securing your domain…',verifying:'Checking the live site…',
 failed:'Domain not connected. Your platform link is unaffected.',
 unknown:'Availability could not be verified. No purchase or DNS change was made.'
}
const validHostname=(value:string)=>/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(value)&&value.length<=253&&!/^\d+(?:\.\d+)+$/.test(value)
export function DomainChoicePanel({integration,draft,onDraftChange,authUser}:{integration?:DomainConnectionUI;draft?:DomainFormDraft;onDraftChange?:(draft:DomainFormDraft)=>void;authUser?:User|null}){
 const [local,setLocal]=useState<DomainFormDraft>(initialDomainDraft),[copied,setCopied]=useState('')
 const [notMine,setNotMine]=useState(''),[transferHelp,setTransferHelp]=useState(''),[consentedQuote,setConsentedQuote]=useState('')
 const submittedQuote=useRef('')
 const registrarGeneration=useRef(0)
 const [registrar,setRegistrar]=useState<{hostname:string;phase:'searching'|'result'|'quoting';result:RegistrarSearch|null;quote:RegistrarQuote|null}|null>(null)
 useEffect(()=>{registrarGeneration.current++;setRegistrar(null);return()=>{registrarGeneration.current++}},[authUser?.uid])
 useEffect(()=>{const quote=registrar?.quote;if(!quote)return;const timer=window.setTimeout(()=>setRegistrar(current=>current?.quote===quote?{...current,quote:null}:current),Math.max(0,quote.expiresAt-Date.now()));return()=>window.clearTimeout(timer)},[registrar?.quote])
 const current=draft??local,{mode,hostname:host,autoRenew,consent}=current,field=useId()
 const hostname=host.trim().toLowerCase(),valid=validHostname(hostname)
 const checkout=customerCheckoutUrl(hostname),buyer=mode==='buy'&&registrar?.hostname===hostname?registrar:null
 const buyerBusy=buyer?.phase==='searching'||buyer?.phase==='quoting'
 const buyerQuote=buyer?.quote&&buyer.quote.expiresAt>Date.now()?buyer.quote:null
 const update=(patch:Partial<DomainFormDraft>)=>{const next={...current,...patch};setLocal(next);onDraftChange?.(next)}
 // Never present a late result, quote or URL for a different input.
 const raw=integration?.state,state=raw&&raw.status!=='idle'&&raw.hostname===hostname&&mode!=='platform'?raw:null
 const quote=mode==='buy'&&state?.status==='quote'?state:null
 const dns=state?.status==='dns-instructions'?state:null
 const quoteKey=quote?JSON.stringify([quote.quoteId,quote.hostname,quote.registration,quote.renewal,quote.years,quote.expiresAt]):''
 const exactConsent=!!quote&&consent&&consentedQuote===quoteKey
 const details=mode==='existing'&&state?.status==='owner-details'?state:null
 const registered=mode==='buy'&&(state?.status==='registered'||state?.status==='unavailable')
 const offer=mode==='buy'&&state?.status==='available'?state:null
 let readyUrl:string|null=null
 if(state?.status==='ready'&&validHostname(state.hostname)){
   try{const url=new URL(state.url);if(url.protocol==='https:'&&url.hostname===state.hostname&&!url.username&&!url.password)readyUrl=url.href}catch{/* no unverified URL */}
 }
 const busy=!!state&&['searching','discovering','registration-pending','ownership-pending','dns-pending','certificate-pending','verifying'].includes(state.status)
 const status=!integration?'Connect an existing domain manually; registration purchasing is not connected.':
   quote?'Available to register. Review registration and renewal before confirming.':offer?'Available at indicative pricing. Request the final price before buying.':
   state?.status==='unavailable'?(notMine===hostname?'This name is unavailable. Search for another name.':'This name is unavailable for registration. Do you already own it?'):
   registered?(notMine===hostname?'This domain is already registered. Search for another name.':'This domain is already registered. Is it yours?'):
   details?'Choose how to connect your existing domain.':dns?'Add only these records at your DNS provider.':
   state?.status==='ready'?(readyUrl?'Domain and SSL verified.':'Domain readback unavailable.'):state?.status&&pending[state.status]||'Search for a domain, or use a platform link.'
 const reset=()=>{registrarGeneration.current++;setRegistrar(null);update(initialDomainDraft());setCopied('');setNotMine('');setTransferHelp('');setConsentedQuote('');integration?.chooseMode?.('platform')}
 const search=()=>{if(!integration||!valid||busy)return;update({mode:'buy',hostname,consent:false,autoRenew:false});setCopied('');setNotMine('');setTransferHelp('');setConsentedQuote('');integration.search(hostname)}
 const own=()=>{if(!integration||!registered)return;update({mode:'existing',consent:false,autoRenew:false});integration.connect(hostname)}
 const directOwn=()=>{if(!valid||busy)return;registrarGeneration.current++;setRegistrar(null);update({mode:'existing',hostname,consent:false,autoRenew:false});integration?.connect(hostname)}
 const findBuyer=async()=>{if(!checkout||buyerBusy)return
   const request=++registrarGeneration.current
   update({mode:'buy',hostname,consent:false,autoRenew:false})
   setRegistrar({hostname,phase:'searching',result:null,quote:null})
   let result:RegistrarSearch|null=null
   if(authUser){try{const token=await authUser.getIdToken();if(request!==registrarGeneration.current)return;result=await searchRegistrarDomain(hostname,token)}catch{/* customer-owned handoff remains available */}}
   if(request===registrarGeneration.current)setRegistrar({hostname,phase:'result',result,quote:null})
 }
 const checkBuyerPrice=async()=>{if(!authUser||!buyer?.result||buyer.result.status!=='available'||!buyer.result.definitive||buyerBusy)return
   const request=++registrarGeneration.current,previous=buyer.result,years=1
   setRegistrar({hostname,phase:'quoting',result:previous,quote:null})
   let quote:RegistrarQuote|null=null
   try{const token=await authUser.getIdToken();if(request!==registrarGeneration.current)return;quote=await quoteRegistrarDomain(hostname,years,token)}catch{/* no fabricated quote */}
   if(request===registrarGeneration.current)setRegistrar({hostname,phase:'result',result:previous,quote})
 }
 const copy=async(record:DnsRecord)=>{try{await navigator.clipboard.writeText(record.value);setCopied(record.hostname+':'+record.type)}catch{setCopied('manual')}}
 return <fieldset aria-label="Domain" className="min-w-0 w-full space-y-2">
   <legend className="sr-only">Domain</legend>
   <div className="flex items-center justify-between gap-2">
     <label htmlFor={field} className="text-xs text-white/65">Enter your domain <span className="text-[10px] text-white/40">(optional)</span></label>
     {mode!=='platform'&&<button type="button" onClick={reset} className="shrink-0 text-[10px] text-white/55 hover:text-white">Use platform link</button>}
   </div>
   <div className="flex gap-1.5">
     <input id={field} autoComplete="off" spellCheck={false} type="text" value={host} disabled={busy} onChange={e=>{registrarGeneration.current++;setRegistrar(null);update({hostname:e.target.value,mode:'platform',consent:false,autoRenew:false});setCopied('');setNotMine('');setTransferHelp('')}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();integration?search():void findBuyer()}}} placeholder="example.com" className="min-w-0 flex-1 rounded-md bg-white/[.07] px-2 py-2 text-xs outline-none ring-1 ring-white/10"/>
     <button type="button" disabled={!valid||busy} onClick={integration?search:directOwn} className="flex min-h-9 shrink-0 items-center gap-1 rounded-md bg-white px-2.5 text-[11px] font-semibold text-black disabled:cursor-not-allowed disabled:opacity-40"><Search size={12}/>{integration?'Search':'Connect'}</button>
   </div>
   {!integration&&<button type="button" disabled={!checkout||buyerBusy} onClick={()=>void findBuyer()} className="flex min-h-8 items-center gap-1.5 rounded-md bg-white/[.08] px-2.5 text-[11px] disabled:opacity-45"><Search size={12}/>Search & buy on GoDaddy</button>}
   {buyer&&checkout&&<section aria-label="GoDaddy domain search" className="space-y-2 rounded-md bg-black/20 p-2.5 text-[11px]">
     <p role="status" className="text-white/65">{buyerBusy?'Checking GoDaddy…':buyer.result?.definitive&&buyer.result.status==='available'?'Available according to GoDaddy.':buyer.result?.definitive&&buyer.result.status==='unavailable'?'Unavailable according to GoDaddy.':'Check availability and price at GoDaddy.'}</p>
     {buyer.result?.definitive&&buyer.result.status==='available'&&authUser&&!buyerQuote&&<button type="button" disabled={buyerBusy} onClick={()=>void checkBuyerPrice()} className="min-h-8 rounded-md bg-white/[.09] px-2.5 disabled:opacity-45">Check provider quote</button>}
     {buyerQuote&&<div className="space-y-1 text-white/80"><dl className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-1"><dt>Registration · {buyerQuote.years} year</dt><dd>{formatRegistrarMoney(buyerQuote.registration)}</dd><dt>Renewal</dt><dd>{buyerQuote.renewal?formatRegistrarMoney(buyerQuote.renewal):'Not quoted'}</dd>{buyerQuote.fees.map((fee,i)=><div key={i} className="contents"><dt>{fee.type.replaceAll('_',' ').toLowerCase()}</dt><dd>{formatRegistrarMoney(fee.fee)}</dd></div>)}</dl><p className="text-white/55">Provider-account quote; your final price is at checkout.</p></div>}
     <a href={checkout} target="_blank" rel="noopener noreferrer" className="flex min-h-9 items-center justify-center gap-1.5 rounded-md bg-white/[.09] px-2 text-white"><ExternalLink size={13}/>Continue on GoDaddy</a><p className="text-white/55">You buy and pay in your own GoDaddy account.</p>
   </section>}
   {integration&&valid&&mode!=='existing'&&<button type="button" disabled={busy} onClick={directOwn} className="min-h-9 w-full rounded-md bg-white/[.09] text-xs">I already own this domain</button>}
   {valid&&mode==='existing'&&(!integration||!details&&state?.status!=='dns-instructions'&&state?.status!=='ready')&&<ExistingDomainSetup key={hostname} hostname={hostname}/>}
   {!!host&&!valid&&<p className="text-[10px] text-white/55">Enter a domain name, without a URL or path.</p>}
   {offer&&<div className="space-y-2 rounded-lg bg-black/20 p-2.5"><p className="break-all text-sm font-medium">{offer.hostname}</p><dl className="grid grid-cols-[1fr_auto] gap-y-1 text-[11px]"><dt>First year · estimate</dt><dd>{offer.indicativeRegistration}</dd><dt>Renewal · estimate</dt><dd>{offer.indicativeRenewal??'Not available'}</dd></dl><button type="button" disabled={!integration?.requestQuote} onClick={()=>integration?.requestQuote?.(hostname)} className="min-h-9 w-full rounded-md bg-white text-[11px] text-black disabled:opacity-40">Review final price</button></div>}
   {registered&&notMine!==hostname&&<div className="flex gap-2">
     <button type="button" onClick={own} className="min-h-9 flex-1 rounded-md bg-white text-[11px] font-semibold text-black">Yes, I own it</button>
     <button type="button" onClick={()=>setNotMine(hostname)} className="min-h-9 flex-1 rounded-md bg-white/[.09] text-[11px]">No, find another</button>
   </div>}
   {details&&<div className="space-y-2 rounded-lg bg-black/20 p-2.5">
     <dl className="space-y-1 text-[11px]"><div className="flex justify-between gap-2"><dt className="text-white/55">Registrar</dt><dd className="break-all text-right">{details.registrar||'Not verified'}</dd></div><div className="flex justify-between gap-2"><dt className="text-white/55">DNS provider</dt><dd className="break-all text-right">{details.dnsProvider||'Not verified'}</dd></div></dl>
     {details.automaticSupported&&integration?.requestConnection&&<button type="button" onClick={()=>integration.requestConnection?.(hostname,'automatic')} className="min-h-9 w-full rounded-md bg-white text-[11px] font-semibold text-black">Sign in and approve connection</button>}
     <button type="button" disabled={!integration?.requestConnection} onClick={()=>integration?.requestConnection?.(hostname,'manual')} className="min-h-9 w-full rounded-md bg-white/[.09] text-[11px] disabled:opacity-40">Show DNS instructions</button>
     <button type="button" onClick={()=>setTransferHelp(transferHelp===hostname?'':hostname)} className="min-h-8 w-full text-[11px] text-white/65">Transfer registration (optional)</button>
     {transferHelp===hostname&&<p className="text-[10px] leading-relaxed text-white/60">Keep your current domain connected while you check transfer eligibility with your registrar. Unlock the domain and obtain its transfer authorization code only when ready. Do not change nameservers or email records. Transfer checkout is not connected.</p>}
   </div>}
   {quote&&<div className="space-y-2 rounded-lg bg-black/20 p-2.5">
     <p className="break-all text-sm font-medium text-white">{quote.hostname}</p>
     <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-[11px]"><dt className="text-white/55">Registration · {quote.years} year{quote.years===1?'':'s'}</dt><dd>{quote.registration}</dd><dt className="text-white/55">Renewal · per year</dt><dd>{quote.renewal}</dd></dl>
     <label className="flex items-start gap-2 text-[11px] text-white/75"><input type="checkbox" checked={exactConsent} onChange={e=>{setConsentedQuote(e.target.checked?quoteKey:'');update({consent:e.target.checked})}} className="mt-0.5 accent-white"/>I approve the displayed registration price, term and renewal price.</label>
     <label className="flex items-start gap-2 text-[11px] text-white/75"><input type="checkbox" checked={autoRenew} onChange={e=>update({autoRenew:e.target.checked})} className="mt-0.5 accent-white"/>Enable automatic renewal</label>
     <button type="button" disabled={!exactConsent||!quote.registrantVerified||quote.expiresAt<=Date.now()||submittedQuote.current===quote.quoteId} onClick={()=>{if(!exactConsent||!quote.registrantVerified||quote.expiresAt<=Date.now()||submittedQuote.current===quote.quoteId)return;submittedQuote.current=quote.quoteId;integration?.confirmRegistration(quote.quoteId,autoRenew)}} className="min-h-9 w-full rounded-md bg-white text-[11px] font-semibold text-black disabled:opacity-40">Confirm registration</button>
     {!quote.registrantVerified&&<p className="text-[10px] text-white/55">Registrant details must be verified before registration.</p>}
   </div>}
   {dns&&<div className="space-y-2 rounded-lg bg-black/20 p-2.5">
     {dns.records.map(record=><div key={record.hostname+':'+record.type+':'+record.value} className="rounded-md bg-white/[.05] p-2">
       <div className="flex items-center justify-between gap-2 text-[10px]"><span>{record.type}</span><span className="min-w-0 truncate text-white/55">{record.hostname}</span></div>
       <div className="mt-1 flex gap-1"><input readOnly aria-label={record.type+' record value for '+record.hostname} value={record.value} className="min-w-0 flex-1 rounded bg-black/20 px-1.5 py-1 text-[10px]"/><button type="button" aria-label={'Copy '+record.type+' record'} onClick={()=>void copy(record)} className="flex min-h-8 items-center gap-1 rounded-md bg-white/[.09] px-2 text-[10px]"><Copy size={12}/>{copied===record.hostname+':'+record.type?'Copied':'Copy'}</button></div>
     </div>)}
     {copied==='manual'&&<p className="text-[10px] text-white/55">Select the DNS value and copy it manually.</p>}
     <p className="text-[10px] text-white/55">Keep existing email and unrelated DNS records unchanged.</p>
     <button type="button" onClick={()=>integration?.check()} className="min-h-9 w-full rounded-md bg-white/[.1] text-[11px]">Check connection</button>
   </div>}
   {state?.status==='ready'&&readyUrl&&<a href={readyUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-9 items-center justify-center gap-1 rounded-md bg-white text-[11px] font-semibold text-black"><Check size={14}/>View verified domain</a>}
   {!!state?.status&&['ownership-pending','dns-pending','certificate-pending','verifying','registration-pending'].includes(state.status)&&<button type="button" onClick={()=>integration?.check()} className="min-h-9 w-full rounded-md bg-white/[.1] text-[11px]">Check status</button>}
   {(mode==='existing'||!!state)&&<p role="status" aria-live="polite" className="text-[11px] leading-relaxed text-white/55">{status}</p>}
 </fieldset>
}
