import {useEffect,useMemo,useRef,useState} from 'react'
import {ImagePlus,Palette,Type,Check} from 'lucide-react'
import type {Site} from '../builderData'
import {BRAND_FONTS,BRAND_PALETTES} from '../branding'
import {deriveBrandKit} from '../brandKit'
import {BRAND_BUTTON_PRESETS,BRAND_MARK_BYTES,checkBrandKitCandidate,emptyBrandKitChoices,hasOwnerBrandMark,validBrandUpload,validBrandWordmark,validExistingBrandKit,type BrandKitChoices} from '../brandKitWorkflow'

const option=(active:boolean)=>'inline-flex min-h-9 min-w-0 items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium '+(active?'border-white/50 bg-white/[0.12] text-white':'border-white/10 bg-white/[0.025] text-white/70 hover:bg-white/[0.07] hover:text-white')
const selectClass='min-h-10 w-full rounded-lg border border-line bg-shell px-2 text-xs text-white'
export function BrandKitWorkflowCard({site,available,canApprove,onApprove,onCancel,onReopen}:{site:Site;available:boolean;canApprove:boolean;onApprove:(choice:BrandKitChoices|'existing')=>Promise<boolean>;onCancel:()=>void;onReopen:()=>void}){
 const [mode,setMode]=useState<'start'|'create'|'existing'>('start')
 const [choice,setChoice]=useState(emptyBrandKitChoices)
 const [step,setStep]=useState(0)
 const [busy,setBusy]=useState(false),[fileError,setFileError]=useState(''),[approvalError,setApprovalError]=useState('')
 const uploadSequence=useRef(0),mounted=useRef(true)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;uploadSequence.current++}},[])
 const update=(patch:Partial<BrandKitChoices>)=>{setChoice(c=>({...c,...patch}));setApprovalError('')}
 const existing=useMemo(()=>validExistingBrandKit(site),[site])
 const checked=useMemo(()=>checkBrandKitCandidate(site,choice),[site,choice])
 const kit=mode==='existing'?deriveBrandKit(site):checked.kit,t=kit.tokens
 const currentMark=hasOwnerBrandMark(site)
 const reviewing=mode==='existing'||step===4
 const stepReady=step===0?choice.palette!==null:step===1?choice.font!==null:step===2?choice.buttons!==null:Boolean(choice.mark&&(choice.mark.kind==='keep'&&currentMark||choice.mark.kind==='wordmark'&&validBrandWordmark(choice.mark.text)||choice.mark.kind==='upload'&&validBrandUpload(choice.mark)))
 async function upload(file:File){
  const sequence=++uploadSequence.current;setFileError('');update({mark:null})
  if(file.size<=0||file.size>BRAND_MARK_BYTES||!['image/png','image/jpeg','image/webp'].includes(file.type)){setFileError('Choose a PNG, JPG or WebP image under 1 MB.');return}
  try{
   const reader=new FileReader();const src=await new Promise<string>((resolve,reject)=>{reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error('Image could not be read.'));reader.readAsDataURL(file)})
   const mark={kind:'upload' as const,src,fileName:file.name.slice(0,120)}
   if(!validBrandUpload(mark))throw Error('Choose a valid PNG, JPG or WebP image.')
   const bitmap=await createImageBitmap(file);const valid=bitmap.width>0&&bitmap.height>0&&bitmap.width<=4096&&bitmap.height<=4096;bitmap.close()
   if(!valid)throw Error('Logo image must be at most 4096 pixels per side.')
   if(mounted.current&&uploadSequence.current===sequence)update({mark})
  }catch(error){if(mounted.current&&uploadSequence.current===sequence)setFileError(error instanceof Error?error.message:'Image could not be read.')}
 }
 async function approve(){
  if(busy||!reviewing||!available||!canApprove||!(mode==='existing'?existing:checked.ready))return
  setBusy(true);setApprovalError('')
  try{if(!await onApprove(mode==='existing'?'existing':choice)&&mounted.current)setApprovalError('The exact kit could not be saved. Reopen the current revision or review the unresolved input.')}
  catch{if(mounted.current)setApprovalError('The exact kit could not be saved. No confirmation was recorded.')}
  finally{if(mounted.current)setBusy(false)}
 }
 return <section aria-label="Brand Kit workflow" className="mt-2 min-w-0 space-y-3 rounded-xl border border-line bg-shell p-3 text-xs">
  <div className="flex items-center gap-2"><Palette aria-hidden="true" className="size-4 text-white/70"/><div className="min-w-0 flex-1"><h3 className="font-semibold text-white">Build your brand kit</h3><p className="text-[11px] text-muted">Shared colors, type, buttons and your brand mark.</p></div></div>
  {!available?<><p role="status" className="text-amber-200">This kit belongs to an earlier project revision. Review the current kit instead.</p><button type="button" onClick={onReopen} className={option(false)}>Review current kit</button></>:<>
  {mode==='start'?<div className="grid gap-1.5">
   <button type="button" disabled={!existing} onClick={()=>setMode('existing')} className={option(false)+' disabled:opacity-45'}>Use existing kit</button>
   {!existing&&<p className="text-[11px] text-muted">Existing kit needs owner input; choose a mark and review the styles.</p>}
   <button type="button" onClick={()=>{setStep(0);setMode('create')}} className="min-h-10 rounded-lg bg-white px-3 font-semibold text-black hover:bg-white/90">Create brand kit</button>
  </div>:<>
   <div className="flex items-center justify-between text-[11px] text-muted"><span>{reviewing?'Review your choices':'Step '+(step+1)+' of 4'}</span><span>{reviewing?'Ready to check':['Palette','Typography','Buttons','Brand mark'][step]}</span></div>
   <div className="overflow-hidden rounded-lg border border-white/10" aria-label="Brand kit visual preview">
    <div className="min-h-10 px-3 py-2 text-xs font-bold" style={{backgroundColor:t.colors.headerBg,color:t.colors.headerText,fontFamily:t.displayFamily}}>
     {choice.mark?.kind==='upload'?<img className="max-h-7 max-w-full object-contain" src={choice.mark.src} alt="Staged local logo"/>:kit.logo.kind==='wordmark'||kit.logo.kind==='custom'?kit.logo.label:kit.logo.kind==='upload'?'Saved owner logo':'Your mark'}
    </div>
    <div className="space-y-2 px-3 py-3" style={{backgroundColor:t.colors.heroBg,color:t.colors.heroText}}>
     <p className="text-lg font-semibold leading-tight" style={{fontFamily:t.displayFamily}}>Your visual direction</p>
     <span className="inline-flex min-h-8 items-center px-3 text-[11px] font-bold" style={{background:t.cta.background,color:t.cta.color,border:t.cta.border,borderRadius:t.btnRadius}}>Example action</span>
    </div>
    <div className="px-3 py-2 text-[11px]" style={{backgroundColor:t.colors.bodyBg,color:t.colors.bodyText,fontFamily:t.bodyFamily}}>Sample typography · declared colors</div>
   </div>
   {mode==='create'&&!reviewing&&<div className="space-y-3">
    {step===0&&<fieldset className="min-w-0 space-y-1.5"><legend className="font-medium text-white">1 · Palette</legend>
      <div className="grid grid-cols-2 gap-1.5"><button type="button" aria-pressed={choice.palette==='keep'} onClick={()=>update({palette:'keep'})} className={option(choice.palette==='keep')}>Keep colors</button>
      {BRAND_PALETTES.map(p=><button type="button" key={p.id} aria-pressed={choice.palette===p.id} onClick={()=>update({palette:p.id})} className={option(choice.palette===p.id)+' flex-col items-start text-left'}><span className="flex gap-1" aria-hidden="true">{[p.bodyBg,p.headerBg,p.accent].map((color,i)=><span key={i} className="size-3 rounded-full border border-white/20" style={{backgroundColor:color}}/>)}</span><span className="w-full truncate">{p.name}</span></button>)}</div>
    </fieldset>}
    {step===1&&<fieldset className="min-w-0 space-y-1.5"><legend className="flex items-center gap-1 font-medium text-white"><Type aria-hidden="true" className="size-3.5"/> 2 · Font pairing</legend>
     <select aria-label="Brand font pairing" value={choice.font??''} onChange={e=>update({font:(e.target.value||null) as BrandKitChoices['font']})} className={selectClass}><option value="">Choose a pairing</option><option value="keep">Keep current type</option>{BRAND_FONTS.map(f=><option key={f.id} value={f.id}>{f.pairing}</option>)}</select>
    </fieldset>}
    {step===2&&<fieldset className="min-w-0 space-y-1.5"><legend className="font-medium text-white">3 · Buttons & corners</legend>
     <div className="grid grid-cols-2 gap-1.5"><button type="button" aria-pressed={choice.buttons==='keep'} onClick={()=>update({buttons:'keep'})} className={option(choice.buttons==='keep')}>Keep style</button>{BRAND_BUTTON_PRESETS.map(b=><button key={b.id} type="button" aria-pressed={choice.buttons===b.id} onClick={()=>update({buttons:b.id})} className={option(choice.buttons===b.id)}>{b.label}</button>)}</div>
    </fieldset>}
    {step===3&&<fieldset className="min-w-0 space-y-1.5"><legend className="font-medium text-white">4 · Brand mark</legend>
     <div className="flex flex-wrap gap-1.5">
      {currentMark&&<button type="button" onClick={()=>{uploadSequence.current++;setFileError('');update({mark:{kind:'keep'}})}} aria-pressed={choice.mark?.kind==='keep'} className={option(choice.mark?.kind==='keep')}>Use saved mark</button>}
      <button type="button" onClick={()=>{uploadSequence.current++;setFileError('');update({mark:{kind:'wordmark',text:site.textOverrides.brand??''}})}} aria-pressed={choice.mark?.kind==='wordmark'} className={option(choice.mark?.kind==='wordmark')}>Text wordmark</button>
      <label className={option(choice.mark?.kind==='upload')+' relative cursor-pointer focus-within:bg-white/[0.12] focus-within:text-white'}><ImagePlus aria-hidden="true" className="size-3.5"/>Upload logo<input type="file" aria-label="Upload brand mark" accept="image/png,image/jpeg,image/webp" className="absolute inset-0 cursor-pointer opacity-0" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void upload(f)}}/></label>
     </div>
     {choice.mark?.kind==='wordmark'&&<label className="block space-y-1"><span className="text-[11px] text-muted">Exact brand name</span><input aria-label="Brand wordmark" className={selectClass} maxLength={80} value={choice.mark.text} onChange={e=>update({mark:{kind:'wordmark',text:e.target.value}})} placeholder="Enter your brand name"/></label>}
     {choice.mark?.kind==='upload'&&<p className="break-all text-[11px] text-muted">{choice.mark.fileName} · staged locally</p>}
     {fileError&&<p role="alert" className="text-amber-200">{fileError}</p>}
    </fieldset>}
   </div>}
   {mode==='create'&&!reviewing&&<button type="button" disabled={!stepReady} onClick={()=>{setStep(s=>Math.min(4,s+1));setApprovalError('')}} className="min-h-10 w-full rounded-lg bg-white px-3 font-semibold text-black disabled:opacity-40">{step===3?'Review kit':'Continue'}</button>}
   {reviewing&&<>
   {mode==='create'&&<div className="space-y-0.5 text-[11px] text-muted"><p>Palette: {choice.palette==='keep'?'Current colors':BRAND_PALETTES.find(p=>p.id===choice.palette)?.name}</p><p>Type: {choice.font==='keep'?'Current pairing':BRAND_FONTS.find(f=>f.id===choice.font)?.pairing}</p><p>Buttons: {choice.buttons==='keep'?'Current style':BRAND_BUTTON_PRESETS.find(b=>b.id===choice.buttons)?.label}</p></div>}
   <div className="rounded-lg border border-line p-2 text-[11px]"><p className="font-medium text-white">Declared contrast</p><div className="mt-1 flex flex-wrap gap-x-2 gap-y-1">{kit.contrast.map(r=><span key={r.field} className={r.status==='low'?'text-amber-200':r.status==='declared-pass'?'text-emerald-300':'text-muted'}>{r.field}: {r.ratio===null?'unmeasured':r.ratio.toFixed(1)+':1'}</span>)}</div><p className="mt-1 text-muted">Live font loading and image/hover contrast are separate browser checks.</p></div>
   {mode==='create'&&!checked.ready&&<p role="status" className="text-[11px] text-amber-200">{checked.errors[0]}</p>}
   {!canApprove&&<p role="status" className="text-[11px] text-amber-200">Exact private account save is not qualified for this workflow. Your draft remains unchanged.</p>}
   {approvalError&&<p role="alert" className="text-[11px] text-amber-200">{approvalError}</p>}
   <button type="button" disabled={busy||!available||!canApprove||!(mode==='existing'?existing:checked.ready)} onClick={()=>void approve()} className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-white px-3 font-semibold text-black disabled:opacity-40"><Check aria-hidden="true" className="size-4"/>{busy?'Checking exact revision…':mode==='existing'?'Confirm existing kit':'Approve & save brand kit'}</button>
   </>}
   <button type="button" disabled={busy} onClick={()=>{uploadSequence.current++;setFileError('');setApprovalError('');if(mode==='create'&&step>0)setStep(s=>s-1);else{setMode('start');setStep(0);setChoice(emptyBrandKitChoices())}}} className="min-h-8 text-muted hover:text-white">Back</button>
  </>}
  </>}
  <button type="button" disabled={busy} onClick={onCancel} className="min-h-8 rounded-md px-2 text-muted hover:bg-white/5 hover:text-white">Close review</button>
 </section>
}
