import {AdminDojoWorkspaceView} from './AdminDojoWorkspaceView'
import type {AdminDojoChatProps} from '../admin-dojo/chatProps'
import {planDispatch} from '../admin-dojo/planDispatch'
import type {SelectedSourceReview} from '../selectedSourceStyleReview'
import {sourceStyleDispatch} from '../admin-dojo/sourceStyleDispatch'
import {candidateDispatch} from '../admin-dojo/candidateDispatch'
import {diagnosticDispatch} from '../admin-dojo/diagnosticDispatch'
import {auditDispatch} from '../admin-dojo/auditDispatch'
import {queueDispatch} from '../admin-dojo/queueDispatch'
import type {AdminDojoDispatchContext} from '../admin-dojo/dispatchTypes'
import {useAdminDojoComposer} from './useAdminDojoComposer'
import {useAdminDojoTranscript} from './useAdminDojoTranscript'
import {protectedDojoSuggestions} from './protectedDojoSuggestions'
import {useNaturalGraphReview} from './useNaturalGraphReview'
import {useComponentModelChatReview} from './useComponentModelChatReview'
import type {Row} from './AdminDojoPresentation'
import {type MatrixGraphCommand} from '../matrixGraphDraft'
import {dojoConversationGraph} from '../dojoConversationGraph'
import type {LeafCandidate,LeafCompileReceipt} from '../dojoSourceLeafPlan'
import type {SourceLeafEvent} from '../runDojoSourceLeafPlan'
import {registeredAuditTask} from '../ownerGraphAuditContract'
import {readCompletedGraphAuditReceipt} from '../ownerGraphAuditStore'
import type {LocalGraphAuditProgress} from '../ownerGraphAuditClient'
import './SuperAdminWorkspace.css'
import {adminFetch} from '../adminLocalBridge'
import {auth} from '../firebase'
import type {SourceModuleGraph} from '../sourceModuleGraph'
import {useCallback,useEffect,useRef,useState} from 'react'
import type {AdminManifest} from '../adminHealthContract'
type Token=()=>Promise<string>
async function request(token:Token,path:string,question?:string,signal?:AbortSignal){
 const value=await token()
 const res=await adminFetch('/api/admin'+path,{method:question===undefined?'GET':'POST',headers:{Authorization:'Bearer '+value,...(question===undefined?{}:{'Content-Type':'application/json'})},...(question===undefined?{}:{body:JSON.stringify({question})}),cache:'no-store',signal})
 if(!res.ok)throw new Error('Private administration unavailable.')
 return res.json()
}
export {checkAdminAccess} from '../adminAccess'
export function AdminDojoChat(props:AdminDojoChatProps){
 const {getToken,onClose,embedded=false,ownerGraphUser,matrixGraphRevision,runnerConnected=false,onSourceLabelRequest,onSourceImportRequest,onDiagnosticCandidate,sourceStatus,sourceJob,selectedSourceElement,selectedSourceVisual,selectedSourceInspectorOpen=false,onToggleSourceInspector,selectedSourceTab='content',onClearSourceSelection,onPrepareVisualSource,liveFault,observedMissing,onStressLeaf,onRepairFault,sourceSite,sourceDiagnosticsChanged,requestedDojo,acknowledgeDojo,onComponentGraphCreated,onNavigateView,onInspectSourceLeaf,activeView,ownerQueue,onMatrixGraphCommand,onMatrixGraphCheck,onConversationGraph}=props
 const selectedStyleReview=useRef<SelectedSourceReview|null>(null),latestSelectedSourceElement=useRef(selectedSourceElement);latestSelectedSourceElement.current=selectedSourceElement
 const graphReview=useNaturalGraphReview(ownerGraphUser?.uid,matrixGraphRevision)
 const [pendingQuestion,setPendingQuestion]=useState('')
 const [auditProgress,setAuditProgress]=useState<Record<string,LocalGraphAuditProgress['phase']>>({})
 useEffect(()=>{setAuditProgress({})},[ownerGraphUser?.uid])
 useEffect(()=>{if(!ownerGraphUser||!ownerQueue)return;let active=true;const current=()=>active&&auth.currentUser===ownerGraphUser&&ownerGraphUser.emailVerified;const tasks=ownerQueue.nodes.filter(n=>registeredAuditTask(ownerQueue,n.id));for(const t of tasks)void readCompletedGraphAuditReceipt(ownerQueue,t.id,ownerGraphUser.uid,current).then(r=>{if(current())setAuditProgress(old=>{if(r)return {...old,[t.id]:'complete'};if(old[t.id]==='complete'){const next={...old};delete next[t.id];return next}return old})}).catch(()=>{});void import('../privateAdminTaskPlanner').then(async module=>{const m=module;if(!m.readOwnerTaskInputReceipt||!current())return;const greeting=await import('../protectedChatIntent') as unknown as {readGreetingCompletedLeaves?:(user:typeof ownerGraphUser,id:string,current:()=>boolean,signal:AbortSignal)=>Promise<string[]>};for(const t of ownerQueue.nodes.filter(n=>/^task-[a-f0-9-]{36}$/.test(n.id)&&n.historical===null&&m.supportsOwnerTaskInput(n.label))){if(!current())return;const id=t.id+'.1';const r=await m.readOwnerTaskInputReceipt(ownerQueue,ownerGraphUser.uid,t.id,current);const complete=r?.result.requestedOutcome==='conversation-greeting'&&greeting.readGreetingCompletedLeaves?await greeting.readGreetingCompletedLeaves(ownerGraphUser,t.id,current,new AbortController().signal).catch(()=>[]):(r?.result.requestedOutcome==='static-source-label'||r?.result.requestedOutcome==='static-source-style')?await import('../dojoGraphBoundSourceCompileChat').then(m=>m.readStaticTaskCompletedLeaves(ownerGraphUser,ownerQueue,t.id,current)).catch(()=>[]):[];if(current())setAuditProgress(old=>{const next={...old};for(const key of t.children){if(key===id&&r?.result.taskId===t.id&&r.result.leafId===id||complete.includes(key))next[key]='complete';else if(old[key]==='complete')delete next[key]}return next})}}).catch(()=>{});return()=>{active=false}},[ownerGraphUser?.uid,ownerQueue])
 const navPending=useRef<{question:string;view:import('../workspaceRoute').SystemWorkspaceView}|null>(null)
 useEffect(()=>{const n=navPending.current;if(n&&activeView===n.view){navPending.current=null;setRows(old=>[...old,{question:'',reply:'Opened '+n.view+' in the real project workspace.',nodes:[]}])}},[activeView])
 const [leafEvents,setLeafEvents]=useState<SourceLeafEvent[]>([]),[leafCandidate,setLeafCandidate]=useState<LeafCandidate|null>(null),[leafBefore,setLeafBefore]=useState<Record<string,string>>({}),[leafCompile,setLeafCompile]=useState<LeafCompileReceipt|null>(null),[leafRunning,setLeafRunning]=useState(false)
 const [matrixWorking,setMatrixWorking]=useState(false)

 const [moduleGraph,setModuleGraph]=useState<SourceModuleGraph|null>(null)
 const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[rows,setRows]=useState<Row[]>([]),[input,setInput]=useState(''),[busy,setBusy]=useState(false)
 const [auditWorking,setAuditWorking]=useState(false),[nativeWorking,setNativeWorking]=useState(false),[githubWorking,setGithubWorking]=useState(false),[sourceDiagnosticWorking,setSourceDiagnosticWorking]=useState(false),[locatorWorking,setLocatorWorking]=useState(false)
 const composerInput=useRef<HTMLTextAreaElement>(null)

 const [engineering,setEngineering]=useState(false),[deviceState,setDeviceState]=useState<'hidden'|'locked'|'authorized'|'busy'|'unavailable'>('hidden'),[deviceRevision,setDeviceRevision]=useState(0),[deviceMessage,setDeviceMessage]=useState('')
 const loadEngineering=useCallback((path:string,signal:AbortSignal)=>request(getToken,path,undefined,signal),[getToken])
 const unavailable=useCallback(()=>{setFailed(true);setReady(false);setRows([]);setEngineering(false)},[])
 const mode=useRef<AdminManifest['mode']>('fixture')
 const controller=useRef<AbortController|null>(null), mounted=useRef(false),scroll=useRef<HTMLDivElement>(null)
 const composer=useAdminDojoComposer({ownerGraphUser,input,setInput,setBusy,setRows,ready,busy,failed,mounted,selectedSourceElement,activeView,composerInput,send}),{attachment,setAttachmentNotice}=composer
 const {memoryReady,memoryStatus,setMemoryStatus,archiveRef}=useAdminDojoTranscript({ownerGraphUser,getToken,mounted,controller,mode,setReady,setFailed,setBusy,setRows,setModuleGraph,setEngineering,setDeviceState,setDeviceMessage,setLeafCandidate,setLeafBefore,setLeafCompile,rows,request,deviceRequest})
 const moduleReview=useComponentModelChatReview({ownerQueue,user:ownerGraphUser,revision:matrixGraphRevision,graph:moduleGraph,ready:ready&&!failed&&!engineering,busy,candidateReady:Boolean(memoryReady&&sourceSite),mounted,controller,setBusy,append:row=>setRows(old=>[...old,row]),clearInput:()=>setInput(''),setPendingQuestion,sourceSite:sourceSite??undefined,onInspectSourceLeaf,setLeafEvents,setLeafRunning,setLeafCandidate,setLeafBefore,setLeafCompile},onMatrixGraphCommand,async signal=>{const receipt=rows.slice().reverse().find(row=>row.sourceDiagnostics)?.sourceDiagnostics;if(!receipt||signal.aborted||!ownerGraphUser||auth.currentUser!==ownerGraphUser||!ownerGraphUser.emailVerified)throw Error('Current authenticated baseline compiler evidence unavailable; audit source first.');return receipt})
 useEffect(()=>{if(!ownerGraphUser)return;setDeviceState('hidden');if(!runnerConnected)return;let active=true;void deviceRequest('status').then(r=>{if(active)setDeviceState(r.authorized?'authorized':'locked')}).catch(()=>{if(active)setDeviceState('unavailable')});return()=>{active=false}},[ownerGraphUser,runnerConnected])
 useEffect(()=>{if(sourceStatus&&ownerGraphUser)setRows(old=>[...old,{question:'',reply:sourceStatus.message,nodes:[]}])},[sourceStatus?.id,ownerGraphUser?.uid])
 useEffect(()=>{if(scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight},[rows,busy])


 useEffect(()=>{if(ownerGraphUser&&ready&&!failed)onConversationGraph?.(dojoConversationGraph(rows,busy?pendingQuestion:undefined));else onConversationGraph?.(null)},[rows,busy,pendingQuestion,ready,failed,ownerGraphUser?.uid,onConversationGraph])
 const observedFaultRef=useRef('')
 useEffect(()=>{if(!ownerGraphUser)return;if(liveFault&&observedMissing?.includes(liveFault)&&observedFaultRef.current!==liveFault){observedFaultRef.current=liveFault;setRows(old=>[...old,{question:'',reply:'Dojo detected an actual missing rendered source leaf: '+liveFault+'. The dependency graph reports an error. Say “Repair broken leaf”. Published files have not changed.',nodes:[]}])}else if(!liveFault&&observedFaultRef.current&&observedMissing&&!observedMissing.includes(observedFaultRef.current)){const restored=observedFaultRef.current;observedFaultRef.current='';setRows(old=>[...old,{question:'',reply:'The exact rendered leaf '+restored+' is present again. Live owner workspace fault cleared. Source and public release unchanged.',nodes:[]}])}},[ownerGraphUser,liveFault,observedMissing])

 async function deviceRequest(action:'status'|'authorize'|'revoke'){const token=await getToken();const response=await adminFetch('/api/admin/device/'+action,{method:action==='status'?'GET':'POST',headers:{Authorization:'Bearer '+token},cache:'no-store'});if(!response.ok)throw Error('Native Touch ID session not available.');return response.json() as Promise<{authorized:boolean}>}
 async function retryDevice(){setDeviceState('busy');try{const r=await deviceRequest('status');if(mounted.current)setDeviceState(r.authorized?'authorized':'locked')}catch{if(mounted.current)setDeviceState('unavailable')}}
 async function deviceAction(action:'authorize'|'revoke'){setDeviceState('busy');setDeviceMessage('');try{const r=await deviceRequest(action);if(!mounted.current)return;setDeviceState(r.authorized?'authorized':'locked');setDeviceRevision(x=>x+1);window.dispatchEvent(new Event('ourstudio-source-device-changed'));setDeviceMessage(r.authorized?'Touch ID authorized this source session.':'Source session locked.')}catch{if(mounted.current){setDeviceState('locked');setDeviceRevision(x=>x+1);setDeviceMessage('Touch ID authorization was not completed.')}}}
 async function send(text:string,manifestCommand?:Extract<MatrixGraphCommand,{kind:'create-many'}>){
  if(!ready||busy||failed||!text.trim()||manifestCommand&&(!ownerGraphUser||auth.currentUser!==ownerGraphUser||!ownerGraphUser.emailVerified))return
  const displayQuestion=text.trim(),dotMarked=/^\[Dot\]\s+/i.test(displayQuestion);text=dotMarked?displayQuestion.replace(/^\[Dot\]\s+/i,''):displayQuestion;if(!text)return;setPendingQuestion(displayQuestion)
  const moduleRoute=moduleReview.route(text,displayQuestion);if(moduleRoute){await moduleRoute;return}
  const context:AdminDojoDispatchContext={ownerGraphUser,matrixGraphRevision,selectedSourceElement,latestSelectedSourceElement,selectedStyleReview,onMatrixGraphCheck,onMatrixGraphCommand,graphReview,controller,mounted,setInput,setRows,setBusy,setMatrixWorking,onNavigateView,activeView,navPending,moduleGraph,onInspectSourceLeaf,sourceSite,archiveRef,setMemoryStatus,setLeafEvents,setLeafCandidate,setLeafBefore,setLeafCompile,setLeafRunning,onComponentGraphCreated,onStressLeaf,onRepairFault,liveFault,onSourceLabelRequest,setLocatorWorking,setSourceDiagnosticWorking,rows,memoryReady,leafCandidate,sourceStatus,sourceJob,setModuleGraph,sourceDiagnosticsChanged,setGithubWorking,setNativeWorking,getToken,setAuditWorking,setAuditProgress,onSourceImportRequest,request,mode,setFailed,setReady}
  const style=sourceStyleDispatch(context,text,displayQuestion);if(style){if(style instanceof Promise)await style;return}
  const planned=planDispatch(context,text,displayQuestion,manifestCommand);if(planned instanceof Promise){await planned;return}if(planned===null)return;text=planned
  const candidate=candidateDispatch(context,text,displayQuestion);if(candidate){if(candidate instanceof Promise)await candidate;return}
  setInput('');setBusy(true);const c=new AbortController();controller.current=c
  const diagnostics=diagnosticDispatch(context,text,displayQuestion,c);if(diagnostics){if(diagnostics instanceof Promise)await diagnostics;return}
  const audit=auditDispatch(context,text,displayQuestion,c);if(audit){if(audit instanceof Promise)await audit;return}
  await queueDispatch(context,text,displayQuestion,c)
 }
 // Next prompts are drawn from current actual graph evidence and selection.
 // Pills only prefill the shared input; no worker is dispatched until Send.
 const nextPrompts=protectedDojoSuggestions(Boolean(ownerGraphUser),selectedSourceElement,liveFault,moduleGraph,rows)
 const handledDojo=useRef('');useEffect(()=>{if(!requestedDojo||!ready||busy||failed||handledDojo.current===requestedDojo.id)return;handledDojo.current=requestedDojo.id;acknowledgeDojo?.(requestedDojo.id);void send(requestedDojo.prompt)},[requestedDojo,ready,busy,failed])
 const stop=()=>{if(matrixWorking||leafRunning||auditWorking||nativeWorking||githubWorking||sourceDiagnosticWorking||locatorWorking){controller.current?.abort();setMatrixWorking(false);setLeafRunning(false);setAuditWorking(false);setNativeWorking(false);setGithubWorking(false);setSourceDiagnosticWorking(false);setLocatorWorking(false);setBusy(false);setRows(old=>[...old,{question:'',reply:matrixWorking?'Graph draft request stopped; no saved revision is claimed.':nativeWorking?'Local GPU proposal stopped; no completed receipt was reported.':githubWorking?'GitHub audit stopped; no completed receipt was reported.':sourceDiagnosticWorking?'Source diagnostic stopped; no completed receipt was reported.':locatorWorking?'Source lookup stopped. No source changed.':'Graph audit stopped; no completed local receipt was reported.',nodes:[]}])}}
 return <AdminDojoWorkspaceView props={props} state={{deviceState,ready,failed,busy,retryDevice,deviceAction,engineering,setEngineering,scroll,memoryStatus,send,setInput,composerInput,rows,attachment,graphReview,memoryReady,archiveRef,loadEngineering,unavailable,moduleReview,deviceRevision,auditProgress,leafEvents,leafCandidate,leafCompile,leafRunning,moduleGraph,leafBefore,deviceMessage,pendingQuestion,matrixWorking,auditWorking,nativeWorking,githubWorking,sourceDiagnosticWorking,locatorWorking,input,setAttachmentNotice,nextPrompts,composer,stop,setBusy}}/>
}
