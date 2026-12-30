import {AccountRecoveryPanel} from './AccountRecoveryPanel'
import {ProtectedSystemProject} from './ProtectedSystemProject'
import {auth} from '../firebase'
import {AdminWorkQueue} from './AdminWorkQueue'
import {AdminEngineeringGraph} from './AdminEngineeringGraph'
import {PromptAssistActions} from './PromptAssistActions'
import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react'
import {makeAdminManifest,readAdminManifest,type AdminNode,type AdminManifest} from '../adminHealthContract'
type Token=()=>Promise<string>
type Row={question:string;reply:string;nodes:AdminNode[]}
async function request(token:Token,path:string,question?:string,signal?:AbortSignal){
 const value=await token()
 const res=await fetch('/api/admin'+path,{method:question===undefined?'GET':'POST',headers:{Authorization:'Bearer '+value,...(question===undefined?{}:{'Content-Type':'application/json'})},...(question===undefined?{}:{body:JSON.stringify({question})}),cache:'no-store',signal})
 if(!res.ok)throw new Error('Private administration unavailable.')
 return res.json()
}
export async function checkAdminAccess(token:Token,signal?:AbortSignal){try{return (await request(token,'/session',undefined,signal)).authorized===true}catch{return false}}
export function AdminDojoChat({getToken,onClose,initialView='chat'}:{getToken:Token;onClose:()=>void;initialView?:'chat'|'queue'}){
 const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[rows,setRows]=useState<Row[]>([]),[input,setInput]=useState(''),[busy,setBusy]=useState(false)
 const [engineering,setEngineering]=useState(false),[queue,setQueue]=useState(initialView==='queue')
 const loadEngineering=useCallback((path:string,signal:AbortSignal)=>request(getToken,path,undefined,signal),[getToken])
 const unavailable=useCallback(()=>{setFailed(true);setReady(false);setRows([]);setEngineering(false);setQueue(false)},[])
 const mode=useRef<AdminManifest['mode']>('fixture')
 const controller=useRef<AbortController|null>(null), mounted=useRef(false),scroll=useRef<HTMLDivElement>(null)
 useEffect(()=>{mounted.current=true;setReady(false);setFailed(false);setRows([]);setEngineering(false);setQueue(initialView==='queue');const c=new AbortController();controller.current=c
  void request(getToken,'/graph',undefined,c.signal).then(raw=>{if(c.signal.aborted)return;const m=readAdminManifest(raw);if(!m)throw Error();mode.current=m.mode;setReady(true);setRows([{question:'',reply:m.mode==='fixture'?'Local test evidence only. Ask me about platform status.':'Ask me about OurStudio platform status.',nodes:[]}])}).catch(()=>{if(!c.signal.aborted){setFailed(true);setRows([])}})
  return()=>{mounted.current=false;controller.current?.abort()}
 },[getToken,initialView])
 useEffect(()=>{if(scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight},[rows,busy])
 async function send(text:string){
  if(!ready||busy||failed||!text.trim())return
  setInput('');setBusy(true);const c=new AbortController();controller.current=c
  try{const result=await request(getToken,'/chat',text.trim(),c.signal)
   if(c.signal.aborted||!mounted.current)return
   if(typeof result.reply!=='string'||result.reply.length>1000||!Array.isArray(result.nodes))throw Error()
   // Server response is allowlisted; client never renders custom HTML or arbitrary link targets.
   const ids=new Set(result.nodes.map((n:unknown)=>n&&typeof n==='object'&&'id' in n?n.id:null))
   const nodes=makeAdminManifest(result.nodes,mode.current).nodes.filter(n=>ids.has(n.id))
   setRows(old=>[...old,{question:text.trim(),reply:result.reply,nodes}])
  }catch{if(mounted.current&&!c.signal.aborted){setFailed(true);setReady(false);setRows([])}}
  finally{if(mounted.current&&!c.signal.aborted)setBusy(false)}
 }
 return <div role="dialog" aria-modal="true" aria-label="Private Dojo" className="fixed inset-0 z-[100] bg-black text-white" style={{display:'flex',flexDirection:'column',width:'100%',height:'100dvh',background:'#111112',color:'#fff'}}>
  <header className="border-b border-white/10 px-4 py-3" style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'16px',borderBottom:'1px solid #333'}}><div><strong>Dojo</strong><p style={{fontSize:12,margin:0,color:'#aaa'}}>Private platform administration</p></div><div className="flex flex-wrap justify-end gap-1">{ready&&!failed&&<button type="button" disabled={busy} onClick={()=>{setQueue(false);setEngineering(v=>!v)}} className="min-h-10 rounded-md px-2 text-xs text-muted hover:bg-white/10 focus-visible:outline focus-visible:outline-white">{engineering?"Conversation":"Engineering map"}</button>}{ready&&!failed&&<button type="button" disabled={busy} onClick={()=>{setEngineering(false);setQueue(v=>!v)}} className="min-h-10 rounded-md px-2 text-xs text-muted hover:bg-white/10">{queue?"Conversation":"Dependency queue"}</button>}<button type="button" onClick={onClose} aria-label="Close private Dojo" className="rounded border border-white/20 px-3 py-2">Close</button></div></header>
  <main ref={scroll} aria-label="Private conversation" style={{flex:'1 1 auto',minHeight:0,overflowY:'auto',width:'100%',maxWidth:760,margin:'0 auto',padding:16,boxSizing:'border-box'}}>
   {ready&&!failed&&auth.currentUser&&<AccountRecoveryPanel key={auth.currentUser.uid} user={auth.currentUser}/>}
   {failed?<p role="alert">Private administration is unavailable. No platform information was retained.</p>:!ready?<p role="status">Checking authorized platform access…</p>:queue?<AdminWorkQueue getToken={getToken} onUnavailable={unavailable}/>:engineering?<AdminEngineeringGraph load={loadEngineering} onUnavailable={unavailable}/>:rows.map((row,i)=><div key={i} style={{marginBottom:20}}>{row.question&&<p style={{marginLeft:'auto',maxWidth:'85%',width:'fit-content',background:'#29292b',borderRadius:16,padding:'12px 14px',overflowWrap:'anywhere'}}>{row.question}</p>}<p style={{lineHeight:1.5}}>{row.reply}</p>{row.nodes.length>0&&<details><summary>Platform evidence ({row.nodes.length})</summary><ul style={{listStyle:'none',padding:0}}>{row.nodes.map(n=><li key={n.id} style={{padding:'8px 0',borderBottom:'1px solid #333',overflowWrap:'anywhere'}}><strong>{n.label}</strong> · {n.status}<br/><small>Dependencies: {n.dependsOn.join(', ')||'none'}</small>{n.receipt&&<details><summary>Receipt reference</summary><code>{n.receipt}</code></details>}</li>)}</ul></details>}</div>)}
   {ready&&!failed&&!engineering&&!queue&&auth.currentUser?.emailVerified&&<ProtectedSystemProject key={auth.currentUser.uid} user={auth.currentUser}/>}
   {busy&&<p role="status">Reading platform evidence…</p>}
  </main>
  {!engineering&&!queue&&<form onSubmit={(e:FormEvent)=>{e.preventDefault();void send(input)}} style={{width:'100%',maxWidth:760,margin:'0 auto',boxSizing:'border-box',padding:16,display:'flex',flexDirection:'column',gap:8}}>
   {ready&&!failed&&<div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{['Platform status','Compiler status','Release status','Hosting status'].map(q=><button type="button" key={q} disabled={busy} onClick={()=>void send(q)} className="rounded-full border border-white/20 px-3 py-1 text-xs">{q}</button>)}</div>}
   <div style={{display:'flex',gap:8,minWidth:0}}><input aria-label="Ask Dojo" maxLength={256} value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask about platform health…" disabled={!ready||busy||failed} style={{minWidth:0,flex:1,padding:12,border:'1px solid #444',borderRadius:12,background:'#1c1c1f',color:'#fff'}}/><PromptAssistActions draft={input}/><button type="submit" disabled={!input.trim()||!ready||busy||failed} className="rounded-xl bg-white px-4 text-black disabled:opacity-40">Send</button></div>
  </form>}
 </div>
}
