import {paletteFromAccent} from '../brandPalette'
import {useMemo,useState} from 'react'
import type {Site} from '../builderData'
import {BRAND_FONTS,BRAND_WEIGHTS} from '../branding'
import {checkBrandParameters,initialBrandParameters,validBrandHex,type BrandParameterDraft} from '../brandKitParameters'
type ColorKey=keyof BrandParameterDraft['colors']
const field='min-h-9 w-full min-w-0 rounded-md border border-line bg-shell px-2 text-[11px] text-white'
const summary='cursor-pointer list-none rounded-md px-2 py-2 text-[11px] font-semibold text-white/90 [&::-webkit-details-marker]:hidden'
const labels:Record<ColorKey,string>={accent:'Accent',bodyBg:'Canvas',bodyText:'Canvas text',headerBg:'Header',headerText:'Header text',heroBg:'Hero',heroText:'Hero text'}
function swatch(value:string){return validBrandHex(value)?value.length===4?'#'+value.slice(1).split('').map(c=>c+c).join(''):value:'#000000'}
export function BrandKitParameterEditor({site,onApply,onOpen}:{site:Site;onApply:(base:Site,draft:BrandParameterDraft)=>Promise<boolean>;onOpen?:()=>void}){
 const [base,setBase]=useState(site),[draft,setDraft]=useState(()=>initialBrandParameters(site)),[busy,setBusy]=useState(false),[notice,setNotice]=useState('')
 const checked=useMemo(()=>checkBrandParameters(base,draft),[base,draft]),t=checked.kit.tokens
 const change=(patch:Partial<BrandParameterDraft>)=>{setDraft(d=>({...d,...patch}));setNotice('')}
 const reset=()=>{setBase(site);setDraft(initialBrandParameters(site));setNotice('')}
 const color=(key:ColorKey)=> <label key={key} className="flex min-w-0 items-center gap-1.5"><span className="min-w-0 flex-1 text-[11px] text-muted">{labels[key]}</span><input type="color" aria-label={labels[key]+' color picker'} value={swatch(draft.colors[key])} onChange={e=>change({colors:{...draft.colors,[key]:e.target.value}})} className="size-7 shrink-0 cursor-pointer rounded border border-white/15 bg-transparent"/><input aria-label={labels[key]+' hex'} value={draft.colors[key]} maxLength={7} onChange={e=>change({colors:{...draft.colors,[key]:e.target.value}})} className={field+' max-w-[94px] font-mono'} aria-invalid={!validBrandHex(draft.colors[key])}/></label>
 const ratio=(name:string)=>{if(Object.values(draft.colors).some(value=>!validBrandHex(value)))return <p className="text-[10px] text-muted">{name}: unmeasured until hex values are valid</p>;const p=checked.kit.contrast.find(r=>r.field===name);return <p className={'text-[10px] '+(p?.status==='low'?'text-amber-200':p?.status==='declared-pass'?'text-emerald-300':'text-muted')}>{name}: {p?.ratio==null?'unmeasured':p.ratio.toFixed(1)+':1'}</p>}
 async function apply(){
  if(!checked.ready||busy)return
  setBusy(true);setNotice('')
  try{if(await onApply(base,draft))setNotice('Brand parameters saved.');else setNotice('The exact parameters could not be saved. Reset to the current revision or review the unresolved input.')}
  catch{setNotice('No confirmed save. Review the current revision.')}
  finally{setBusy(false)}
 }
 return <div aria-label="Editable brand parameters" className="os-dna-parameters mt-2 min-w-0 space-y-2">
  <div className="flex min-w-0 items-center justify-between gap-1"><span className="min-w-0 truncate text-[11px] text-white/75">{checked.kit.logo.label}</span>{onOpen&&<button type="button" onClick={onOpen} className="min-h-8 shrink-0 rounded-md border border-line px-2 text-[10px] text-white">Open editor</button>}</div>
  {checked.kit.issues.filter(issue=>issue.field==='logo').map((issue,i)=><p key={i} className="break-words text-[10px] text-amber-200">{issue.message} Review the mark separately.</p>)}
  <details name="brand-parameter-section" open className="rounded-md border border-line"><summary className={summary}>Colors <span className="float-right text-muted">7</span></summary><div className="space-y-2 px-2 pb-2">
   {color('accent')}{ratio('header button')}
   <button type="button" disabled={busy||!validBrandHex(draft.colors.accent)}
    className="min-h-9 w-full rounded-md border border-line text-[11px] text-white hover:bg-white/10 disabled:opacity-50"
    onClick={()=>change({colors:paletteFromAccent(swatch(draft.colors.accent))})}>Build palette from accent</button>
   <p className="text-[10px] text-muted">Adjusts all seven colors for contrast. Review before applying.</p>
   {color('bodyBg')}{color('bodyText')}{ratio('body')}
   {color('headerBg')}{color('headerText')}{ratio('header')}
   {color('heroBg')}{color('heroText')}{ratio('hero')}{ratio('hero button')}
  </div></details>
  <details name="brand-parameter-section" className="rounded-md border border-line"><summary className={summary}>Typography</summary><div className="space-y-2 px-2 pb-2">
   <label className="block text-[11px] text-muted">Font pairing<select aria-label="Parameter font pairing" value={draft.font} onChange={e=>change({font:e.target.value as BrandParameterDraft['font']})} className={field}><option value="keep">Keep current pairing</option>{BRAND_FONTS.map(f=><option key={f.id} value={f.id}>{f.pairing}</option>)}</select></label>
   <p className="break-words text-[10px] text-muted">Display: {t.displayFamily} · Body: {t.bodyFamily}</p>
   <label className="flex items-center gap-2 text-[11px] text-muted">Heading scale <input aria-label="Parameter heading scale" type="number" min="0.65" max="1.75" step="0.05" value={draft.scale} onChange={e=>change({scale:e.target.value})} className={field+' ml-auto max-w-[90px]'}/></label>
   {([{key:'displayWeight',label:'Heading weight'},{key:'bodyWeight',label:'Body weight'}] as const).map(x=><label key={x.key} className="block text-[11px] text-muted">{x.label}<select aria-label={x.label} value={draft[x.key]} onChange={e=>change({[x.key]:e.target.value})} className={field}>{BRAND_WEIGHTS.map(w=><option key={w}>{w}</option>)}</select></label>)}
   <p className="text-[10px] text-muted">CSS weight; available faces depend on the selected font.</p>
   <label className="flex items-center gap-2 text-[11px] text-muted"><input type="checkbox" checked={draft.italic} onChange={e=>change({italic:e.target.checked})}/> Italic display type</label>
  </div></details>
  <details name="brand-parameter-section" className="rounded-md border border-line"><summary className={summary}>Buttons & corners</summary><div className="space-y-2 px-2 pb-2">
   {([{key:'shape',label:'Button shape',values:['rounded','pill','sharp']},{key:'style',label:'Button treatment',values:['solid','outline','contrast']},{key:'radius',label:'Card corners',values:['soft','plush','sharp']}] as const).map(x=><label key={x.key} className="block text-[11px] text-muted">{x.label}<select aria-label={x.label} value={draft[x.key]} onChange={e=>change({[x.key]:e.target.value})} className={field}>{x.values.map(v=><option key={v}>{v}</option>)}</select></label>)}
   <span className="inline-flex min-h-8 items-center px-3 text-[11px] font-bold" style={{background:t.cta.background,color:t.cta.color,border:t.cta.border,borderRadius:t.btnRadius}}>Example button</span>
  </div></details>
  <details name="brand-parameter-section" className="rounded-md border border-line"><summary className={summary}>Renderer layout · read only</summary><p className="px-2 pb-2 break-words text-[10px] text-muted">{t.layout.contentMax} max · gutter {t.layout.pageGutter} · gap {t.layout.cardGap}. These are fixed recipe defaults.</p></details>
  <p className="text-[10px] text-muted">Declared token contrast only. Live fonts, images and interaction states need browser checks.</p>
  {checked.errors.length>0&&<p role="status" className="break-words text-[11px] text-amber-200">{checked.errors[0]}</p>}
  {notice&&<p role="status" className="break-words text-[11px] text-muted">{notice}</p>}
  <div className="os-dna-parameter-actions flex items-center gap-2"><button type="button" disabled={busy||!checked.ready} onClick={()=>void apply()} className="min-h-9 flex-1 rounded-md bg-white px-2 text-[11px] font-semibold text-black disabled:opacity-40">{busy?'Checking…':'Apply parameters'}</button><button type="button" disabled={busy} onClick={reset} className="min-h-9 rounded-md px-2 text-muted hover:text-white">Reset</button></div>
 </div>
}
