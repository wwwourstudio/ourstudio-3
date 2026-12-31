import {isOwnerSourceDiagnosticCommand,type OwnerSourceDiagnostics} from '../ownerSourceDiagnostics'
import {isGithubAuditRequest,parseGithubAuditIntent,githubAuditReply,type GithubAuditReceipt} from '../neoGithubAudit'
import {runGithubAudit} from '../neoGithubAuditClient'
import {GithubAuditCard} from '../GithubAuditCard'
import {nativeNeoTeacherIntent,nativeNeoTeacherHelp,runNativeNeoTeacher} from '../nativeNeoChat'
import {protectedChatIntent} from '../protectedChatIntent'
import {queueExecutionStatuses} from '../queueExecutionStatus'
import type {BrowserSourceStatus} from './BrowserSystemSource'
import {parseOwnerCiImportRequest} from '../ownerCiImport'
import {parseSourceLabelRequest,parseUnscopedSourceLabelRequest,resemblesSourceLabelRequest,explicitSourceTodoRequest,sourceLabelHelp,type SourceLabelRequest,type UnscopedSourceLabelRequest,type SourceLocatorResult} from '../dojoSourceLabelRequest'
import {OwnerSourceJobLinks} from './OwnerCiSourcePanel'
import type {OwnerSourceJobState} from '../useOwnerSourceJob'
import {addedAdminTask} from '../adminTaskSelection'
import {isGraphAuditCommand} from '../ownerGraphAuditContract'
import {runOwnerGraphAudit} from '../ownerGraphAuditClient'
import type {User} from 'firebase/auth'
import {Assistant} from './StudioAssistant'
import {StudioComposerFrame,StudioComposerTextarea} from './StudioComposer'
import {SendStopButton} from './SendStopButton'
import {ComposerSuggestionRail} from './ComposerSuggestionRail'
import {HomeTypingPlaceholder} from './HomeTypingPlaceholder'
import './SuperAdminWorkspace.css'
import {adminFetch} from '../adminLocalBridge'
import {ProtectedSystemProject} from './ProtectedSystemProject'
import {auth} from '../firebase'
import {AdminEngineeringGraph} from './AdminEngineeringGraph'
import {PromptAssistActions} from './PromptAssistActions'
import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react'
import {makeAdminManifest,readAdminManifest,type AdminNode,type AdminManifest} from '../adminHealthContract'
type Token=()=>Promise<string>
type Row={question:string;reply:string;nodes:AdminNode[];githubAuditReceipt?:GithubAuditReceipt;sourceDiagnostics?:OwnerSourceDiagnostics;sourceLocator?:{query:UnscopedSourceLabelRequest;receipt:SourceLocatorResult}}
async function request(token:Token,path:string,question?:string,signal?:AbortSignal){
 const value=await token()
 const res=await adminFetch('/api/admin'+path,{method:question===undefined?'GET':'POST',headers:{Authorization:'Bearer '+value,...(question===undefined?{}:{'Content-Type':'application/json'})},...(question===undefined?{}:{body:JSON.stringify({question})}),cache:'no-store',signal})
 if(!res.ok)throw new Error('Private administration unavailable.')
 return res.json()
}
export {checkAdminAccess} from '../adminAccess'
export function AdminDojoChat({getToken,onClose,embedded=false,ownerGraphUser,runnerConnected=false,onSourceLabelRequest,onSourceImportRequest,onDiagnosticCandidate,sourceStatus,sourceJob}:{getToken:Token;onClose:()=>void;embedded?:boolean;ownerGraphUser?:User;runnerConnected?:boolean;onSourceLabelRequest?:(request:SourceLabelRequest,expectedRevision?:string)=>void;onSourceImportRequest?:(path:string)=>void;onDiagnosticCandidate?:(path:string,revision:string)=>void;sourceStatus?:BrowserSourceStatus;sourceJob?:OwnerSourceJobState|null}){
 const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[rows,setRows]=useState<Row[]>([]),[input,setInput]=useState(''),[busy,setBusy]=useState(false)
 const [composerFocus,setComposerFocus]=useState(false),[auditWorking,setAuditWorking]=useState(false),[nativeWorking,setNativeWorking]=useState(false),[githubWorking,setGithubWorking]=useState(false),[sourceDiagnosticWorking,setSourceDiagnosticWorking]=useState(false),[locatorWorking,setLocatorWorking]=useState(false)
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
 useEffect(()=>{if(sourceStatus&&ownerGraphUser)setRows(old=>[...old,{question:'',reply:sourceStatus.message,nodes:[]}])},[sourceStatus?.id,ownerGraphUser?.uid])
 useEffect(()=>{if(scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight},[rows,busy])
 async function deviceRequest(action:'status'|'authorize'|'revoke'){const token=await getToken();const response=await adminFetch('/api/admin/device/'+action,{method:action==='status'?'GET':'POST',headers:{Authorization:'Bearer '+token},cache:'no-store'});if(!response.ok)throw Error('Native Touch ID session not available.');return response.json() as Promise<{authorized:boolean}>}
 async function retryDevice(){setDeviceState('busy');try{const r=await deviceRequest('status');if(mounted.current)setDeviceState(r.authorized?'authorized':'locked')}catch{if(mounted.current)setDeviceState('unavailable')}}
 async function deviceAction(action:'authorize'|'revoke'){setDeviceState('busy');setDeviceMessage('');try{const r=await deviceRequest(action);if(!mounted.current)return;setDeviceState(r.authorized?'authorized':'locked');setDeviceRevision(x=>x+1);window.dispatchEvent(new Event('ourstudio-source-device-changed'));setDeviceMessage(r.authorized?'Touch ID authorized this source session.':'Source session locked.')}catch{if(mounted.current){setDeviceState('locked');setDeviceRevision(x=>x+1);setDeviceMessage('Touch ID authorization was not completed.')}}}
 async function send(text:string){
  if(!ready||busy||failed||!text.trim())return
  setInput('');setBusy(true);const c=new AbortController();controller.current=c
  const unscoped=ownerGraphUser?parseUnscopedSourceLabelRequest(text):null
  if(ownerGraphUser&&unscoped&&onSourceLabelRequest){const question=text.trim(),current=()=>mounted.current&&!c.signal.aborted&&auth.currentUser===ownerGraphUser&&ownerGraphUser.emailVerified,hidden=()=>{if(document.visibilityState!=='visible')c.abort()};document.addEventListener('visibilitychange',hidden);setLocatorWorking(true);try{const receipt=await import('../ownerSourceCiClient').then(m=>m.locateOwnerSource(ownerGraphUser,unscoped,c.signal));if(!current())return;const reply=receipt.status==='unique'?'I found one exact static source match. Neo will prepare the candidate from that pinned revision. Main and the live site are unchanged.':receipt.status==='ambiguous'?receipt.total+' matches found. Choose the exact component; I will not guess.':receipt.status==='unsupported'?'The occurrence is not a verified static JSX leaf. No source changed.':'No exact static source match was found. No source changed.';setRows(old=>[...old,{question,reply,nodes:[],sourceLocator:{query:unscoped,receipt}}]);if(receipt.status==='unique')onSourceLabelRequest({...unscoped,path:receipt.hits[0].path},receipt.revision)}catch(e){if(current())setRows(old=>[...old,{question,reply:e instanceof Error?e.message:'Source lookup unavailable; no change.',nodes:[]}])}finally{document.removeEventListener('visibilitychange',hidden);if(mounted.current&&controller.current===c){setBusy(false);setLocatorWorking(false)}}return}
  if(ownerGraphUser&&isOwnerSourceDiagnosticCommand(text)){
   const question=text.trim(),hidden=()=>{if(document.visibilityState!=='visible')c.abort()},current=()=>mounted.current&&!c.signal.aborted&&auth.currentUser===ownerGraphUser&&ownerGraphUser.emailVerified
   document.addEventListener('visibilitychange',hidden);setSourceDiagnosticWorking(true)
   try{const result=await import('../ownerSourceCiClient').then(m=>m.runOwnerSourceDiagnostics(ownerGraphUser,c.signal));if(!current())return;setRows(old=>[...old,{question,reply:result.status==='clean'?'Local TypeScript checked the exact current source. No compiler errors. Source unchanged; other checks are separate.':result.proposal?'Neo prepared and independently module-checked one exact import correction on this Mac. Review it, then compile the candidate. Main unchanged.':result.compilerProposal?'Neo generated a missing import and independently typechecked the whole project with that candidate. Review the code below. Main unchanged.':result.total+' exact compiler diagnostics found. Review the smallest eligible repair. No source changed.',nodes:[],sourceDiagnostics:result}]);}
   catch(e){if(current())setRows(old=>[...old,{question,reply:e instanceof Error?e.message:'Local source diagnostic unavailable. No source changed.',nodes:[]}])}
   finally{document.removeEventListener('visibilitychange',hidden);if(mounted.current&&controller.current===c){setSourceDiagnosticWorking(false);setBusy(false)}}return
  }
  if(ownerGraphUser&&isGithubAuditRequest(text)){
   const question=text.trim(),intent=/^(?:please\s+)?(?:audit|inspect|fix|repair|check)\s+github$/i.test(question)?{repo:'wwwourstudio/ourstudio-3',pr:null}:parseGithubAuditIntent(question)
   if(!intent){setRows(old=>[...old,{question,reply:'Enter an exact public owner/repository or PR number. I will read its GitHub checks before proposing any repair.',nodes:[]}]);setBusy(false);return}
   const hidden=()=>{if(document.visibilityState!=='visible')c.abort()},current=()=>mounted.current&&!c.signal.aborted&&auth.currentUser===ownerGraphUser&&ownerGraphUser.emailVerified
   document.addEventListener('visibilitychange',hidden);setGithubWorking(true)
   try{const access=await import('../firebaseOwnerAdminGraph').then(a=>a.checkOwnerAdminGraphAccess(ownerGraphUser));if(!current())return;if(!access)throw Error('Current owner access unavailable.');const receipt=await runGithubAudit(intent,c.signal);if(current())setRows(old=>[...old,{question,reply:githubAuditReply(receipt),nodes:[],githubAuditReceipt:receipt}])}
   catch(e){if(current())setRows(old=>[...old,{question,reply:e instanceof Error?e.message:'GitHub audit unavailable. No source changed.',nodes:[]}])}
   finally{document.removeEventListener('visibilitychange',hidden);if(mounted.current&&controller.current===c){setGithubWorking(false);setBusy(false)}}return
  }
  const nativeIntent=nativeNeoTeacherIntent(text)
  if(nativeIntent.kind!=='other'){
   const question=text.trim()
   if(!ownerGraphUser||nativeIntent.kind==='clarify'){setRows(old=>[...old,{question,reply:ownerGraphUser?nativeNeoTeacherHelp:'The native GPU proposal is available only in the authorized OurStudio owner workspace.',nodes:[]}]);setBusy(false);return}
   const current=()=>mounted.current&&!c.signal.aborted&&auth.currentUser===ownerGraphUser&&ownerGraphUser.emailVerified
   setNativeWorking(true);setRows(old=>[...old,{question,reply:'Neo is running the measured-state proposal on your local GPU. No website or source will be changed.',nodes:[]}])
   try{const result=await runNativeNeoTeacher(nativeIntent.state,{getToken,isCurrent:current,signal:c.signal});if(current())setRows(old=>[...old,{question:'',reply:'Native Metal: '+result.dispatches+' GPU dispatches checked against Rust CPU. Teacher proposal: '+result.subject+'. Proposal only; no source change. Receipt '+result.receiptSha256+'.',nodes:[]}])}
   catch(e){if(current())setRows(old=>[...old,{question:'',reply:e instanceof Error?e.message:'The local GPU proposal did not complete.',nodes:[]}])}
   finally{if(mounted.current&&!c.signal.aborted){setNativeWorking(false);setBusy(false)}}return
  }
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
  try{
   const question=text.trim(),sourceLabel=parseSourceLabelRequest(question),sourceImport=parseOwnerCiImportRequest(question),explicitTodo=explicitSourceTodoRequest(question)
   if(!explicitTodo&&sourceImport){if(!ownerGraphUser||!onSourceImportRequest){setRows(old=>[...old,{question,reply:'Protected source access unavailable. No source changed.',nodes:[]}]);return}const access=await import('../firebaseOwnerAdminGraph').then(a=>a.checkOwnerAdminGraphAccess(ownerGraphUser));if(!mounted.current||c.signal.aborted||auth.currentUser!==ownerGraphUser)return;if(!access){setRows(old=>[...old,{question,reply:'Protected source access unavailable. No source changed.',nodes:[]}]);return}setRows(old=>[...old,{question,reply:'Dojo will verify one unresolved import in the selected source. Main stays unchanged.',nodes:[]}]);onSourceImportRequest(sourceImport);return}
   if(!explicitTodo&&/\bfix\s+(?:the\s+|this\s+)?unresolved\s+import\b/i.test(question)){setRows(old=>[...old,{question,reply:'Choose a source file or say Fix the unresolved import in src/your-file.ts. No to-do was added.',nodes:[]}]);return}
   if(!explicitTodo&&sourceLabel){
    // A real source request enters the exact owner-scoped browser worker path;
    // it must never be admitted into the Firebase planned-task queue first.
    if(!ownerGraphUser||!onSourceLabelRequest){setRows(old=>[...old,{question,reply:'The protected source editor is unavailable. No source or to-do item was changed.',nodes:[]}]);return}
    const access=await import('../firebaseOwnerAdminGraph').then(a=>a.checkOwnerAdminGraphAccess(ownerGraphUser))
    if(!mounted.current||c.signal.aborted||auth.currentUser!==ownerGraphUser)return
    if(!access){setRows(old=>[...old,{question,reply:'The protected source editor is unavailable. No source or to-do item was changed.',nodes:[]}]);return}
    setRows(old=>[...old,{question,reply:'Dojo is preparing the exact '+(sourceLabel.kind==='className'?'static style class':'label')+' change in the browser from pinned public source. Main and the live site remain unchanged.',nodes:[]}]);onSourceLabelRequest(sourceLabel);return
   }
   if(!explicitTodo&&resemblesSourceLabelRequest(question)){setRows(old=>[...old,{question,reply:'Which exact visible label or static style class should change? '+sourceLabelHelp+' No source or to-do was changed.',nodes:[]}]);return}
   const intent=protectedChatIntent(question)
   if(intent.kind==='local'){setRows(old=>[...old,{question,reply:intent.reply,nodes:[]}]);return}
   if(ownerGraphUser){const a=await import('../firebaseOwnerAdminGraph');const status=intent.kind==='status';const before=await a.readOwnerAdminGraph(ownerGraphUser);const g=status?before:await a.addOwnerAdminTask(ownerGraphUser,question);const created=status?null:addedAdminTask(before,g,question);if(!mounted.current||c.signal.aborted)return;const states=queueExecutionStatuses(g.nodes),counts=[...states.values()].reduce((v,status)=>{v[status]=(v[status]??0)+1;return v},{} as Record<string,number>);const reply=status?'Cloud graph: '+g.nodes.length+' dependencies · '+(counts.verified??0)+' complete · '+(counts.working??0)+' working · '+(counts.error??0)+' errors. Compiler, hosting and live release are not inferred from this graph.':'Added to your private dependency graph as a planned task.'+(created?' '+created.plannedLeaves+' planned prerequisite leaves under '+created.node.label+'.':'')+' No source change or Neo execution has been reported.';setRows(old=>[...old,{question,reply,nodes:[]}]);if(!status)window.dispatchEvent(new Event('ourstudio-private-queue-changed'));return}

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
  {!embedded&&<header className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-3 py-2.5"><div className="min-w-0"><strong className="text-sm font-semibold">Dojo</strong><span className="block text-[10px] text-muted">OurStudio</span></div><div className="flex flex-wrap justify-end gap-1">{ready&&!failed&&deviceState!=='hidden'&&<button type="button" disabled={deviceState==='busy'} onClick={()=>void (deviceState==='unavailable'?retryDevice():deviceAction(deviceState==='authorized'?'revoke':'authorize'))} className="min-h-10 rounded-md px-2 text-xs text-muted hover:bg-white/10">{deviceState==='busy'?'Waiting for Touch ID…':deviceState==='authorized'?'Lock source':deviceState==='unavailable'?'Retry Touch ID':'Authorize Touch ID'}</button>}{ready&&!failed&&(!ownerGraphUser||runnerConnected)&&<button type="button" disabled={busy} onClick={()=>setEngineering(v=>!v)} className="min-h-10 rounded-md px-2 text-xs text-muted hover:bg-white/10 focus-visible:outline focus-visible:outline-white">{engineering?"Conversation":"Engineering map"}</button>}{!embedded&&<button type="button" onClick={onClose} aria-label="Close private Dojo" className="rounded border border-white/20 px-3 py-2">Websites</button>}</div></header>}
  <main ref={scroll} aria-label="Private conversation" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-[15px] text-[12px]">
   {failed?<p role="alert">Private administration is unavailable. No platform information was retained.</p>:!ready?<p role="status">Checking authorized platform access…</p>:engineering?<AdminEngineeringGraph load={loadEngineering} onUnavailable={ownerGraphUser?()=>setEngineering(false):unavailable}/>:rows.map((row,i)=><div key={i} className="mb-5 min-w-0 space-y-4">{row.question&&<div className="ml-7 space-y-1"><p className="rounded-xl rounded-tr-sm border border-line bg-raised p-3.5 wrap-break-word">{row.question}</p></div>}<Assistant showLabel><p className="leading-relaxed text-muted break-words">{row.reply}</p>
{row.githubAuditReceipt&&<GithubAuditCard receipt={row.githubAuditReceipt}/>}
{row.sourceLocator&&row.sourceLocator.receipt.status==='ambiguous'&&<section aria-label="Exact source matches" className="space-y-1 mt-2 text-xs">{row.sourceLocator.receipt.hits.map(h=><div key={h.path} className="rounded border border-line p-2"><p className="break-all">{h.path} · {h.count} match{h.count!==1?'es':''}</p>{h.count===1&&onSourceLabelRequest&&<button type="button" disabled={busy||auth.currentUser!==ownerGraphUser} className="mt-1 rounded border border-line px-2 py-1" onClick={()=>onSourceLabelRequest({...row.sourceLocator!.query,path:h.path},row.sourceLocator!.receipt.revision)}>Use this component</button>}</div>)}</section>}
{row.sourceDiagnostics&&<section aria-label="Local source diagnostic evidence" className="mt-2 space-y-2 rounded-lg border border-line p-3 text-xs"><p className="text-muted">{row.sourceDiagnostics.files} exact Git files checked · TypeScript no emit · {row.sourceDiagnostics.revision.slice(0,12)}</p>{row.sourceDiagnostics.diagnostics.map((d,index)=><div key={d.path+':'+d.line+':'+index} className="rounded-md border border-line p-2"><p className="break-all">{d.path}:{d.line}:{d.column} · TS{d.code}</p>{d.repair==='relative-import'&&onSourceImportRequest&&!row.sourceDiagnostics!.proposal&&<button type="button" disabled={busy||auth.currentUser!==ownerGraphUser} className="mt-1 rounded border border-line px-2 py-1" onClick={()=>onSourceImportRequest(d.path)}>Prepare import repair</button>}</div>)}{row.sourceDiagnostics.proposal&&<div className="rounded-md border border-line p-2 space-y-2"><p>Neo verified exact import correction</p><p className="break-all">{row.sourceDiagnostics.proposal.proof.before} → {row.sourceDiagnostics.proposal.proof.after}</p><p className="break-all text-muted">Target: {row.sourceDiagnostics.proposal.proof.targetPath}</p>{onDiagnosticCandidate&&<button type="button" disabled={busy||auth.currentUser!==ownerGraphUser} className="rounded-lg border border-line px-3 py-2" onClick={()=>onDiagnosticCandidate(row.sourceDiagnostics!.proposal!.path,row.sourceDiagnostics!.revision)}>Compile and create candidate branch</button>}</div>}{row.sourceDiagnostics.compilerProposal&&<div className="rounded-md border border-line p-2 space-y-2"><p>Neo generated code · whole-project typecheck passed</p><p className="break-all text-muted">{row.sourceDiagnostics.compilerProposal.path}</p><pre className="whitespace-pre-wrap break-all text-xs">{row.sourceDiagnostics.compilerProposal.addition}</pre><p className="text-muted">Preview only. Publication for this code action is not qualified.</p></div>}{row.sourceDiagnostics.total>row.sourceDiagnostics.diagnostics.length&&<p>Showing first {row.sourceDiagnostics.diagnostics.length} diagnostic leaves.</p>}<details className="text-muted"><summary>Exact compiler receipt</summary><p className="break-all">{row.sourceDiagnostics.outputDigest}</p></details></section>}
{row.nodes.length>0&&<details className="os-admin-note"><summary>Platform evidence ({row.nodes.length})</summary><ul style={{listStyle:'none',padding:0}}>{row.nodes.map(n=><li key={n.id} style={{padding:'8px 0',borderBottom:'1px solid #333',overflowWrap:'anywhere'}}><strong>{n.label}</strong> · {n.status}<br/><small>Dependencies: {n.dependsOn.join(', ')||'none'}</small>{n.receipt&&<details><summary>Receipt reference</summary><code>{n.receipt}</code></details>}</li>)}</ul></details>}</Assistant></div>)}
   {!embedded&&ready&&!failed&&!engineering&&auth.currentUser?.emailVerified&&<ProtectedSystemProject key={auth.currentUser.uid+':'+deviceRevision} user={auth.currentUser} autoOpenQueue/>}
   {ownerGraphUser&&ready&&!failed&&!engineering&&sourceJob&&<Assistant showLabel><p className="leading-relaxed text-muted">{sourceJob.message}</p><OwnerSourceJobLinks state={sourceJob}/></Assistant>}{deviceMessage&&<p role="status">{deviceMessage}</p>}{busy&&<p role="status">{nativeWorking?"Running local GPU proposal…":githubWorking?"Neo is checking exact GitHub heads…":sourceDiagnosticWorking?"Checking exact local source with the compiler…":locatorWorking?"Finding the exact local source dependency…":"Reading platform evidence…"}</p>}
  </main>
  {!engineering&&<div className="shrink-0 p-3"><StudioComposerFrame onSubmit={(e:FormEvent)=>{e.preventDefault();void send(input)}} onFocusCapture={()=>setComposerFocus(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setComposerFocus(false)}}>
   {ready&&!failed&&composerFocus&&!busy&&<ComposerSuggestionRail label="Suggested next actions" className="px-2.5 pt-2.5 pb-1.5">{['Platform status','Compiler status','Release status','Hosting status',...(ownerGraphUser?['Audit dependency graph','Audit GitHub','Audit source code']:[])].map(q=><button type="button" key={q} onMouseDown={e=>e.preventDefault()} onClick={()=>{setInput(q);composerInput.current?.focus()}} className="os-composer-suggestion min-h-8 max-w-full rounded-full border border-white/10 bg-white/[0.025] px-2.5 text-left text-[11px] text-white/75 transition-colors hover:bg-white/[0.08] hover:text-white">{q}</button>)}</ComposerSuggestionRail>}
   <div className={`flex min-w-0 gap-1 p-1.5 ${composerFocus||input?'flex-col':'items-center'}`}><div className="relative min-w-0 flex-1"><StudioComposerTextarea ref={composerInput} expanded={Boolean(composerFocus||input)} showTyping={!composerFocus&&!input&&!busy} aria-label="Ask Dojo" maxLength={ownerGraphUser?500:256} value={input} onChange={e=>setInput(e.target.value)} placeholder={composerFocus||input||busy?'Ask Dojo…':''} disabled={!ready||busy||failed} rows={1} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit()}}}/>{!composerFocus&&!input&&!busy&&<HomeTypingPlaceholder phrases={['What should we improve in OurStudio?','Audit dependency graph','Check platform status']}/>}</div><div className="ml-auto flex shrink-0 items-center gap-0"><PromptAssistActions draft={input} alwaysVisible/><SendStopButton running={auditWorking||nativeWorking||githubWorking||sourceDiagnosticWorking||locatorWorking} canSend={Boolean(input.trim()&&ready&&!busy&&!failed)} onStop={()=>{if(auditWorking||nativeWorking||githubWorking||sourceDiagnosticWorking||locatorWorking){controller.current?.abort();setAuditWorking(false);setNativeWorking(false);setGithubWorking(false);setSourceDiagnosticWorking(false);setLocatorWorking(false);setBusy(false);setRows(old=>[...old,{question:'',reply:nativeWorking?'Local GPU proposal stopped; no completed receipt was reported.':githubWorking?'GitHub audit stopped; no completed receipt was reported.':sourceDiagnosticWorking?'Source diagnostic stopped; no completed receipt was reported.':locatorWorking?'Source lookup stopped. No source changed.':'Graph audit stopped; no completed local receipt was reported.',nodes:[]}])}}}/></div></div>
  </StudioComposerFrame></div>}

 </div>
}
