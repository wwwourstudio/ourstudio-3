import {protectedChatIntent} from '../protectedChatIntent'
import {queueExecutionStatuses} from '../queueExecutionStatus'
import {parseSourceLabelRequest,resemblesSourceLabelRequest,sourceLabelHelp,type SourceLabelRequest} from '../dojoSourceLabelRequest'
import {matchingOwnerCiRecipe} from '../ownerSourceCi'
import {OwnerCiSourcePanel} from './OwnerCiSourcePanel'
import {addedAdminTask} from '../adminTaskSelection'
import {isGraphAuditCommand} from '../ownerGraphAuditContract'
import {runOwnerGraphAudit} from '../ownerGraphAuditClient'
import type {User} from 'firebase/auth'
import {ShieldCheck} from 'lucide-react'
import {SendStopButton} from './SendStopButton'
import {ComposerSuggestionRail} from './ComposerSuggestionRail'
import {HomeTypingPlaceholder} from './HomeTypingPlaceholder'
import './SuperAdminWorkspace.css'
import {AccountRecoveryPanel} from './AccountRecoveryPanel'
import {adminFetch} from '../adminLocalBridge'
import {ProtectedSystemProject} from './ProtectedSystemProject'
import {auth} from '../firebase'
import {AdminEngineeringGraph} from './AdminEngineeringGraph'
import {PromptAssistActions} from './PromptAssistActions'
import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react'
import {makeAdminManifest,readAdminManifest,type AdminNode,type AdminManifest} from '../adminHealthContract'
type Token=()=>Promise<string>
type Row={question:string;reply:string;nodes:AdminNode[];sourceCi?:SourceLabelRequest}
async function request(token:Token,path:string,question?:string,signal?:AbortSignal){
 const value=await token()
 const res=await adminFetch('/api/admin'+path,{method:question===undefined?'GET':'POST',headers:{Authorization:'Bearer '+value,...(question===undefined?{}:{'Content-Type':'application/json'})},...(question===undefined?{}:{body:JSON.stringify({question})}),cache:'no-store',signal})
 if(!res.ok)throw new Error('Private administration unavailable.')
 return res.json()
}
export async function checkAdminAccess(token:Token,signal?:AbortSignal){try{return (await request(token,'/session',undefined,signal)).authorized===true}catch{return false}}
export function AdminDojoChat({getToken,onClose,embedded=false,ownerGraphUser,runnerConnected=false,onSourceLabelRequest}:{getToken:Token;onClose:()=>void;embedded?:boolean;ownerGraphUser?:User;runnerConnected?:boolean;onSourceLabelRequest?:(request:SourceLabelRequest)=>void}){
 const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[rows,setRows]=useState<Row[]>([]),[input,setInput]=useState(''),[busy,setBusy]=useState(false)
 const [composerFocus,setComposerFocus]=useState(false),[auditWorking,setAuditWorking]=useState(false)
 const composerInput=useRef<HTMLTextAreaElement>(null)
 const [engineering,setEngineering]=useState(false),[deviceState,setDeviceState]=useState<'hidden'|'locked'|'authorized'|'busy'|'unavailable'>('hidden'),[deviceRevision,setDeviceRevision]=useState(0),[deviceMessage,setDeviceMessage]=useState('')
 const loadEngineering=useCallback((path:string,signal:AbortSignal)=>request(getToken,path,undefined,signal),[getToken])
 const unavailable=useCallback(()=>{setFailed(true);setReady(false);setRows([]);setEngineering(false)},[])
 const mode=useRef<AdminManifest['mode']>('fixture')
 const controller=useRef<AbortController|null>(null), mounted=useRef(false),scroll=useRef<HTMLDivElement>(null)
 useEffect(()=>{mounted.current=true;setReady(false);setFailed(false);setRows([]);setEngineering(false);setDeviceState('hidden');setDeviceMessage('');const c=new AbortController();controller.current=c
  if(ownerGraphUser){void import('../firebaseOwnerAdminGraph').then(m=>m.checkOwnerAdminGraphAccess(ownerGraphUser)).then(ok=>{if(c.signal.aborted)return;setReady(ok);setFailed(!ok);if(ok)setRows([{question:'',reply:'Ask about OurStudio or add an improvement to its dependency graph.',nodes:[]}])}).catch(()=>{if(!c.signal.aborted)setFailed(true)})}else void request(getToken,'/graph',undefined,c.signal).then(raw=>{if(c.signal.aborted)return;const m=readAdminManifest(raw);if(!m)throw Error();mode.current=m.mode;setReady(true);void deviceRequest('status').then(r=>{if(!c.signal.aborted)setDeviceState(r.authorized?'authorized':'locked')}).catch(()=>{if(!c.signal.aborted)setDeviceState('unavailable')});setRows([{question:'',reply:m.mode==='fixture'?'Local test evidence only. Ask me about platform status.':'Ask about OurStudio or add an improvement to its dependency graph.',nodes:[]}])}).catch(()=>{if(!c.signal.aborted){setFailed(true);setRows([])}})
  return()=>{mounted.current=false;controller.current?.abort()}
 },[getToken,ownerGraphUser])
 useEffect(()=>{if(!ownerGraphUser)return;setDeviceState('hidden');if(!runnerConnected)return;let active=true;void deviceRequest('status').then(r=>{if(active)setDeviceState(r.authorized?'authorized':'locked')}).catch(()=>{if(active)setDeviceState('unavailable')});return()=>{active=false}},[ownerGraphUser,runnerConnected])
 useEffect(()=>{if(scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight},[rows,busy])
 async function deviceRequest(action:'status'|'authorize'|'revoke'){const token=await getToken();const response=await adminFetch('/api/admin/device/'+action,{method:action==='status'?'GET':'POST',headers:{Authorization:'Bearer '+token},cache:'no-store'});if(!response.ok)throw Error('Native Touch ID session not available.');return response.json() as Promise<{authorized:boolean}>}
 async function retryDevice(){setDeviceState('busy');try{const r=await deviceRequest('status');if(mounted.current)setDeviceState(r.authorized?'authorized':'locked')}catch{if(mounted.current)setDeviceState('unavailable')}}
 async function deviceAction(action:'authorize'|'revoke'){setDeviceState('busy');setDeviceMessage('');try{const r=await deviceRequest(action);if(!mounted.current)return;setDeviceState(r.authorized?'authorized':'locked');setDeviceRevision(x=>x+1);window.dispatchEvent(new Event('ourstudio-source-device-changed'));setDeviceMessage(r.authorized?'Touch ID authorized this source session.':'Source session locked.')}catch{if(mounted.current){setDeviceState('locked');setDeviceRevision(x=>x+1);setDeviceMessage('Touch ID authorization was not completed.')}}}
 async function send(text:string){
  if(!ready||busy||failed||!text.trim())return
  setInput('');setBusy(true);const c=new AbortController();controller.current=c
  if(ownerGraphUser&&!isGraphAuditCommand(text)&&/^(?:please )?(?:audit|check|verify)\b.*\b(?:dependency graph|dependencies|graph topology)\b/i.test(text.trim())){
   setRows(old=>[...old,{question:text.trim(),reply:'Which exact action do you want? Use “Audit dependency graph” for the checked read-only topology audit; ask for source changes separately. No worker has been dispatched.',nodes:[]}]);setBusy(false);return
  }
  if(ownerGraphUser&&isGraphAuditCommand(text)){
   setAuditWorking(true)
   const question=text.trim(),current=()=>mounted.current&&!c.signal.aborted&&auth.currentUser===ownerGraphUser&&ownerGraphUser.emailVerified
   try{
    const a=await import('../firebaseOwnerAdminGraph'),before=await a.readOwnerAdminGraph(ownerGraphUser),g=await a.addOwnerAdminTask(ownerGraphUser,question),created=addedAdminTask(before,g,question)
    if(!current())return
    if(!created)throw Error('Task admission was ambiguous. Open your To-do list and select the exact planned audit.')
    setRows(old=>[...old,{question,reply:'Saved the audit in your private dependency graph. Worker Atlas is checking that exact graph now.',nodes:[]}]);window.dispatchEvent(new Event('ourstudio-private-queue-changed'))
    const receipt=await runOwnerGraphAudit({graph:g,taskId:created.node.id,uid:ownerGraphUser.uid,current,readFresh:()=>a.readOwnerAdminGraph(ownerGraphUser),signal:c.signal,onProgress:p=>{if(current()&&p.phase==='verifier')setRows(old=>[...old,{question:'',reply:'Worker Atlas returned its result. Worker Vera independently checks the same graph.',nodes:[]}])}})
    if(current())setRows(old=>[...old,{question:'',reply:'Local audit complete: '+receipt.neo.result.nodes+' nodes, '+receipt.neo.result.leaves+' leaves and '+receipt.neo.result.prerequisites+' prerequisite edges checked. Both workers agreed; encrypted receipt saved. No source change; operator verification remains separate.',nodes:[]}])
   }catch(e){if(current())setRows(old=>[...old,{question,reply:e instanceof Error?e.message:'Graph audit did not complete.',nodes:[]}])}
   finally{if(mounted.current&&!c.signal.aborted){setBusy(false);setAuditWorking(false)}}return
  }
  try{const question=text.trim(),sourceLabel=ownerGraphUser?parseSourceLabelRequest(question):null,intent=sourceLabel?{kind:'task' as const}:protectedChatIntent(question);if(ownerGraphUser&&!sourceLabel&&resemblesSourceLabelRequest(question)){setRows(old=>[...old,{question,reply:'Use one exact visible label: '+sourceLabelHelp+'.',nodes:[]}]);return}if(intent.kind==='local'){setRows(old=>[...old,{question,reply:intent.reply,nodes:[]}]);return}if(ownerGraphUser){const a=await import('../firebaseOwnerAdminGraph');const status=intent.kind==='status';const before=await a.readOwnerAdminGraph(ownerGraphUser);const g=status?before:await a.addOwnerAdminTask(ownerGraphUser,question);const created=status?null:addedAdminTask(before,g,question);if(!mounted.current||c.signal.aborted)return;const states=queueExecutionStatuses(g.nodes),counts=[...states.values()].reduce((v,status)=>{v[status]=(v[status]??0)+1;return v},{} as Record<string,number>);const reply=status?'Cloud graph: '+g.nodes.length+' dependencies · '+(counts.verified??0)+' complete · '+(counts.working??0)+' working · '+(counts.error??0)+' errors. Compiler, hosting and live release are not inferred from this graph.':'Added to your private dependency graph as a planned task.'+(created?' '+created.plannedLeaves+' planned prerequisite leaves under '+created.node.label+'.':'')+' No source change or Neo execution has been reported.';setRows(old=>[...old,{question,reply,nodes:[]}]);if(!status)window.dispatchEvent(new Event('ourstudio-private-queue-changed'));if(sourceLabel&&onSourceLabelRequest){setRows(old=>[...old,{question:'',reply:!runnerConnected&&matchingOwnerCiRecipe(sourceLabel)?'Prepared the exact cloud source check. Automatic GitHub execution is not authorized yet; nothing has started or changed.':'Opened the protected source request. Authorize your device, review the exact label and prepare the Neo source leaf. Nothing has been changed yet.',nodes:[],...(!runnerConnected&&matchingOwnerCiRecipe(sourceLabel)?{sourceCi:sourceLabel}:{})}]);onSourceLabelRequest(sourceLabel)}return}
   const result=await request(getToken,'/chat',text.trim(),c.signal)
   if(c.signal.aborted||!mounted.current)return
   if(typeof result.reply!=='string'||result.reply.length>1000||!Array.isArray(result.nodes))throw Error()
   // Server response is allowlisted; client never renders custom HTML or arbitrary link targets.
   const ids=new Set(result.nodes.map((n:unknown)=>n&&typeof n==='object'&&'id' in n?n.id:null))
   const nodes=makeAdminManifest(result.nodes,mode.current).nodes.filter(n=>ids.has(n.id))
   setRows(old=>[...old,{question:text.trim(),reply:result.reply,nodes}]);if(result.queueChanged===true)window.dispatchEvent(new Event('ourstudio-private-queue-changed'))
  }catch(error){if(mounted.current&&!c.signal.aborted){if(ownerGraphUser&&((error as {code?:string})?.code!=='permission-denied'))setRows(old=>[...old,{question:text.trim(),reply:'Private graph request could not be completed. '+(error instanceof Error?error.message:'Please retry.'),nodes:[]}]);else{setFailed(true);setReady(false);setRows([])}}}
  finally{if(mounted.current&&!c.signal.aborted)setBusy(false)}
 }
 return <div role={embedded?undefined:"dialog"} aria-modal={embedded?undefined:true} aria-label="Private Dojo" className={embedded?"os-admin-chat flex h-full min-h-0 flex-1 flex-col bg-panel text-white":"os-admin-chat fixed inset-0 z-[100] flex h-dvh flex-col bg-shell text-white"}>
  <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-3 py-2.5"><div className="min-w-0"><strong className="text-sm font-semibold">Dojo</strong><span className="block text-[10px] text-muted">OurStudio</span></div><div className="flex flex-wrap justify-end gap-1">{ready&&!failed&&deviceState!=='hidden'&&<button type="button" disabled={deviceState==='busy'} onClick={()=>void (deviceState==='unavailable'?retryDevice():deviceAction(deviceState==='authorized'?'revoke':'authorize'))} className="min-h-10 rounded-md px-2 text-xs text-muted hover:bg-white/10">{deviceState==='busy'?'Waiting for Touch ID…':deviceState==='authorized'?'Lock source':deviceState==='unavailable'?'Retry Touch ID':'Authorize Touch ID'}</button>}{ready&&!failed&&(!ownerGraphUser||runnerConnected)&&<button type="button" disabled={busy} onClick={()=>setEngineering(v=>!v)} className="min-h-10 rounded-md px-2 text-xs text-muted hover:bg-white/10 focus-visible:outline focus-visible:outline-white">{engineering?"Conversation":"Engineering map"}</button>}{!embedded&&<button type="button" onClick={onClose} aria-label="Close private Dojo" className="rounded border border-white/20 px-3 py-2">Websites</button>}</div></header>
  <main ref={scroll} aria-label="Private conversation" className="os-admin-conversation mx-auto min-h-0 w-full max-w-[760px] flex-1 overflow-y-auto p-3 sm:p-4">
   {ready&&!failed&&auth.currentUser&&<details className="os-admin-note mb-3"><summary><ShieldCheck size={14}/>Account recovery</summary><AccountRecoveryPanel key={auth.currentUser.uid} user={auth.currentUser}/></details>}
   {failed?<p role="alert">Private administration is unavailable. No platform information was retained.</p>:!ready?<p role="status">Checking authorized platform access…</p>:engineering?<AdminEngineeringGraph load={loadEngineering} onUnavailable={ownerGraphUser?()=>setEngineering(false):unavailable}/>:rows.map((row,i)=><div key={i} className="mb-4 min-w-0 space-y-2 text-sm leading-relaxed">{row.question&&<p className="ml-auto max-w-[85%] w-fit rounded-xl bg-white/10 px-3 py-2.5 [overflow-wrap:anywhere]">{row.question}</p>}<p className="break-words text-white/90">{row.reply}</p>{row.sourceCi&&<OwnerCiSourcePanel request={row.sourceCi}/>}
{row.nodes.length>0&&<details className="os-admin-note"><summary>Platform evidence ({row.nodes.length})</summary><ul style={{listStyle:'none',padding:0}}>{row.nodes.map(n=><li key={n.id} style={{padding:'8px 0',borderBottom:'1px solid #333',overflowWrap:'anywhere'}}><strong>{n.label}</strong> · {n.status}<br/><small>Dependencies: {n.dependsOn.join(', ')||'none'}</small>{n.receipt&&<details><summary>Receipt reference</summary><code>{n.receipt}</code></details>}</li>)}</ul></details>}</div>)}
   {!embedded&&ready&&!failed&&!engineering&&auth.currentUser?.emailVerified&&<ProtectedSystemProject key={auth.currentUser.uid+':'+deviceRevision} user={auth.currentUser} autoOpenQueue/>}
   {deviceMessage&&<p role="status">{deviceMessage}</p>}{busy&&<p role="status">Reading platform evidence…</p>}
  </main>
  {!engineering&&<div className="shrink-0 p-3"><form data-builder-composer onSubmit={(e:FormEvent)=>{e.preventDefault();void send(input)}} onFocusCapture={()=>setComposerFocus(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setComposerFocus(false)}} className="os-builder-composer relative isolate flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/[0.06] transition-colors">
   {ready&&!failed&&composerFocus&&!busy&&<ComposerSuggestionRail label="Suggested next actions" className="px-2.5 pt-2.5 pb-1.5">{['Platform status','Compiler status','Release status','Hosting status',...(ownerGraphUser?['Audit dependency graph']:[])].map(q=><button type="button" key={q} onMouseDown={e=>e.preventDefault()} onClick={()=>{setInput(q);composerInput.current?.focus()}} className="os-composer-suggestion min-h-8 max-w-full rounded-full border border-white/10 bg-white/[0.025] px-2.5 text-left text-[11px] text-white/75 transition-colors hover:bg-white/[0.08] hover:text-white">{q}</button>)}</ComposerSuggestionRail>}
   <div className={`flex min-w-0 gap-1 p-1.5 ${composerFocus||input?'flex-col':'items-center'}`}><div className="relative min-w-0 flex-1"><textarea ref={composerInput} aria-label="Ask Dojo" maxLength={ownerGraphUser?500:256} value={input} onChange={e=>setInput(e.target.value)} placeholder={composerFocus||input||busy?'Ask Dojo…':''} disabled={!ready||busy||failed} rows={1} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit()}}} className={`block w-full min-w-0 resize-none bg-transparent px-2 py-2.5 text-[13px] leading-5 text-white outline-none placeholder:text-white/75 ${composerFocus||input?'field-sizing-content max-h-32':'h-10 overflow-hidden'}`}/>{!composerFocus&&!input&&!busy&&<HomeTypingPlaceholder phrases={['What should we improve in OurStudio?','Audit dependency graph','Check platform status']}/>}</div><div className="ml-auto flex shrink-0 items-center gap-0"><PromptAssistActions draft={input} alwaysVisible/><SendStopButton running={auditWorking} canSend={Boolean(input.trim()&&ready&&!busy&&!failed)} onStop={()=>{if(auditWorking){controller.current?.abort();setAuditWorking(false);setBusy(false);setRows(old=>[...old,{question:'',reply:'Graph audit stopped; no completed local receipt was reported.',nodes:[]}])}}}/></div></div>
  </form></div>}

 </div>
}
