import { useState } from 'react'
import type { InstallAnswers, InstallKind } from '../capabilityInstallFlow'

export function CapabilityInstallCard({initialKind,onInstall,onCancel,disabled}:{initialKind:InstallKind;onInstall:(answers:InstallAnswers)=>string|null;onCancel:()=>void;disabled?:boolean}) {
  const [kind,setKind]=useState<InstallKind>(initialKind)
  const [method,setMethod]=useState('')
  const [error,setError]=useState('')
  const formClass='w-full min-w-0 rounded-lg border border-line bg-shell px-2.5 py-2 text-xs text-white placeholder:text-muted'
  const field=(name:string,label:string,opts:{type?:string;required?:boolean;placeholder?:string}={})=><label key={name} className="flex min-w-0 flex-col gap-1 text-[11px] font-medium text-muted">{label}<input name={name} type={opts.type??'text'} step={opts.type==='number'?'any':undefined} required={opts.required!==false} placeholder={opts.placeholder} className={formClass}/></label>
  const select=(name:string,label:string,items:Array<[string,string]>,onChange?:(value:string)=>void)=><label key={name} className="flex min-w-0 flex-col gap-1 text-[11px] font-medium text-muted">{label}<select name={name} required defaultValue="" className={formClass} onChange={e=>onChange?.(e.target.value)}><option value="" disabled>Select an option</option>{items.map(([value,text])=><option value={value} key={value}>{text}</option>)}</select></label>
  return <section aria-label="Capability questions" className="mt-2 min-w-0 rounded-xl border border-line bg-shell/60 p-3">
    <p className="text-xs font-semibold text-white">Capability questionnaire</p>
    <p className="mt-1 text-[11px] leading-relaxed text-muted">No facts will be assumed. This creates a local preview; payments, reservations and form delivery remain disconnected.</p>
    {kind==='choose'?<div className="mt-2 flex flex-wrap gap-1">{(['store','booking','contact'] as const).map(k=><button key={k} type="button" disabled={disabled} className="rounded-full border border-white/20 px-3 py-1.5 text-xs capitalize" onClick={()=>setKind(k)}>{k}</button>)}</div>:
    <form className="mt-3 space-y-2" onSubmit={e=>{e.preventDefault();if(disabled)return;const values=Object.fromEntries(new FormData(e.currentTarget));const result=onInstall({kind,...values} as unknown as InstallAnswers);setError(result??'')}}>
      {kind!=='contact'?<>
        {field('name','Navigation name')}{field('slug','Unique route (lowercase letters, numbers and hyphens)')}{field('heading','Page heading')}{field('subtitle','Page description')}
      </>:<>
        {select('method','Contact type',[['footer-anchor','Footer anchor'],['email','Public email link'],['phone','Public phone link'],['form','Contact form (not connected)']],setMethod)}
        {(method==='email'||method==='phone')&&field('destination','Public '+method,{type:method==='email'?'email':'tel'})}
        {method==='form'&&<p className="text-[11px] text-amber-300">Contact form delivery is not connected. Choose a link instead.</p>}
        {field('buttonLabel','Shared header button label')}
        <label className="flex items-start gap-2 text-[11px] text-muted"><input type="checkbox" name="approveReplace" value="yes" required/> Replace only the shared header action with this contact link.</label>
      </>}
      {kind==='store'&&<>
        {field('currency','Currency symbol/code')}{field('shippingNote','Shipping or pickup note (optional)',{required:false})}{select('checkoutMode','Preview checkout type',[['cart','Cart preview'],['inquiry','Inquiry preview']])}
        <p className="pt-1 text-[11px] font-semibold text-white">First product</p>
        {field('productName','Product name')}{field('productCategory','Category')}{field('productPrice','Price',{type:'number'})}{field('description','Product description')}{select('inStock','In stock?',[['yes','Yes'],['no','No']])}
        {select('placeholder','Product photo',[['neutral','Use neutral placeholder until upload']])}
      </>}
      {kind==='booking'&&<>
        {field('timezone','Timezone (IANA)',{placeholder:'America/Chicago'})}
        <p className="pt-1 text-[11px] font-semibold text-white">First service</p>
        {field('serviceName','Service name')}{field('duration','Duration')}{field('price','Price or stated free service')}{field('provider','Service provider')}{field('description','Service description')}
        <label className="flex min-w-0 flex-col gap-1 text-[11px] font-medium text-muted">Offered time slots (one per line)<textarea name="timeSlots" required rows={3} className={formClass}/></label>
      </>}
      {error&&<p role="alert" className="text-[11px] text-red-300">{error}</p>}
      <button type="submit" disabled={disabled||method==='form'} className="w-full rounded-lg bg-white px-3 py-2 text-xs font-semibold text-black disabled:opacity-50">Add {kind} preview</button>
    </form>}
    <button type="button" onClick={onCancel} className="mt-2 text-[11px] text-muted hover:text-white">Cancel</button>
  </section>
}
