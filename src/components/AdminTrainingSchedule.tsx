import {useEffect,useRef,useState} from 'react'
import {auth} from '../firebase'
import type {BrowserSkillId} from '../neoSkillRegistry'
import {claimTrainingDue,configureTrainingSchedule,loadTrainingSchedule,recheckTrainingRecipe,saveTrainingSchedule,trainingDue,trainingOwnerScope,TRAINING_INTERVALS,type TrainingCadence,type TrainingSchedule} from '../neoTrainingSchedule'
const label=(v:TrainingCadence)=>v[0].toUpperCase()+v.slice(1)
export function AdminTrainingSchedule({id,qualified,authorize}:{id:BrowserSkillId;qualified:boolean;authorize:(signal:AbortSignal)=>Promise<boolean>}){
 const owner=auth.currentUser?.uid??null
 const [scope,setScope]=useState<string|null>(null),[schedule,setSchedule]=useState<TrainingSchedule|null>(null),[cadence,setCadence]=useState<TrainingCadence>('manual'),[armed,setArmed]=useState(false),[running,setRunning]=useState(false),[now,setNow]=useState(Date.now()),[status,setStatus]=useState('')
 const active=useRef<AbortController|null>(null),busy=useRef(false),armedRef=useRef(false),mounted=useRef(false)
 const visible=()=>document.visibilityState==='visible'&&document.hasFocus()&&auth.currentUser?.uid===owner
 const disarm=()=>{armedRef.current=false;setArmed(false);active.current?.abort()}
 useEffect(()=>{mounted.current=true;setScope(null);setSchedule(null);setCadence('manual');setStatus('');disarm();let valid=true;if(owner)void trainingOwnerScope(owner).then(s=>{if(valid&&auth.currentUser?.uid===owner){const config=loadTrainingSchedule(s,id,localStorage);setScope(s);setSchedule(config);setCadence(config.cadence)}});return()=>{valid=false;mounted.current=false;armedRef.current=false;active.current?.abort()}},[owner,id])
 useEffect(()=>{const hidden=()=>{if(!visible()){active.current?.abort();if(armedRef.current)setStatus('Waiting for visible owner window.')}};document.addEventListener('visibilitychange',hidden);window.addEventListener('blur',hidden);return()=>{document.removeEventListener('visibilitychange',hidden);window.removeEventListener('blur',hidden)}},[owner])
 const enabled=!!owner&&qualified&&!!scope&&!!schedule&&!!navigator.locks
 function update(next:TrainingSchedule){saveTrainingSchedule(next,localStorage);setSchedule(next);setCadence(next.cadence)}
 async function edit(state:TrainingSchedule['state']){
  if(!scope||!owner||!navigator.locks||auth.currentUser?.uid!==owner)return
  disarm();setStatus(state==='paused'?'Pausing…':state==='stopped'?'Stopping…':'Saving schedule…')
  try{await navigator.locks.request('ourstudio.training.schedule:'+scope+':'+id,async()=>{
   if(auth.currentUser?.uid!==owner||!mounted.current)throw Error('Owner session changed.')
   const current=loadTrainingSchedule(scope,id,localStorage)
   const next=configureTrainingSchedule(current,cadence,state,Date.now());update(next);setStatus('Schedule saved.')
  })}catch(e){setStatus(e instanceof Error?e.message:'Schedule could not be saved.')}
 }
 async function run(manual=false){
  if(!enabled||!scope||busy.current||!visible()||(!manual&&!armedRef.current))return
  busy.current=true;setRunning(true);const c=new AbortController();active.current=c
  try{await navigator.locks.request('ourstudio.training.schedule:'+scope+':'+id,{ifAvailable:true},async lock=>{
   if(!lock||c.signal.aborted||!visible())return
   let current=loadTrainingSchedule(scope,id,localStorage)
   if(!manual&&(!armedRef.current||!trainingDue(current,Date.now())))return
   if(!await authorize(c.signal)||c.signal.aborted||!visible()){disarm();setStatus('Owner authorization required.');return}
   if(!manual){current=claimTrainingDue(current,Date.now());update(current)}
   const started=Date.now()
   setStatus('Neo is rechecking the retained original recipe…')
   try{
    const receipt=await recheckTrainingRecipe(id,localStorage,c.signal)
    if(c.signal.aborted||!visible())throw Error('Interrupted.')
    const next:TrainingSchedule={...current,last:{at:started,state:'verified',...receipt}}
    update(next);setStatus('Exact original recipe rechecked.')
   }catch(e){const next:TrainingSchedule={...current,last:{at:started,state:c.signal.aborted?'interrupted':'failed'}};update(next);setStatus(c.signal.aborted?'Interrupted; no success recorded.':e instanceof Error?e.message:'Recipe verification failed.')}
  })}catch(e){if(mounted.current)setStatus(e instanceof Error?e.message:'Schedule interrupted.')}finally{busy.current=false;if(mounted.current)setRunning(false)}
 }
 useEffect(()=>{if(!enabled||!scope)return;const tick=()=>{const time=Date.now();setNow(time);const latest=loadTrainingSchedule(scope,id,localStorage);setSchedule(latest);if(latest.state!=='scheduled'&&armedRef.current)disarm();if(trainingDue(latest,time)&&armedRef.current&&visible())void run()};const timer=window.setInterval(tick,1000);tick();return()=>window.clearInterval(timer)},[scope,id,qualified,owner,armed])
 function activate(){if(!enabled||!schedule||schedule.state!=='scheduled'||!visible())return;armedRef.current=true;setArmed(true);setStatus('Active in this owner window.')}
 if(!owner)return null
 return <section aria-label="Owner training schedule" className="space-y-2 rounded-lg border border-line p-3 text-xs">
  <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Training schedule</h3><span className="text-muted">{running?'Working':schedule?.state==='scheduled'?(trainingDue(schedule,now)?'Due':armed?'Active':'Scheduled · inactive window'):schedule?.state==='paused'?'Paused':'Manual / stopped'}</span></div>
  <p className="text-muted">Only this retained original recipe. Runs in an approved, visible owner window; no background or cloud compute.</p>
  <label className="flex flex-wrap items-center gap-2">Cadence<select aria-label="Training cadence" value={cadence} disabled={!enabled||running} onChange={e=>setCadence(e.target.value as TrainingCadence)} className="rounded-md border border-line bg-shell px-2 py-1">{Object.keys(TRAINING_INTERVALS).map(key=><option key={key} value={key}>{label(key as TrainingCadence)}</option>)}</select></label>
  {schedule?.nextDue&&<p>Next due: <time dateTime={new Date(schedule.nextDue).toISOString()}>{new Date(schedule.nextDue).toLocaleString()}</time></p>}
  <div className="flex flex-wrap gap-2"><button type="button" disabled={!enabled||running} onClick={()=>void edit(cadence==='manual'?'stopped':'scheduled')} className="rounded-md bg-white/10 px-3 py-2 disabled:opacity-40">Save schedule</button>{schedule?.state==='scheduled'&&!armed&&<button type="button" disabled={!enabled||running} onClick={activate} className="rounded-md bg-white px-3 py-2 text-black disabled:opacity-40">Activate this window</button>}{schedule?.state==='scheduled'&&<button type="button" onClick={()=>void edit('paused')} className="rounded-md bg-white/10 px-3 py-2">Pause</button>}{schedule?.state!=='stopped'&&<button type="button" onClick={()=>void edit('stopped')} className="rounded-md bg-white/10 px-3 py-2">Stop</button>}<button type="button" disabled={!enabled||running} onClick={()=>void run(true)} className="rounded-md bg-white/10 px-3 py-2 disabled:opacity-40">Run now</button></div>
  {!qualified&&<p className="text-muted">Qualify this original recipe before scheduling.</p>}{!navigator.locks&&<p className="text-muted">This browser lacks safe cross-window scheduling.</p>}
  {schedule?.last&&<p className="text-muted">Last: {schedule.last.state} · {new Date(schedule.last.at).toLocaleString()}{schedule.last.receiptHash&&<code className="block break-all">{schedule.last.receiptHash}</code>}</p>}{status&&<p role="status">{status}</p>}
 </section>
}
