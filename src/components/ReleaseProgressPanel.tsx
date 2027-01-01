import {useEffect,useRef,useState,type RefObject,type ReactNode,type KeyboardEvent} from 'react'
import {Check, Circle, XCircle, ExternalLink, ArrowLeft, Wrench, X} from 'lucide-react'
import {BrandLogo} from './BrandLogo'
import {releaseSteps,type ReleaseProgress} from '../releaseProgress'
function Status({message,blocked,animated}:{message:string;blocked:boolean;animated:boolean}){
 const last=useRef(message);const [previous,setPrevious]=useState('')
 useEffect(()=>{if(last.current!==message){setPrevious(blocked||!animated?'':last.current);last.current=message}},[message,blocked,animated])
 return <div className="relative min-h-7 w-full overflow-hidden text-center pt-1">{previous&&!blocked&&animated&&<span className="os-release-out absolute inset-x-0 top-1 text-xs text-white/40" aria-hidden="true" onAnimationEnd={()=>setPrevious('')}>{previous}</span>}<p key={message} role={blocked?'alert':'status'} aria-live="polite" className={blocked?'text-xs leading-relaxed text-white/80':(animated?'os-release-in ':'')+'relative text-xs leading-relaxed text-white/75'}>{message}</p></div>
}
export function PublishingDrawerFrame({dialogRef,label,heading,onClose,busy=false,onKeyDown,children}:{dialogRef:RefObject<HTMLDialogElement|null>;label:string;heading:string;onClose:()=>void;busy?:boolean;onKeyDown?:(event:KeyboardEvent<HTMLDialogElement>)=>void;children:ReactNode}){
 return <dialog ref={dialogRef} aria-label={label} onKeyDown={onKeyDown} onCancel={event=>{event.preventDefault();onClose()}} onClick={event=>{if(event.target===event.currentTarget)onClose()}} className="os-publish-drawer os-release-slide fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-full max-w-sm rounded-none border-l border-white/10 bg-[#111111] text-white backdrop:bg-black/65 open:flex open:flex-col">
  <div className="flex min-h-0 w-full flex-1 flex-col">
   <header className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
    <div className="flex items-center gap-2"><BrandLogo size="sm" showWordmark={false}/><h2 className="text-sm font-semibold">{heading}</h2></div>
    <button type="button" onClick={onClose} disabled={busy} aria-label="Close publish dialog" className="inline-flex size-8 items-center justify-center rounded-lg text-white/55 hover:bg-white/[.08] hover:text-white"><X className="size-4"/></button>
   </header>
   {children}
  </div>
 </dialog>
}
export function ReleaseProgressPanel({state,onBack,onPublish,onRetry,failed=false,fixDescription,projectName,versionLabel,publishedAt,onRepublish,stepLabels=releaseSteps,heading,children,details,showActions=true}:{state:ReleaseProgress;onBack:()=>void;onPublish:()=>void;onRetry:()=>void;failed?:boolean;fixDescription?:string;projectName?:string;versionLabel?:string;publishedAt?:string;onRepublish?:()=>void;stepLabels?:readonly string[];heading?:string;children?:ReactNode;details?:ReactNode;showActions?:boolean}){
 const total=stepLabels.length,checked=state.steps.filter(s=>s==='checked').length,progress=total?checked/total:0
 const success=state.phase==='confirmed'&&!!state.url,busy=state.phase==='checking'||state.phase==='publishing',blocked=state.phase==='blocked',publishing=state.phase==='publishing'
 const active=state.steps.indexOf('working'),obstruction=state.steps.indexOf('blocked'),pending=state.steps.indexOf('pending'),currentStep=active>=0?active:obstruction>=0?obstruction:pending
 return <section aria-label="Release progress" data-release-phase={state.phase} className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-5">
 <div className="flex flex-col items-center justify-center gap-2 px-2 pt-5 pb-3 text-center">
 {success?<div className="relative os-publish-mark"><BrandLogo size="lg" showWordmark={false}/><svg aria-hidden="true" viewBox="0 0 24 24" className="absolute -right-1 -bottom-1 size-6 rounded-full bg-white p-0.5 text-black" fill="none"><path className="os-release-check" d="m5 12 5 5 9-11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" pathLength="1"/></svg></div>:blocked?<XCircle aria-hidden="true" strokeWidth={1.2} className="size-12 text-white/75"/>:<div className="os-publish-mark"><BrandLogo size="lg" animated={publishing} showWordmark={false}/></div>}
 <h3 className="mt-1 text-base font-medium text-white">{heading??(success?(projectName?projectName+' is published':'Published successfully'):busy?(state.phase==='publishing'?'Publishing your site':'Checking your release'):blocked?(failed?'Publish failed':'Publish blocked'):'Ready to publish')}</h3>
 {!success&&<Status message={state.message} blocked={blocked} animated={publishing}/>}
 {!success&&currentStep>=0&&<p className="text-xs font-medium text-white/65" aria-label="Current step">Step {currentStep+1} of {total} · {stepLabels[currentStep]}</p>}
 {busy&&<div role="progressbar" aria-label="Verified stages" aria-valuemin={0} aria-valuemax={total} aria-valuenow={checked} className="h-1.5 w-full overflow-hidden rounded-full bg-white/10"><div aria-hidden="true" className={'h-full rounded-full bg-white motion-reduce:transition-none'+(publishing?' transition-[width] duration-300':'')} style={{width:progress*100+'%'}}/></div>}
 {busy&&<p className="text-[11px] tabular-nums text-white/55">{checked} of {total} verified</p>}
 </div>
 <div className="space-y-3">
 {success&&<><div className="grid grid-cols-2 gap-2"><a href={state.url} target="_blank" rel="noopener noreferrer" aria-label="View published site" className="os-publish-primary flex min-h-11 items-center justify-center gap-2 rounded-lg bg-white text-sm font-semibold text-black"><ExternalLink size={15}/>Visit</a>{onRepublish?<button onClick={onRepublish} type="button" className="min-h-11 rounded-lg bg-white/10 text-sm font-semibold hover:bg-white/15">Republish</button>:<span className="flex items-center justify-center gap-1 text-xs text-white/65"><Check size={13}/>Verified</span>}</div><dl className="space-y-2 rounded-lg bg-white/[.045] p-3 text-xs"><div className="flex items-center justify-between gap-2"><dt className="text-white/55">Status</dt><dd className="flex items-center gap-1"><Check size={13}/>Verified live</dd></div>{versionLabel&&<div className="flex justify-between gap-2"><dt className="text-white/55">Published revision</dt><dd>{versionLabel}</dd></div>}{publishedAt&&<div className="flex justify-between gap-2"><dt className="text-white/55">Last published</dt><dd>{publishedAt}</dd></div>}<div className="space-y-1"><dt className="text-white/55">URL</dt><dd className="break-all"><a href={state.url} target="_blank" rel="noopener noreferrer">{state.url}</a></dd></div></dl></>}
 {showActions&&state.phase==='ready'&&<button onClick={onPublish} className="os-publish-primary min-h-11 w-full rounded-lg bg-white text-sm font-semibold text-black">Publish exact revision</button>}
 {showActions&&blocked&&<><button type="button" onClick={onRetry} className="os-publish-primary flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-white text-sm font-semibold text-black"><Wrench size={14}/>Fix</button><p className="text-[11px] text-white/60">{failed?'No new release confirmed. Review existing links.':fixDescription}</p></>}
 <section aria-label="Publishing steps" className="border-t border-white/10 pt-2">
 <ol className="divide-y divide-white/10">{stepLabels.map((label,i)=><li key={label} data-stage-state={state.steps[i]} className="flex min-h-8 items-center justify-between gap-2 py-1.5 text-xs"><span className="flex min-w-0 items-center gap-2">{state.steps[i]==='checked'?<Check className="size-3.5 shrink-0"/>:state.steps[i]==='blocked'?<XCircle className="size-3.5 shrink-0"/>:<Circle className="size-3.5 shrink-0 text-white/40"/>}<span className="break-words">{label}</span></span><span className="shrink-0 text-[10px] text-white/60">{{checked:'Checked',working:'Checking',blocked:'Blocked',pending:'Pending'}[state.steps[i]]}</span></li>)}</ol></section>
 {children}
 {details&&<details className="rounded-lg border border-white/10 px-3 py-2 text-xs"><summary className="cursor-pointer py-1 text-white/75">Technical details</summary><div className="space-y-3 pt-2">{details}</div></details>}
 {showActions&&!busy&&<button onClick={onBack} className="flex min-h-10 w-full items-center justify-center gap-2 rounded-md text-xs text-white/65 hover:bg-white/5"><ArrowLeft size={14}/>Back to connections</button>}
 </div></section>
}
