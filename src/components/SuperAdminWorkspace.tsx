import {useCallback,useEffect,useState,useRef} from 'react'
import type {User} from 'firebase/auth'
import {AdminDojoChat,checkAdminAccess} from './AdminDojoChat'
import {AdminWorkQueue} from './AdminWorkQueue'
import {ProtectedSystemProject} from './ProtectedSystemProject'
import {AccountSettingsMenu} from './AccountSettingsMenu'
import {localBridgeAvailable,localBridgeConnected,pairLocalAdmin} from '../adminLocalBridge'
import {BrandLogo} from './BrandLogo'
import {ChevronUp,ExternalLink,LockKeyhole,MessageCircle} from 'lucide-react'
import './SuperAdminWorkspace.css'
import {SYSTEM_PROJECT_ID} from '../protectedSystemProject'
import {isSystemGraphLocation,isSystemTodoLocation} from '../workspaceRoute'
/** Same builder shell; a protected scope never receives customer Site state,
 * project mutation callbacks, draft publish controls or customer graph data. */
export function SuperAdminWorkspace({user,getToken,onExit,onSignOut}:{user:User;getToken:()=>Promise<string>;onExit:()=>void;onSignOut:()=>void}){
 const accountRef=useRef<HTMLDivElement>(null),[accountOpen,setAccountOpen]=useState(false),[code,setCode]=useState(''),[pairError,setPairError]=useState(''),[pairBusy,setPairBusy]=useState(false)
 async function connect(){setPairError('');setPairBusy(true);try{await pairLocalAdmin(code.trim());setCode('')}catch(e){setPairError(e instanceof Error?e.message:'Local connection failed.')}finally{setPairBusy(false)}}
 const [view,setView]=useState<'preview'|'dependencies'|'todo'|'source'>(()=>isSystemTodoLocation(window.location)?'todo':isSystemGraphLocation(window.location)?'dependencies':'preview'),[ready,setReady]=useState(false),[failed,setFailed]=useState(false),[deviceRevision,setDeviceRevision]=useState(0),[mobile,setMobile]=useState<'chat'|'preview'>('preview')
 useEffect(()=>{const c=new AbortController();let sequence=0;const check=()=>{if(document.visibilityState==='hidden')return;const request=++sequence;void checkAdminAccess(getToken,c.signal).then(ok=>{if(!c.signal.aborted&&request===sequence){setReady(ok);setFailed(!ok)}})};check();window.addEventListener('ourstudio-local-admin-paired',check);window.addEventListener('focus',check);document.addEventListener('visibilitychange',check);const device=()=>setDeviceRevision(v=>v+1);window.addEventListener('ourstudio-source-device-changed',device);return()=>{c.abort();window.removeEventListener('ourstudio-local-admin-paired',check);window.removeEventListener('focus',check);document.removeEventListener('visibilitychange',check);window.removeEventListener('ourstudio-source-device-changed',device)}},[getToken])
 const unavailable=useCallback(()=>{setReady(false);setFailed(true)},[])
 return <div data-workspace-mode="super-admin" data-system-project={SYSTEM_PROJECT_ID} className="os-super-admin flex h-dvh min-h-0 flex-col overflow-hidden bg-shell text-white">
  <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-3 py-2.5 sm:px-4">
   <div className="flex min-w-0 items-center gap-3"><BrandLogo className="[&>span]:hidden sm:[&>span]:inline"/><span className="text-muted">/</span><span className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium"><LockKeyhole size={13} className="text-muted"/>Super Admin</span></div>
   <AccountSettingsMenu accountRef={accountRef} authUser={user} accountOpen={accountOpen} setAccountOpen={setAccountOpen} cloudStatus="idle" onOpenAccount={()=>{}} onSignIn={()=>{}} onSignOut={onSignOut} getAdminToken={getToken} superAdmin onOpenAdmin={onExit}/>
  </header>
  {failed?<div className="grid flex-1 place-items-center p-4"><div className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-panel p-5 text-sm">
   <h2 className="text-base font-semibold">Connect local runner</h2><p className="text-xs text-muted">Protected source requires an authorized connection.</p>
   {localBridgeAvailable()&&!localBridgeConnected()?<><a className="flex items-center gap-2 text-sm underline underline-offset-4" href="http://127.0.0.1:8795/local-private-admin-pair" target="_blank" rel="noopener noreferrer">Open local pairing code <ExternalLink size={12}/></a><input type="password" aria-label="Local pairing code" placeholder="Pairing code" value={code} onChange={e=>setCode(e.target.value)} autoComplete="off" className="w-full rounded-lg border border-line bg-shell p-3"/><button type="button" disabled={pairBusy||!code.trim()} onClick={()=>void connect()} className="min-h-10 w-full rounded-lg bg-white px-3 text-black disabled:opacity-50">{pairBusy?'Connecting…':'Connect local runner'}</button></>:<p className="text-xs text-muted">Private service authorization is unavailable. No protected data loaded.</p>}{pairError&&<p role="alert" className="text-amber-200">{pairError}</p>}</div></div>:!ready?<div role="status" className="grid flex-1 place-items-center text-sm text-muted">Checking Site Admin access…</div>:
  <main className={`os-studio-workspace os-super-admin-workspace grid min-h-0 flex-1 grid-cols-1 ${mobile==='chat'?'os-studio-chat-open':''}`}>
   <aside className={`os-studio-chat ${mobile==='chat'?'flex':'hidden lg:flex'} min-h-0 min-w-0 flex-col bg-panel lg:border-r lg:border-line`}><AdminDojoChat embedded getToken={getToken} onClose={onExit}/></aside>
   <section aria-label="OurStudio system workspace" className="os-studio-preview flex min-h-0 min-w-0 flex-col bg-shell">
    <div className="os-super-admin-toolbar flex shrink-0 items-center gap-2 border-b border-line bg-panel px-2 py-2 sm:px-4">
     <nav aria-label="OurStudio workspace views" className="flex min-w-0 flex-1 gap-1 overflow-x-auto">{(['preview','dependencies','todo','source'] as const).map(v=><button key={v} type="button" aria-pressed={view===v} onClick={()=>setView(v)} className={`min-h-9 shrink-0 rounded-lg px-3 text-xs font-medium ${view===v?'bg-white/10 text-white':'text-muted hover:bg-white/5 hover:text-white'}`}>{v==='preview'?'Preview':v==='dependencies'?'Dependencies':v==='todo'?'To-do':'Source'}</button>)}</nav>
     <span className="hidden items-center gap-1.5 text-[11px] text-muted sm:flex"><LockKeyhole size={12}/>Protected</span>
    </div>
    <div className="os-super-admin-content relative min-h-0 flex-1 overflow-auto p-3 sm:p-5 lg:p-6">
     {view==='preview'?<div className="flex h-full min-h-[160px] flex-col overflow-hidden rounded-xl border border-line bg-panel">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-3 py-2.5 text-xs"><span className="min-w-0 text-muted">Live OurStudio · Read-only</span><a href="https://ourstudio.world/" target="_blank" rel="noopener noreferrer" className="flex shrink-0 items-center gap-1.5 text-white/80 hover:text-white">Open site <ExternalLink size={12}/></a></div>
      <iframe title="OurStudio live website preview" src="https://ourstudio.world/" sandbox="allow-scripts" referrerPolicy="no-referrer" tabIndex={-1} className="pointer-events-none min-h-0 w-full flex-1 border-0"/>
     </div>:view==='source'?<div className="w-full min-w-0 space-y-3"><p className="text-xs text-muted">Authorize Touch ID in Dojo for protected source access.</p><ProtectedSystemProject key={user.uid+':'+deviceRevision} user={user} showQueue={false} autoOpenSource showUnavailable/></div>:<div className="w-full min-w-0"><AdminWorkQueue getToken={getToken} onUnavailable={unavailable} view={view==='todo'?'todo':'map'} onViewChange={next=>setView(next==='todo'?'todo':'dependencies')} allowTaskForm={false}/></div>}
    </div>
   </section>
   <button type="button" className="os-studio-chat-toggle" aria-expanded={mobile==='chat'} onClick={()=>setMobile(v=>v==='chat'?'preview':'chat')}><MessageCircle size={16}/><span>Dojo</span><ChevronUp size={15} className="os-chat-toggle-caret"/></button>
  </main>}
 </div>
}
