import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {DependencyMapView} from '../src/DependencyMapView'
import {original} from '../src/builderData'
import {cloudFailureFor,currentCloudFailures,runCloudRetry,settleCloudFailure,type CloudFailures} from '../src/cloudSyncRecovery'
import '../src/index.css'
function App(){
 const [failures,setFailures]=useState<CloudFailures>({profile:cloudFailureFor('profile',Error('network offline')),save:cloudFailureFor('save',Error('network offline'),'fixture-a')})
 const [busy,setBusy]=useState(false),[calls,setCalls]=useState(0),[opened,setOpened]=useState('')
 async function retry(){
  setBusy(true);let next=failures
  for(const failure of currentCloudFailures(failures)){
   const result=await runCloudRetry(failure,()=>true,async()=>{if(failure.phase==='save'&&calls===0)throw Error('network unavailable');await new Promise(r=>setTimeout(r,50))})
   if(result.kind==='success')next=settleCloudFailure(next,failure.phase,undefined,'fixture-a')
   else if(result.kind==='failure')next=settleCloudFailure(next,failure.phase,result.failure)
  }
  setFailures(next);setBusy(false);setCalls(n=>n+1)
 }
 const issues=currentCloudFailures(failures)
 return <main className="h-dvh bg-shell text-ink p-3 flex flex-col"><div role="status">Retries {calls} · Account {opened||'closed'}</div><DependencyMapView site={original} accountContext={{signedIn:true,emailVerified:true,providerLabel:'Google',cloudStatus:busy?'syncing':issues.length?'error':'synced',cloudFailureReason:issues.map(f=>f.reason).join(' '),cloudRetryable:issues.some(f=>f.retryable)}} initialFocusNodeId="leaf-account-session" onRetryCloudSync={retry} onOpenAccountView={view=>setOpened(view)} onApplySite={()=>{throw Error('No site changes authorized')}} onInspectElement={()=>{}} onLog={()=>{}}/></main>
}
createRoot(document.getElementById('root')!).render(<App/>)
