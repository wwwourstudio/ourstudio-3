import {paletteFromAccent} from '../brandPalette'
import {useEffect,useMemo,useState} from 'react'
import {ChevronDown,Palette} from 'lucide-react'
import type {Site} from '../builderData'
import {BRAND_FONTS,BRAND_WEIGHTS} from '../branding'
import {checkBrandParameters,initialBrandParameters,validBrandHex,type BrandParameterDraft} from '../brandKitParameters'
type ColorKey=keyof BrandParameterDraft['colors']
const field='os-dna-field min-w-0'
const summary='os-dna-accordion-title'
const labels:Record<ColorKey,string>={accent:'Accent',bodyBg:'Canvas',bodyText:'Canvas text',headerBg:'Header',headerText:'Header text',heroBg:'Hero',heroText:'Hero text'}
function swatch(value:string){return validBrandHex(value)?value.length===4?'#'+value.slice(1).split('').map(c=>c+c).join(''):value:'#000000'}
export function BrandKitParameterEditor({site,onApply,onOpen,onDraftPreview}:{site:Site;onApply:(base:Site,draft:BrandParameterDraft)=>Promise<boolean>;onOpen?:()=>void;onDraftPreview?:(candidate:Site|null)=>void}){
 const [base,setBase]=useState(site),[draft,setDraft]=useState(()=>initialBrandParameters(site)),[busy,setBusy]=useState(false),[notice,setNotice]=useState('')
 const checked=useMemo(()=>checkBrandParameters(base,draft),[base,draft]),t=checked.kit.tokens
 // An ephemeral lightbox specimen, never a save or a modification of the editor's site.
 useEffect(()=>{onDraftPreview?.(checked.changed?checked.candidate:null);return()=>onDraftPreview?.(null)},[checked,onDraftPreview])
 const change=(patch:Partial<BrandParameterDraft>)=>{setDraft(d=>({...d,...patch}));setNotice('')}
 const reset=()=>{setBase(site);setDraft(initialBrandParameters(site));setNotice('')}
 const color=(key:ColorKey)=> <label key={key} className="os-dna-color-field"><span>{labels[key]}</span><div className="os-dna-color-input"><input type="color" aria-label={labels[key]+' color picker'} value={swatch(draft.colors[key])} onChange={e=>change({colors:{...draft.colors,[key]:e.target.value}})}/><input aria-label={labels[key]+' hex'} value={draft.colors[key]} maxLength={7} onChange={e=>change({colors:{...draft.colors,[key]:e.target.value}})} className={field+' font-mono'} aria-invalid={!validBrandHex(draft.colors[key])}/></div></label>
 const heading=(title:string)=><summary className={summary}><span>{title}</span><ChevronDown size={15} aria-hidden="true"/></summary>
 const fontLabel=(s:string)=>s.split(',')[0].replace(/^['"]|['"]$/g,'').trim()
 const validColors=Object.values(draft.colors).every(validBrandHex)
 async function apply(){
  if(!checked.ready||busy)return
  setBusy(true);setNotice('')
  try{if(await onApply(base,draft))setNotice('Brand parameters saved.');else setNotice('The exact parameters could not be saved. Reset to the current revision or review the unresolved input.')}
  catch{setNotice('No confirmed save. Review the current revision.')}
  finally{setBusy(false)}
 }
 return <div aria-label="Editable brand parameters" className="os-dna-parameters">
  <div className="os-dna-editor-scroller" data-dna-scroll="parameters">
   {onOpen&&<button type="button" onClick={onOpen} className="os-dna-tiny-button">Open editor</button>}
   <details name="brand-parameter-section" open className="os-dna-accordion">{heading('Colors')}<div className="os-dna-accordion-content">
    <div className="os-dna-color-grid">{(['accent','bodyBg','bodyText','headerBg','headerText','heroBg','heroText'] as ColorKey[]).map(color)}<button type="button" disabled={busy||!validBrandHex(draft.colors.accent)} className="os-dna-palette-action" onClick={()=>change({colors:paletteFromAccent(swatch(draft.colors.accent))})}><Palette size={15}/><span>Build palette from accent</span></button></div>
    <div className="os-dna-contrast" aria-label="Declared token contrast">{validColors?checked.kit.contrast.map(p=><span key={p.field} className={'os-dna-ratio '+(p.status==='low'?'os-dna-ratio-low':p.status==='declared-pass'?'os-dna-ratio-pass':'')}>{p.field}: {p.ratio===null?'—':p.ratio.toFixed(1)+':1'}</span>):<span>Enter valid hex values.</span>}</div>
   </div></details>
   <details name="brand-parameter-section" className="os-dna-accordion">{heading('Typography')}<div className="os-dna-accordion-content os-dna-settings-grid">
    <label className="os-dna-setting os-dna-wide">Font pairing<select aria-label="Parameter font pairing" value={draft.font} onChange={e=>change({font:e.target.value as BrandParameterDraft['font']})} className={field}><option value="keep">Keep current pairing</option>{BRAND_FONTS.map(f=><option key={f.id} value={f.id}>{f.pairing}</option>)}</select></label>
    <div className="os-dna-type-demo os-dna-wide" style={{fontFamily:t.displayFamily,fontWeight:t.displayWeight,fontStyle:t.displayItalic?'italic':'normal'}}>Aa <span style={{fontFamily:t.bodyFamily,fontWeight:t.bodyWeight,fontStyle:'normal'}}>{fontLabel(t.displayFamily)} + {fontLabel(t.bodyFamily)}</span></div>
    <label className="os-dna-setting">Heading scale<input aria-label="Parameter heading scale" type="number" min="0.65" max="1.75" step="0.05" value={draft.scale} onChange={e=>change({scale:e.target.value})} className={field}/></label>
    {([{key:'displayWeight',label:'Heading weight'},{key:'bodyWeight',label:'Body weight'}] as const).map(x=><label key={x.key} className="os-dna-setting">{x.label}<select aria-label={x.label} value={draft[x.key]} onChange={e=>change({[x.key]:e.target.value})} className={field}>{BRAND_WEIGHTS.map(w=><option key={w}>{w}</option>)}</select></label>)}
    <label className="os-dna-setting os-dna-checkbox"><input type="checkbox" checked={draft.italic} onChange={e=>change({italic:e.target.checked})}/> Italic display type</label>
   </div></details>
   <details name="brand-parameter-section" className="os-dna-accordion">{heading('Buttons & corners')}<div className="os-dna-accordion-content os-dna-settings-grid">
    {([{key:'shape',label:'Button shape',values:['rounded','pill','sharp']},{key:'style',label:'Button treatment',values:['solid','outline','contrast']},{key:'radius',label:'Card corners',values:['soft','plush','sharp']}] as const).map(x=><label key={x.key} className="os-dna-setting">{x.label}<select aria-label={x.label} value={draft[x.key]} onChange={e=>change({[x.key]:e.target.value})} className={field}>{x.values.map(v=><option key={v}>{v}</option>)}</select></label>)}
    <span className="os-dna-button-demo" style={{background:t.cta.background,color:t.cta.color,border:t.cta.border,borderRadius:t.btnRadius}}>Example button</span>
   </div></details>
   <details name="brand-parameter-section" className="os-dna-accordion">{heading('Renderer layout · read only')}<div className="os-dna-accordion-content text-xs text-muted">{t.layout.contentMax} max · gutter {t.layout.pageGutter} · gap {t.layout.cardGap}</div></details>
  </div>
  <div className="os-dna-parameter-actions">
   {checked.errors.length>0&&<p role="status" className="os-dna-feedback text-amber-200">{checked.errors[0]}</p>}
   {notice&&<p role="status" className="os-dna-feedback text-muted">{notice}</p>}
   <div className="os-dna-action-row"><button type="button" disabled={busy} onClick={reset} className="os-dna-secondary">Reset</button><button type="button" disabled={busy||!checked.ready} onClick={()=>void apply()} className="os-dna-primary">{busy?'Checking…':'Apply parameters'}</button></div>
  </div>
 </div>
}
