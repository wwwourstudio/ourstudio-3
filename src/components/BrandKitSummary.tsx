import type {Site} from '../builderData'
import {deriveBrandKit} from '../brandKit'
export function BrandKitSummary({site,onOpen,detail=false}:{site:Site;onOpen?:()=>void;detail?:boolean}){
 const kit=deriveBrandKit(site),t=kit.tokens
 return <section aria-label="Brand Kit" className="rounded-xl border border-line bg-shell p-3 text-[11px] text-muted">
  <div className="flex items-center gap-2 justify-between"><div className="min-w-0"><p className="text-white font-semibold">Brand Kit</p><p className="mt-1 truncate">{kit.logo.label} · {kit.state==='needs-input'?'Needs review':'Shared styles'}</p></div>{onOpen&&<button type="button" onClick={onOpen} className="rounded-md border border-line px-2 py-1.5 text-white shrink-0">Edit Brand Kit</button>}</div>
  <div className="flex gap-1.5 mt-2" aria-label="Brand colors">{[t.colors.accent,t.colors.bodyBg,t.colors.headerBg,t.colors.heroBg].map((color,i)=><span key={i} title={color} className="size-5 rounded-full border border-white/20" style={{backgroundColor:/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(color)?color:undefined}}/>)}</div>
  <details className="mt-2" open={detail||undefined}><summary className="cursor-pointer text-white/75">Shared style parameters</summary>
   <dl className="mt-2 grid gap-1 break-words">
    <div>Logo: {kit.logo.kind} ({kit.logo.ref??'owner review'})</div>
    <div>Accent: {t.colors.accent} • Canvas: {t.colors.bodyBg} • Header: {t.colors.headerBg} • Hero: {t.colors.heroBg}</div>
    <div>Display: {t.displayFamily} · {t.displayWeight} · {t.scale}×</div>
    <div>Body: {t.bodyFamily} · {t.layout.bodySize}/{t.layout.bodyLineHeight}</div>
    <div>Buttons: {t.btnStyle} · {t.btnRadius} · {t.cta.background} / {t.cta.color}</div>
    <div>Layout: {t.layout.contentMax} max · {t.cardRadius} cards · {t.layout.cardGap} gap</div>
    <div>Focus: {t.buttonStates.focus}; hover and disabled states require actual rendered checks.</div>
   </dl>
   {kit.issues.length>0&&<ul className="mt-2 text-amber-200">{kit.issues.map((issue,i)=><li key={i}>{issue.message}</li>)}</ul>}
   <p className="mt-2">Declared token contrast: {kit.contrast.map(x=>x.ratio===null?x.field+' unmeasured':x.field+' '+x.ratio.toFixed(1)+':1').join(' · ')}.</p>
   <p className="mt-1">{kit.qualification}</p>
  </details>
 </section>
}
