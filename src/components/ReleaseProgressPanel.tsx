import {useEffect,useRef,useState} from 'react'
import {Check, Circle, XCircle, ExternalLink, ArrowLeft} from 'lucide-react'
import {BrandLogo} from './BrandLogo'
import {WaveguideBackground} from '../WaveguideBackground'
import {fraction,releaseSteps,type ReleaseProgress} from '../releaseProgress'
function Status({message,blocked,next}:{message:string;blocked:boolean;next?:string}){
 const last=useRef(message);const [previous,setPrevious]=useState('')
 useEffect(()=>{if(last.current!==message){setPrevious(blocked?'':last.current);last.current=message}},[message,blocked])
 return <div className="relative min-h-16 w-full overflow-hidden text-center pt-4">{previous&&!blocked&&<span className="os-release-out absolute inset-x-0 top-4 text-xs text-white/40" aria-hidden="true" onAnimationEnd={()=>setPrevious('')}>{previous}</span>}<p key={message} role="status" aria-live="polite" className={blocked?'text-xs leading-relaxed text-white/75':'os-release-in relative text-xs leading-relaxed text-white/75'}>{message}</p>{next&&!blocked&&<p className="mt-1 text-[10px] text-white/40">Pending: {next}</p>}</div>
}
export function ReleaseProgressPanel({state,onBack,onPublish,onRetry}:{state:ReleaseProgress;onBack:()=>void;onPublish:()=>void;onRetry:()=>void}){
 const success=state.phase==='confirmed'&&!!state.url,busy=state.phase==='checking'||state.phase==='publishing',blocked=state.phase==='blocked'
 return <section aria-label="Release progress" data-release-phase={state.phase} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
 <div className="relative isolate flex min-h-72 flex-col items-center justify-center gap-4 overflow-hidden border-b border-white/10 px-5 py-6 bg-[#191919]">
 {!blocked&&<WaveguideBackground mode={success?'success':busy?'active':'ambient'} pulseKey={success?2:1} interactive={false}/>}
 <div className="relative z-10 flex flex-col items-center">
 {success?<svg aria-hidden="true" viewBox="0 0 40 40" fill="none" className="size-14 rounded-2xl border border-white/25 bg-black/50 p-2"><circle cx="20" cy="20" r="16" stroke="currentColor" strokeOpacity=".3"/><path className="os-release-check" d="m13 20 5 5 10-11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" pathLength="1"/></svg>:<div className={busy?'os-studio-loader os-release-glow':'rounded-xl'}><BrandLogo size="lg" showWordmark={false}/></div>}
 <h3 className="mt-4 text-sm font-medium text-white">{success?'Published successfully':busy?(state.phase==='publishing'?'Publishing your app':'Checking your release'):blocked?'Release not confirmed':'Review release'}</h3>
 </div>
 <div className="relative z-10 w-full max-w-xs"><Status message={state.message} blocked={blocked} next={busy&&state.steps.includes('pending')?releaseSteps[state.steps.indexOf('pending')]:undefined}/></div></div>
 <div className="flex flex-1 flex-col gap-3 p-5"><details className="border-y border-white/10 py-2"><summary className="cursor-pointer py-2 text-xs text-white/75">Release details · {state.steps.filter(s=>s==='checked').length} of 6 checked</summary>
 <p className="pb-2 text-[11px] leading-relaxed text-white/55">Availability alone does not verify provider connections.</p><ol className="divide-y divide-white/10">{releaseSteps.map((label,i)=><li key={label} data-stage-state={state.steps[i]} className="flex min-h-11 items-center justify-between gap-3 py-2 text-xs"><span className="flex min-w-0 items-center gap-2">{state.steps[i]==='checked'?<Check className="size-3.5 shrink-0"/>:state.steps[i]==='blocked'?<XCircle className="size-3.5 shrink-0 text-amber-200"/>:<Circle className="size-3.5 shrink-0 text-white/40"/>}<span className="break-words">{label}</span></span><span className="shrink-0 text-[10px] text-white/55">{{checked:'Checked',working:'Checking',blocked:'Blocked',pending:'Pending'}[state.steps[i]]}</span></li>)}</ol></details>
 {busy&&<div role="progressbar" aria-label="Verified stages" aria-valuemin={0} aria-valuemax={6} aria-valuenow={Math.round(fraction(state)*6)} className="relative isolate overflow-hidden rounded-lg bg-white/[.07] p-3 text-center text-xs"><span aria-hidden="true" className="absolute inset-y-0 left-0 -z-[1] bg-white/[.05] transition-[width] duration-300 motion-reduce:transition-none" style={{width:fraction(state)*100+'%'}}/>{state.phase==='publishing'?'Publishing…':'Checking…'}</div>}
 {success&&<a href={state.url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-white text-sm font-semibold text-black"><ExternalLink size={15}/>View published site</a>}
 {state.phase==='ready'&&<button onClick={onPublish} className="min-h-11 rounded-lg bg-white text-sm font-semibold text-black">Publish exact revision</button>}
 {blocked&&<><p className="rounded-lg border border-amber-300/20 bg-amber-300/5 p-3 text-xs text-amber-200">No new release confirmed. Check existing links before retrying.</p><button onClick={onRetry} className="min-h-11 rounded-lg border border-white/15 text-xs">Check readiness again</button></>}
 {!busy&&<button onClick={onBack} className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/10 text-xs text-white/75"><ArrowLeft size={14}/>Back to connections</button>}
 </div></section>
}
