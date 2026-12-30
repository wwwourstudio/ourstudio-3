import {AccountRecoveryPanel} from './AccountRecoveryPanel'
import {adminFetch} from '../adminLocalBridge'
import {ProtectedSystemProject} from './ProtectedSystemProject'
import {auth} from '../firebase'
import {AdminEngineeringGraph} from './AdminEngineeringGraph'
import {PromptAssistActions} from './PromptAssistActions'
import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react'
import {makeAdminManifest,readAdminManifest,type AdminNode,type AdminManifest} from '../adminHealthContract'
type Token=()=>Promise<string>
type Row={question:string;reply:string;nodes:AdminNode[]}
async function request(token:Token,path:string,question?:string,signal?:AbortSignal){
 const value=await token()
 const res=await adminFetch('/api/admin'+path,{method:question===undefined?'GET':'POST',headers:{Authorization:'Bearer '+value,...(question===undefined?{}:{'Content-Type':'application/json'})},...(question===undefined?{}:{body:JSON.stringify({question})}),cache:'no-store',signal})
 if(!res.ok)throw new Error('Private administration unavailable.')
 return res.json()
}
export async function checkAdminAccess(token:Token,signal?:AbortSignal){try{return (await request(token,'/session',undefined,signal)).authorized===true}catch{return false}}
export function AdminDojoChat({getToken,onClose,embedded=false}:{getToken:Token;onClose:()=>void;embedded?:boolean}){
 const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[rows,setRows]=useState<Row[]>([]),[input,setInput]=useState(''),[busy,setBusy]=useState(false)
 const [engineering,setEngineering]=useState(false),[deviceState,setDeviceState]=useState<'hidden'|'locked'|'authorized'|'busy'>('hidden'),[deviceRevision,setDeviceRevision]=useState(0),[deviceMessage,setDeviceMessage]=useState('')
 const loadEngineering=useCallback((path:string,signal:AbortSignal)=>request(getToken,path,undefined,signal),[getToken])
 const unavailable=useCallback(()=>{setFailed(true);setReady(false);setRows([]);setEngineering(false)},[])
 const mode=useRef<AdminManifest['mode']>('fixture')
 const controller=useRef<AbortController|null>(null), mounted=useRef(false),scroll=useRef<HTMLDivElement>(null)
 useEffect(()=>{mounted.current=true;setReady(false);setFailed(false);setRows([]);setEngineering(false);setDeviceState('hidden');setDeviceMessage('');const c=new AbortController();controller.current=c
  void request(getToken,'/graph',undefined,c.signal).then(raw=>{if(c.signal.aborted)return;const m=readAdminManifest(raw);if(!m)throw Error();mode.current=m.mode;setReady(true);void deviceRequest('status').then(r=>{if(!c.signal.aborted)setDeviceState(r.authorized?'authorized':'locked')}).catch(()=>{});setRows([{question:'',reply:m.mode==='fixture'?'Local test evidence only. Ask me about platform status.':'Ask about OurStudio or add an improvement to its dependency graph.',nodes:[]}])}).catch(()=>{if(!c.signal.aborted){setFailed(true);setRows([])}})
  return()=>{mounted.current=false;controller.current?.abort()}
 },[getToken])
 useEffect(()=>{if(scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight},[rows,busy])
 async function deviceRequest(action:'status'|'authorize'|'revoke'){const token=await getToken();const response=await adminFetch('/api/admin/device/'+action,{method:action==='status'?'GET':'POST',headers:{Authorization:'Bearer '+token},cache:'no-store'});if(!response.ok)throw Error('Native Touch ID session not available.');return response.json() as Promise<{authorized:boolean}>}
 async function deviceAction(action:'authorize'|'revoke'){setDeviceState('busy');setDeviceMessage('');try{const r=await deviceRequest(action);if(!mounted.current)return;setDeviceState(r.authorized?'authorized':'locked');setDeviceRevision(x=>x+1);window.dispatchEvent(new Event('ourstudio-source-device-changed'));setDeviceMessage(r.authorized?'Touch ID authorized this source session.':'Source session locked.')}catch{if(mounted.current){setDeviceState('locked');setDeviceRevision(x=>x+1);setDeviceMessage('Touch ID authorization was not completed.')}}}
 async function send(text:string){
  if(!ready||busy||failed||!text.trim())return
  setInput('');setBusy(true);const c=new AbortController();controller.current=c
  try{const result=await request(getToken,'/chat',text.trim(),c.signal)
   if(c.signal.aborted||!mounted.current)return
   if(typeof result.reply!=='string'||result.reply.length>1000||!Array.isArray(result.nodes))throw Error()
   // Server response is allowlisted; client never renders custom HTML or arbitrary link targets.
   const ids=new Set(result.nodes.map((n:unknown)=>n&&typeof n==='object'&&'id' in n?n.id:null))
   const nodes=makeAdminManifest(result.nodes,mode.current).nodes.filter(n=>ids.has(n.id))
   setRows(old=>[...old,{question:text.trim(),reply:result.reply,nodes}]);if(result.queueChanged===true)window.dispatchEvent(new Event('ourstudio-private-queue-changed'))
  }catch{if(mounted.current&&!c.signal.aborted){setFailed(true);setReady(false);setRows([])}}
  finally{if(mounted.current&&!c.signal.aborted)setBusy(false)}
 }
 return <div role={embedded?undefined:"dialog"} aria-modal={embedded?undefined:true} aria-label="Private Dojo" className={embedded?"flex h-full min-h-0 flex-1 flex-col bg-panel text-white":"fixed inset-0 z-[100] bg-black text-white"} style={{display:'flex',flexDirection:'column',width:'100%',height:embedded?'100%':'100dvh',background:'#111112',color:'#fff'}}>
  <header className="border-b border-white/10 px-4 py-3" style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'16px',borderBottom:'1px solid #333'}}><div><strong>Dojo</strong><p style={{fontSize:12,margin:0,color:'#aaa'}}>Super Admin · OurStudio</p></div><div className="flex flex-wrap justify-end gap-1">{ready&&!failed&&deviceState!=='hidden'&&<button type="button" disabled={deviceState==='busy'} onClick={()=>void deviceAction(deviceState==='authorized'?'revoke':'authorize')} className="min-h-10 rounded-md px-2 text-xs text-muted hover:bg-white/10">{deviceState==='busy'?'Waiting for Touch ID…':deviceState==='authorized'?'Lock source':'Authorize Touch ID'}</button>}{ready&&!failed&&<button type="button" disabled={busy} onClick={()=>setEngineering(v=>!v)} className="min-h-10 rounded-md px-2 text-xs text-muted hover:bg-white/10 focus-visible:outline focus-visible:outline-white">{engineering?"Conversation":"Engineering map"}</button>}{!embedded&&<button type="button" onClick={onClose} aria-label="Close private Dojo" className="rounded border border-white/20 px-3 py-2">Websites</button>}</div></header>
  <main ref={scroll} aria-label="Private conversation" style={{flex:'1 1 auto',minHeight:0,overflowY:'auto',width:'100%',maxWidth:760,margin:'0 auto',padding:16,boxSizing:'border-box'}}>
   {ready&&!failed&&auth.currentUser&&<AccountRecoveryPanel key={auth.currentUser.uid} user={auth.currentUser}/>}
   {failed?<p role="alert">Private administration is unavailable. No platform information was retained.</p>:!ready?<p role="status">Checking authorized platform access…</p>:engineering?<AdminEngineeringGraph load={loadEngineering} onUnavailable={unavailable}/>:rows.map((row,i)=><div key={i} style={{marginBottom:20}}>{row.question&&<p style={{marginLeft:'auto',maxWidth:'85%',width:'fit-content',background:'#29292b',borderRadius:16,padding:'12px 14px',overflowWrap:'anywhere'}}>{row.question}</p>}<p style={{lineHeight:1.5}}>{row.reply}</p>{row.nodes.length>0&&<details><summary>Platform evidence ({row.nodes.length})</summary><ul style={{listStyle:'none',padding:0}}>{row.nodes.map(n=><li key={n.id} style={{padding:'8px 0',borderBottom:'1px solid #333',overflowWrap:'anywhere'}}><strong>{n.label}</strong> · {n.status}<br/><small>Dependencies: {n.dependsOn.join(', ')||'none'}</small>{n.receipt&&<details><summary>Receipt reference</summary><code>{n.receipt}</code></details>}</li>)}</ul></details>}</div>)}
   {!embedded&&ready&&!failed&&!engineering&&auth.currentUser?.emailVerified&&<ProtectedSystemProject key={auth.currentUser.uid+':'+deviceRevision} user={auth.currentUser} autoOpenQueue/>}
   {deviceMessage&&<p role="status">{deviceMessage}</p>}{busy&&<p role="status">Reading platform evidence…</p>}
  </main>
  {!engineering&&<form onSubmit={(e:FormEvent)=>{e.preventDefault();void send(input)}} style={{width:'100%',maxWidth:760,margin:'0 auto',boxSizing:'border-box',padding:16,display:'flex',flexDirection:'column',gap:8}}>
   {ready&&!failed&&<div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{['Platform status','Compiler status','Release status','Hosting status'].map(q=><button type="button" key={q} disabled={busy} onClick={()=>void send(q)} className="rounded-full border border-white/20 px-3 py-1 text-xs">{q}</button>)}</div>}
   <div style={{display:'flex',gap:8,minWidth:0}}><input aria-label="Ask Dojo" maxLength={256} value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask Dojo about OurStudio or add an improvement…" disabled={!ready||busy||failed} style={{minWidth:0,flex:1,padding:12,border:'1px solid #444',borderRadius:12,background:'#1c1c1f',color:'#fff'}}/><PromptAssistActions draft={input}/><button type="submit" disabled={!input.trim()||!ready||busy||failed} className="rounded-xl bg-white px-4 text-black disabled:opacity-40">Send</button></div>
  </form>}
 </div>
}
