import {useEffect,useRef,useState} from 'react'
import type {ProjectRecord} from '../projectStorage'
import {projectDisplayName} from '../projectDisplayName'
import type {Site} from '../builderData'
import {initializeProjectBaseline} from './initialize'
import {type SavedSiteDescriptor} from './site-operation-contract'
import {adoptReviewedSiteCandidate} from './site-adoption'
import type {SiteAdoptionPort} from './site-adoption-contract'
import {handleProjectSiteOperation} from './site-operation-chat'
import {admitSiteOperationReview,proposeSiteOperationReview,type SiteOperationReview} from './site-operation-review'
import type {User} from 'firebase/auth'
import type {openVerifiedCloudProjectGraph} from './cloud-owner'
import {admitProjectGraphReview,parseProjectGraphRequest,proposeProjectGraphPlan,type ProjectGraphReview} from './plan'
type Store=Awaited<ReturnType<typeof openVerifiedCloudProjectGraph>>
type OpenStore=typeof openVerifiedCloudProjectGraph
type Snapshot=Awaited<ReturnType<Store['read']>>
type Turn={id:string;prompt?:string;reply:string;speaker:'Dojo'|'Neo'}
type Scope={user:User|null;projectId:string;projectName:string;allowed:boolean;currentProjectId:()=>string|null;blueprintSite?:Site;savedSite?:SavedSiteDescriptor;adoptionPort?:SiteAdoptionPort;versions?:readonly import('../builderData').Version[]}
const unavailable='Planned workflows require this exact verified existing cloud-owned project. Guest, unsynced local and review-server projects are not connected to this graph store. Your existing site map is unchanged.'
const openCloud:OpenStore=async(...args)=>(await import('./cloud-owner')).openVerifiedCloudProjectGraph(...args)
export function useProjectGraphWorkspace(scope:Scope,openStore:OpenStore=openCloud){
 const key=JSON.stringify([scope.user?.uid??null,scope.projectId,scope.allowed]),scopeRef=useRef({key,scope});scopeRef.current={key,scope}
 const live=useRef<{key:string;store:Store}|null>(null),opening=useRef<{key:string;promise:Promise<Store>}|null>(null),review=useRef<{key:string;review:ProjectGraphReview}|null>(null),siteReview=useRef<{key:string;review:SiteOperationReview}|null>(null),request=useRef<{key:string;controller:AbortController;siteVersion?:SavedSiteDescriptor['version']}|null>(null)
 const [snapshot,setSnapshot]=useState<{key:string;value:Snapshot}|null>(null),[status,setStatus]=useState<{key:string;message:string}|null>(null),[turns,setTurns]=useState<{key:string;items:Turn[]}>({key,items:[]}),[busy,setBusy]=useState<string|null>(null)
 const still=(k:string)=>scopeRef.current.key===k&&scopeRef.current.scope.currentProjectId()===scopeRef.current.scope.projectId
 const permitted=(k:string)=>still(k)&&scopeRef.current.scope.allowed&&!!scopeRef.current.scope.user
 function append(k:string,reply:string,speaker:'Dojo'|'Neo'='Dojo',prompt?:string){if(still(k))setTurns(prev=>({key:k,items:[...(prev.key===k?prev.items:[]),{id:crypto.randomUUID(),prompt,reply,speaker}].slice(-50)}))}
 useEffect(()=>{
  setSnapshot(null);setStatus(null);setTurns({key,items:[]});setBusy(null)
  return ()=>{if(request.current?.key===key){request.current.controller.abort();request.current=null}if(review.current?.key===key)review.current=null;if(siteReview.current?.key===key)siteReview.current=null;if(live.current?.key===key){live.current.store.close();live.current=null}if(opening.current?.key===key)opening.current=null}
 },[key])
 useEffect(()=>{const pending=request.current;if(pending?.key===key&&pending.siteVersion&&pending.siteVersion!==scope.savedSite?.version)pending.controller.abort()},[key,scope.savedSite?.version])
 async function ensureStore(k:string){
  if(!permitted(k))throw Error(unavailable)
  if(live.current?.key===k)return live.current.store
  if(opening.current?.key===k)return opening.current.promise
  const {user,projectId}=scopeRef.current.scope
  const promise=(async()=>{
   const store=await openStore(user!,projectId,()=>permitted(k)?projectId:null)
   if(!permitted(k)){store.close();throw Error('Active project changed. Reopen its graph.')}
   try{let value=await store.read();if(!permitted(k))throw Error('Active project changed. Reopen its graph.')
   const initialized=await initializeProjectBaseline(store,value,scopeRef.current.scope.blueprintSite,()=>permitted(k),id=>{setStatus({key:k,message:'Neo is creating the nine scoped planned site cards.'});append(k,'Observed site blueprint Neo worker start · '+id,'Neo')})
   value=initialized.value
   if(initialized.initialized)append(k,'Initialized nine site cards with '+value.draft.records.length+' planned records. Encrypted revision '+value.draft.revision+' read back. No executable source, site or provider changed.')
   live.current={key:k,store};setSnapshot({key:k,value});setStatus({key:k,message:'Encrypted owner-local planned workflow graph · revision '+value.draft.revision});return store}catch(error){store.close();throw error}
  })()
  opening.current={key:k,promise}
  try{return await promise}finally{if(opening.current?.promise===promise)opening.current=null}
 }
 async function open(){
  if(!permitted(key)){setStatus({key,message:unavailable});return false}
  setStatus({key,message:'Verifying exact project ownership…'})
  try{const store=await ensureStore(key),value=await store.read();if(!permitted(key))return false;setSnapshot({key,value});setStatus({key,message:'Encrypted owner-local planned workflow graph · revision '+value.draft.revision});return true}catch(error){if(still(key))setStatus({key,message:error instanceof Error?error.message:unavailable});return false}
 }
 async function handlePrompt(text:string){
  const parsed=parseProjectGraphRequest(text);if(!parsed)return false
  if(!permitted(key)){append(key,unavailable,'Dojo',text);return true}
  if(request.current?.key===key){append(key,'Wait for the current project graph request.','Dojo',text);return true}
  const controller=new AbortController();request.current={key,controller,...(parsed.kind==='site-operation-run'||parsed.kind==='site-operation-approve'||parsed.kind==='site-operation-adopt'?{siteVersion:scopeRef.current.scope.savedSite?.version}:{})};setBusy(key)
  const current=()=>permitted(key)&&!controller.signal.aborted
  append(key,parsed.kind==='natural-approve'||parsed.kind==='site-operation-approve'?'Checking the exact reviewed project graph operation.':'Reviewing authorized local graph requirements. No graph changed.','Dojo',text)
  const hidden=()=>{if(document.visibilityState!=='visible')controller.abort()};document.addEventListener('visibilitychange',hidden)
  try{
   const store=await ensureStore(key);if(!current())return true
   const value=await store.read();if(!current())return true;setSnapshot({key,value})
   if(parsed.kind==='site-operation-adopt'){
    review.current=null;siteReview.current=null
    const {savedSite:selected,adoptionPort,user}=scopeRef.current.scope
    if(!selected||!adoptionPort||!user)throw Error('Exact current editor adoption is unavailable. No draft changed.')
    const output=await adoptReviewedSiteCandidate(store,parsed.digest,user.uid,selected,adoptionPort,current,controller.signal,saved=>{setSnapshot({key,value:saved});setStatus({key,message:'Encrypted adoption authorization · revision '+saved.draft.revision})})
    if(still(key))append(key,'Adopted exact verified '+(output.receipt.kind==='neo-site-color-adoption-authorized'?'color':output.receipt.kind==='neo-site-text-style-adoption-authorized'?'text style':output.receipt.kind==='neo-site-structure-adoption-authorized'?'structure':'blog feature')+' in local draft V'+(output.result.index+1)+' · authorization '+output.receipt.receiptDigest+'. Actual editor version read back. No publication; ordinary private sync remains separate.')
    if(live.current?.key===key){live.current.store.close();live.current=null}
    return true
   }
   if(parsed.kind==='site-operation-plan'||parsed.kind==='site-operation-plan-style'||parsed.kind==='site-operation-plan-structure'||parsed.kind==='site-operation-plan-blog'||parsed.kind==='site-operation-approve'){
    review.current=null
    const pending=siteReview.current?.key===key?siteReview.current.review:null;siteReview.current=null
    const selected=scopeRef.current.scope.savedSite,same=()=>current()&&scopeRef.current.scope.savedSite?.index===selected?.index&&scopeRef.current.scope.savedSite?.version===selected?.version
    if(!selected)throw Error('No exact saved site descriptor. Open a verified cloud-owned site.')
    if(parsed.kind==='site-operation-plan'||parsed.kind==='site-operation-plan-style'||parsed.kind==='site-operation-plan-structure'||parsed.kind==='site-operation-plan-blog'){
     const proposed=await proposeSiteOperationReview(parsed,store,value.draft,selected,same,scopeRef.current.scope.projectName)
     if(same()){if(proposed.review)siteReview.current={key,review:proposed.review};append(key,proposed.message)}return true
    }
    const input=await admitSiteOperationReview(pending,value.draft,parsed.digest,store,selected,same)
    if(same())await handleProjectSiteOperation({kind:'site-operation-run',input},store,selected,same,controller.signal,(message,speaker)=>append(key,message,speaker),saved=>{setSnapshot({key,value:saved});setStatus({key,message:'Encrypted owner-local graph · revision '+saved.draft.revision})})
    return true
   }
   siteReview.current=null
   if(parsed.kind==='site-operation-invalid'||parsed.kind==='site-operation-list'||parsed.kind==='site-operation-run'){
    review.current=null
    const selected=scopeRef.current.scope.savedSite,same=()=>current()&&scopeRef.current.scope.savedSite?.index===selected?.index&&scopeRef.current.scope.savedSite?.version===selected?.version
    await handleProjectSiteOperation(parsed,store,selected,same,controller.signal,(message,speaker)=>append(key,message,speaker),saved=>{setSnapshot({key,value:saved});setStatus({key,message:'Encrypted owner-local graph · revision '+saved.draft.revision})})
    return true
   }
   if(parsed.kind==='natural-help'){review.current=null;append(key,'Use Plan a workflow for Booking under Project graph, or specify its input, output and check. Approve the exact review digest to save a planned record.');return true}
   if(parsed.kind==='natural-plan'){
    review.current=null;const proposed=await proposeProjectGraphPlan(value.draft,scopeRef.current.scope.projectName,parsed.intent);if(!current())return true
    if(proposed.review)review.current={key,review:proposed.review};append(key,proposed.message);return true
   }
   const admitted=await admitProjectGraphReview(review.current?.key===key?review.current.review:null,value.draft,parsed.digest);review.current=null
   if(!current())return true
   const result=await store.apply(value.draft.revision,admitted,controller.signal,id=>{if(current())append(key,'Observed graph-record worker start · '+id+'. Checking the assigned project record.','Neo')})
   if(current()){
    const saved=await store.read();if(!current())return true;setSnapshot({key,value:saved});setStatus({key,message:'Encrypted owner-local planned workflow graph · revision '+saved.draft.revision})
    append(key,'Saved '+result.created+' planned record'+(result.created===1?'':'s')+' in '+scopeRef.current.scope.projectName+'. Encrypted revision '+saved.draft.revision+' independently verified and read back. Graph receipt '+result.receiptDigest+'. No executable source, site or provider changed.')
   }
   return true
  }catch(error){if(still(key)){const message=error instanceof Error?error.message:'Project graph request unavailable.';append(key,message);setStatus({key,message});if(live.current?.key===key){live.current.store.close();live.current=null}}return true}
  finally{document.removeEventListener('visibilitychange',hidden);if(request.current?.controller===controller){request.current=null;setBusy(old=>old===key?null:old)}}
 }
 return {key,projectName:scope.projectName,versions:scope.versions??[],currentVersion:scope.savedSite?.index,allowed:permitted(key),snapshot:snapshot?.key===key?snapshot.value:null,status:status?.key===key?status.message:unavailable,turns:turns.key===key?turns.items:[],busy:busy===key,open,handlePrompt}
}
/** Use only the selected owner project descriptor, never the fallback project's site. */
export function useOwnedProjectGraphWorkspace(user:User|null,project:ProjectRecord,projectId:string,allowed:boolean,currentProjectId:()=>string|null,adoptionPort?:SiteAdoptionPort){
 const cloudHydratedRef=useRef(false)
 const projectGraphWorkspace=useProjectGraphWorkspace({user,projectId,projectName:projectDisplayName(project),allowed:allowed&&cloudHydratedRef.current&&project.id===projectId,currentProjectId,adoptionPort,versions:project.id===projectId?project.versions:[],blueprintSite:project.id===projectId?project.versions[project.current]?.site:undefined,savedSite:project.id===projectId&&project.versions[project.current]?{index:project.current,version:project.versions[project.current]}:undefined})
 return {cloudHydratedRef,projectGraphWorkspace}
}
export type ProjectGraphWorkspace=ReturnType<typeof useProjectGraphWorkspace>
