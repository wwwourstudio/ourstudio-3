import type {Site} from '../builderData'
import {deriveBrandKit} from '../brandKit'
import {BrandKitParameterEditor} from './BrandKitParameterEditor'
import type {BrandParameterDraft} from '../brandKitParameters'
export function BrandKitSummary({site,onOpen,detail=false,scopeKey,onApplyParameters}:{site:Site;onOpen?:()=>void;detail?:boolean;scopeKey?:string;onApplyParameters?:(base:Site,draft:BrandParameterDraft)=>Promise<boolean>}){
 const kit=deriveBrandKit(site),t=kit.tokens
 return <section aria-label="Site DNA" className="rounded-xl border border-line bg-shell p-3 text-[11px] text-muted">
  <div className="flex items-center gap-2 justify-between"><div className="min-w-0"><p className="text-white font-semibold">Site DNA</p><p className="mt-1 truncate">{kit.logo.label} · {kit.issues.length?'Needs review':'Colors, type, corners & mark'}</p></div>{onOpen&&<button type="button" onClick={onOpen} className="rounded-md border border-line px-2 py-1.5 text-white shrink-0">Logo &amp; studio</button>}</div>
  <div className="flex gap-1.5 mt-2" aria-label="Site DNA colors">{[t.colors.accent,t.colors.bodyBg,t.colors.headerBg,t.colors.heroBg].map((color,i)=><span key={i} title={color} className="size-5 rounded-full border border-white/20" style={{backgroundColor:/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(color)?color:undefined}}/>)}</div>
  <details className="mt-2" open={detail||(!onApplyParameters?undefined:false)}><summary className="cursor-pointer rounded-md min-h-8 py-1 text-white/75">Colors, typography &amp; corners</summary>
   {onApplyParameters&&!detail?<BrandKitParameterEditor key={scopeKey} site={site} onApply={onApplyParameters} onOpen={onOpen}/>:<div className="mt-2 space-y-2">
    <dl className="grid gap-1.5 break-words">
     <div className="flex justify-between gap-2"><dt>Mark</dt><dd className="text-white/80">{kit.logo.kind}</dd></div>
     <div className="grid grid-cols-2 gap-1">{([['Accent',t.colors.accent],['Canvas',t.colors.bodyBg],['Header',t.colors.headerBg],['Hero',t.colors.heroBg]] as const).map(([label,value])=><div key={label} className="min-w-0 rounded border border-line p-1.5"><dt>{label}</dt><dd className="font-mono text-white/80">{value}</dd></div>)}</div>
     <div><dt>Display / Body</dt><dd className="text-white/75">{t.displayFamily} · {t.bodyFamily} · {t.scale}×</dd></div>
     <div><dt>Buttons / corners</dt><dd className="text-white/75">{t.btnStyle} · {t.btnRadius} / {t.cardRadius}</dd></div>
    </dl>
    {kit.issues.length>0&&<ul className="space-y-1 text-amber-200">{kit.issues.map((issue,i)=><li key={i}>{issue.message}</li>)}</ul>}
    <div className="flex flex-wrap gap-x-2 gap-y-1">{kit.contrast.map(r=><span key={r.field} className={r.status==='declared-pass'?'text-emerald-300':r.status==='low'?'text-amber-200':'text-muted'}>{r.field}: {r.ratio===null?'unmeasured':r.ratio.toFixed(1)+':1'}</span>)}</div>
    <p className="text-[10px]">Declared token values only; rendered checks are separate.{detail?' Read-only map projection.':onOpen?' Sync your private workspace or open Logo & studio to save inline edits.':''}</p>
   </div>}
  </details>
 </section>
}
