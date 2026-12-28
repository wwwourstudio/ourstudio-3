import {useId,useState} from 'react'
import {Check,Copy} from 'lucide-react'

export type DomainMode='platform'|'existing'|'buy'
export type DomainFormDraft={mode:DomainMode;hostname:string;consent:boolean;autoRenew:boolean}
export const initialDomainDraft=():DomainFormDraft=>({mode:'platform',hostname:'',consent:false,autoRenew:false})
type DnsRecord={type:'A'|'AAAA'|'CNAME'|'TXT';hostname:string;value:string}
type DomainConnectionState=
 | {status:'idle'|'searching'|'registration-pending'|'ownership-pending'|'dns-pending'|'certificate-pending'|'verifying'|'failed'}
 | {status:'quote';quoteId:string;hostname:string;registration:string;renewal:string;years:number;expiresAt:number;registrantVerified:boolean}
 | {status:'dns-instructions';records:readonly DnsRecord[]}
 | {status:'ready';hostname:string;url:string}
/** Only mount qualified server-controlled integration in future. No provider, DNS,
 * payment, or generated URLs are inferred by the default production component. */
export type DomainConnectionUI={
 state:DomainConnectionState
 search:(hostname:string)=>void
 connect:(hostname:string)=>void
 confirmRegistration:(quoteId:string,autoRenew:boolean)=>void
 chooseMode?:(mode:DomainMode)=>void
 check:()=>void
}
const pending:Partial<Record<DomainConnectionState['status'],string>>={
 searching:'Checking availability…', 'registration-pending':'Waiting for confirmed registration…',
 'ownership-pending':'Waiting for ownership verification…','dns-pending':'Waiting for DNS to update…',
 'certificate-pending':'Securing your domain…',verifying:'Checking the live site…',failed:'Domain not connected. Your platform link is unaffected.'
}
const validHostname=(value:string)=>/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(value)&&value.length<=253
export function DomainChoicePanel({integration,draft,onDraftChange}:{integration?:DomainConnectionUI;draft?:DomainFormDraft;onDraftChange?:(draft:DomainFormDraft)=>void}){
 const [local,setLocal]=useState<DomainFormDraft>(initialDomainDraft),[copied,setCopied]=useState('')
 const current=draft??local,{mode,hostname:host,autoRenew,consent}=current,group=useId(),field=useId()
 const update=(patch:Partial<DomainFormDraft>)=>{const next={...current,...patch};setLocal(next);onDraftChange?.(next)}
 const state=integration?.state,quote=mode==='buy'&&state?.status==='quote'?state:null
 const dns=mode==='existing'&&state?.status==='dns-instructions'?state:null
 let readyUrl:string|null=null
 if(state?.status==='ready'&&validHostname(state.hostname)){
   try{const url=new URL(state.url);if(url.protocol==='https:'&&url.hostname===state.hostname&&!url.username&&!url.password)readyUrl=url.href}catch{/* no unverified URL */}
 }
 const status=mode==='platform'?'No custom domain needed.':!integration?'Domain provider not connected. You can still publish a platform link.':
   quote?'Review registration and renewal before confirming.':dns?'Add only these records at your DNS provider.':
   state?.status==='ready'?(readyUrl?'Domain and SSL verified.':'Domain readback unavailable.'):state?.status&&pending[state.status]||'Enter your domain name.'
 const choose=(next:DomainMode)=>{update({...initialDomainDraft(),mode:next});setCopied('');integration?.chooseMode?.(next)}
 const copy=async(record:DnsRecord)=>{try{await navigator.clipboard.writeText(record.value);setCopied(record.hostname+':'+record.type)}catch{setCopied('manual')}}

 return <fieldset aria-label="Domain" className="min-w-0 w-full space-y-2">
   <legend className="sr-only">Domain</legend>
   <div className="flex items-center justify-between gap-3">
     <label htmlFor={group} className="text-xs text-white/65">Domain <span className="text-[10px] text-white/40">(optional)</span></label>
     <select id={group} value={mode} onChange={e=>choose(e.target.value as DomainMode)} className="min-h-9 min-w-0 max-w-[61%] rounded-lg border border-white/10 bg-[#242424] px-2 text-xs text-white outline-none focus:ring-1 focus:ring-white/40">
       <option value="platform">Platform preview</option><option value="existing">Connect existing</option><option value="buy">Buy new</option>
     </select>
   </div>
   {mode!=='platform'&&integration&&<div className="space-y-2 rounded-lg bg-black/20 p-2.5">
      {(!state||state.status==='idle'||state.status==='failed')&&<>
      <label htmlFor={field} className="block text-[10px] font-medium text-white/65">{mode==='buy'?'Find a domain':'Your domain'}</label>
      <div className="flex gap-1.5">
        <input id={field} autoComplete="off" spellCheck={false} type="text" value={host} onChange={e=>{update({hostname:e.target.value,consent:false})}} placeholder="example.com" className="min-w-0 flex-1 rounded-md bg-white/[.07] px-2 py-2 text-xs outline-none ring-1 ring-white/10 focus:ring-white/35"/>
        <button type="button" disabled={!integration||!validHostname(host.trim())} onClick={()=>mode==='buy'?integration?.search(host.trim().toLowerCase()):integration?.connect(host.trim().toLowerCase())} className="min-h-9 shrink-0 rounded-md bg-white px-2.5 text-[11px] font-semibold text-black disabled:cursor-not-allowed disabled:opacity-40">{mode==='buy'?'Search':'Connect'}</button>
      </div></>}
      {quote&&<div className="space-y-2">
       <p className="break-all text-sm font-medium text-white">{quote.hostname}</p>
       <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-[11px]"><dt className="text-white/55">Registration · {quote.years} year{quote.years===1?'':'s'}</dt><dd>{quote.registration}</dd><dt className="text-white/55">Renewal · per year</dt><dd>{quote.renewal}</dd></dl>
       <label className="flex items-start gap-2 text-[11px] text-white/75"><input type="checkbox" checked={consent} onChange={e=>update({consent:e.target.checked})} className="mt-0.5 accent-white"/>I approve the displayed registration price, term and renewal price.</label>
       <label className="flex items-start gap-2 text-[11px] text-white/75"><input type="checkbox" checked={autoRenew} onChange={e=>update({autoRenew:e.target.checked})} className="mt-0.5 accent-white"/>Enable automatic renewal</label>
       <button type="button" disabled={!consent||!quote.registrantVerified||quote.expiresAt<=Date.now()} onClick={()=>integration?.confirmRegistration(quote.quoteId,autoRenew)} className="min-h-9 w-full rounded-md bg-white text-[11px] font-semibold text-black disabled:opacity-40">Confirm registration</button>
       {!quote.registrantVerified&&<p className="text-[10px] text-white/55">Registrant details must be verified before registration.</p>}
      </div>}
      {dns&&<div className="space-y-2">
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
   </div>}
   {mode!=='platform'&&<p role="status" aria-live="polite" className="text-[11px] leading-relaxed text-white/55">{status}</p>}
 </fieldset>
}
