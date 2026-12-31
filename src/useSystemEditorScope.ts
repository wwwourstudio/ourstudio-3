import {useOwnerSourceJob} from './useOwnerSourceJob'
import {useCallback,useEffect,useState} from 'react'
import type {User} from 'firebase/auth'
import type {SourceLabelRequest} from './dojoSourceLabelRequest'
import type {BrowserSourceStatus} from './components/BrowserSystemSource'
import type {ProtectedHeaderProject} from './components/BuilderHeader'
import type {SitePage} from './builderData'
import type {DepNode} from './dependencyMap'
import {sourceProjectElement,type SourceProjectElement} from './sourceProjectGraph'
import {SYSTEM_PROJECT_ID} from './protectedSystemProject'
import {isSystemGraphLocation,systemWorkspaceView,systemWorkspaceHref,type SystemWorkspaceView} from './workspaceRoute'
export const systemEditorIdentity:ProtectedHeaderProject={id:SYSTEM_PROJECT_ID,name:'OurStudio',protected:true}
export const systemEditorPages:SitePage[]=[{id:'home',name:'Home',slug:'home',sections:[]}]
/** Scope data and actions only; the ordinary Admin editor renders everything. */
export function useSystemEditorScope(user:User|null){
 const [visualEditing,setVisualEditing]=useState(false),[selectedElement,setSelectedElement]=useState(''),[renderedGraph,setRenderedGraph]=useState<{root:DepNode;elements:SourceProjectElement[];missingBindings:string[]}|null>(null),[faultElement,setFaultElement]=useState('')
 const [owner,setOwner]=useState<string|null>(null),[failed,setFailed]=useState(false),[retry,setRetry]=useState(0),[view,setView]=useState<SystemWorkspaceView>(()=>systemWorkspaceView(window.location)??'preview'),[publishRequested,setPublishRequested]=useState(false),[request,setRequest]=useState<SourceLabelRequest|undefined>(),[expectedRevision,setExpectedRevision]=useState<string|undefined>(),[importRequest,setImportRequest]=useState<string|undefined>(),[sourceStatus,setSourceStatus]=useState<BrowserSourceStatus|undefined>()
 useEffect(()=>{setOwner(null);setFailed(false);setVisualEditing(false);setSelectedElement('');setRenderedGraph(null);setFaultElement('');setRequest(undefined);setExpectedRevision(undefined);setImportRequest(undefined);setSourceStatus(undefined);setPublishRequested(false);setView(systemWorkspaceView(window.location)??'preview');if(!user)return
 let active=true,seq=0;const check=()=>{if(document.visibilityState==='hidden')return;const n=++seq;void import('./firebaseOwnerAdminGraph').then(m=>m.checkOwnerAdminGraphAccess(user)).then(ok=>{if(active&&n===seq){setOwner(ok?user.uid:null);setFailed(!ok)}}).catch(()=>{if(active&&n===seq){setOwner(null);setFailed(true)}})};check();window.addEventListener('focus',check);document.addEventListener('visibilitychange',check);return()=>{active=false;window.removeEventListener('focus',check);document.removeEventListener('visibilitychange',check)}},[user,retry])
 const ready=Boolean(user&&owner===user.uid)
 const sourceJob=useOwnerSourceJob(ready?user:null)
 useEffect(()=>{if(!ready||renderedGraph)return;let active=true;void import('./components/SourceProjectCanvas').then(m=>{if(active)setRenderedGraph(m.compileSourceProjectDocument(false,'').graph)}).catch(()=>{});return()=>{active=false}},[ready,renderedGraph])

 function navigate(next:SystemWorkspaceView){setPublishRequested(false);setView(next);if(isSystemGraphLocation(window.location)){const href=systemWorkspaceHref(next);if(window.location.pathname+window.location.search!==href)window.history.replaceState(window.history.state,'',href)}}
 const unavailable=useCallback(()=>{setOwner(null);setFailed(true)},[])
 return {ready,failed,visualEditing,selectedElement,renderedGraph,setRenderedGraph,faultElement,stressLeaf:()=>{const e=sourceProjectElement(selectedElement);if(!ready||faultElement||!e?.value||e.children?.length)return false;setFaultElement(e.id);navigate('preview');return true},repairFault:()=>{if(!ready||!faultElement)return false;setFaultElement('');navigate('preview');return true},selectElement:setSelectedElement,toggleVisualEdit:()=>{if(!ready)return;if(view!=='preview'){navigate('preview');setVisualEditing(true)}else{setVisualEditing(v=>!v);setSelectedElement('')}},inspectElement:(id:string)=>{if(ready){navigate('preview');setSelectedElement(id);setVisualEditing(true)}},sourceJob,view,publishRequested,request,expectedRevision,importRequest,sourceStatus,navigate,retry:()=>setRetry(v=>v+1),unavailable,openPublish:()=>{if(ready){navigate('source');setPublishRequested(true)}},prepare:(r:SourceLabelRequest,revision?:string)=>{if(ready){setImportRequest(undefined);setExpectedRevision(revision);setRequest(r);navigate('source')}},prepareImport:(path:string)=>{if(ready){setRequest(undefined);setExpectedRevision(undefined);setSourceStatus(undefined);setImportRequest(path);navigate('source')}},sourceResult:(status:BrowserSourceStatus)=>{setSourceStatus(status);setRequest(undefined);setExpectedRevision(undefined)}}
}
