import {useOwnerSourceJob} from './useOwnerSourceJob'
import {useCallback,useEffect,useState} from 'react'
import type {User} from 'firebase/auth'
import type {SourceLabelRequest} from './dojoSourceLabelRequest'
import type {BrowserSourceStatus} from './components/BrowserSystemSource'
import type {ProtectedHeaderProject} from './components/BuilderHeader'
import type {SitePage} from './builderData'
import {SYSTEM_PROJECT_ID} from './protectedSystemProject'
import {isSystemGraphLocation,systemWorkspaceView,systemWorkspaceHref,type SystemWorkspaceView} from './workspaceRoute'
export const systemEditorIdentity:ProtectedHeaderProject={id:SYSTEM_PROJECT_ID,name:'OurStudio',protected:true}
export const systemEditorPages:SitePage[]=[{id:'home',name:'Home',slug:'home',sections:[]}]
/** Scope data and actions only; the ordinary Admin editor renders everything. */
export function useSystemEditorScope(user:User|null){
 const [owner,setOwner]=useState<string|null>(null),[failed,setFailed]=useState(false),[retry,setRetry]=useState(0),[view,setView]=useState<SystemWorkspaceView>(()=>systemWorkspaceView(window.location)??'preview'),[publishRequested,setPublishRequested]=useState(false),[request,setRequest]=useState<SourceLabelRequest|undefined>(),[expectedRevision,setExpectedRevision]=useState<string|undefined>(),[importRequest,setImportRequest]=useState<string|undefined>(),[sourceStatus,setSourceStatus]=useState<BrowserSourceStatus|undefined>()
 useEffect(()=>{setOwner(null);setFailed(false);setRequest(undefined);setExpectedRevision(undefined);setImportRequest(undefined);setSourceStatus(undefined);setPublishRequested(false);setView(systemWorkspaceView(window.location)??'preview');if(!user)return
 let active=true,seq=0;const check=()=>{if(document.visibilityState==='hidden')return;const n=++seq;void import('./firebaseOwnerAdminGraph').then(m=>m.checkOwnerAdminGraphAccess(user)).then(ok=>{if(active&&n===seq){setOwner(ok?user.uid:null);setFailed(!ok)}}).catch(()=>{if(active&&n===seq){setOwner(null);setFailed(true)}})};check();window.addEventListener('focus',check);document.addEventListener('visibilitychange',check);return()=>{active=false;window.removeEventListener('focus',check);document.removeEventListener('visibilitychange',check)}},[user,retry])
 const ready=Boolean(user&&owner===user.uid)
 const sourceJob=useOwnerSourceJob(ready?user:null)
 function navigate(next:SystemWorkspaceView){setPublishRequested(false);setView(next);if(isSystemGraphLocation(window.location)){const href=systemWorkspaceHref(next);if(window.location.pathname+window.location.search!==href)window.history.replaceState(window.history.state,'',href)}}
 const unavailable=useCallback(()=>{setOwner(null);setFailed(true)},[])
 return {ready,failed,sourceJob,view,publishRequested,request,expectedRevision,importRequest,sourceStatus,navigate,retry:()=>setRetry(v=>v+1),unavailable,openPublish:()=>{if(ready){navigate('source');setPublishRequested(true)}},prepare:(r:SourceLabelRequest,revision?:string)=>{if(ready){setImportRequest(undefined);setExpectedRevision(revision);setRequest(r);navigate('source')}},prepareImport:(path:string)=>{if(ready){setRequest(undefined);setExpectedRevision(undefined);setSourceStatus(undefined);setImportRequest(path);navigate('source')}},sourceResult:(status:BrowserSourceStatus)=>{setSourceStatus(status);setRequest(undefined);setExpectedRevision(undefined)}}
}
