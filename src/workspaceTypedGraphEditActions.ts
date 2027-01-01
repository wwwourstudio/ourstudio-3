import type {RefObject} from 'react'
import type {Site,Message,LogLevel,SelectedElement,TodoStepItem} from './builderData'
import type {ComparisonMutationScope,Set} from './workspaceComparisonTypes'
import type {User} from 'firebase/auth'
import {auth} from './firebase'
import {normalizeDojoAddress} from './dojoEvidenceQuestion'
import {planImageAppearanceEdit,graphEditReply,type GraphEditPlan} from './dojoGraphEdit'
import {runDojoGraphEdit} from './dojoGraphEditClient'
import {isSystemGraphLocation} from './workspaceRoute'

type Scope=Omit<ComparisonMutationScope,'setHoverPreviewSite'>&{
 hasDraft:boolean;systemUser:User|null;authUser:User|null;verifiedAccountReady:boolean;cloudHydratedRef:RefObject<boolean>;setNoticeUndoIndex:Set<number|null>;setEditMode:Set<boolean>;setEditDirty:Set<boolean>;setSelectedItems:Set<SelectedElement[]>
}
export function workspaceTypedGraphEditActions({siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,hasDraft,setNotice,setLocalBuildBusy,activeAbortRef,setActiveRun,setMessages,setPrompt,commitSite,setNoticeUndoIndex,setEditMode,setEditDirty,setSelectedItems,setMobilePanel,systemUser,authUser,verifiedAccountReady,cloudHydratedRef}:Scope){
  async function executeTypedGraphEdit(snapshotSite:Site,plan:GraphEditPlan,text:string,incoming?:string):Promise<{ok:boolean;message:string}>{
    const ownerUser=auth.currentUser,owner=ownerUser?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,basis=JSON.stringify(snapshotSite)
    const refusal=(message:string)=>{setNotice(message);return {ok:false,message}}
    if(systemUser||isSystemGraphLocation(window.location))return refusal('Switch to your website workspace before editing an image.')
    if(!hasDraft||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current)return refusal('Finish the current task before editing. Your draft is unchanged.')
    if(owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current)))return refusal('Verify the current owner workspace before editing. Your draft is unchanged.')
    const currentScope=()=>!isSystemGraphLocation(window.location)&&auth.currentUser===ownerUser&&activeProjectIdRef.current===project&&currentRef.current===version&&JSON.stringify(siteRef.current)===basis&&(!owner||cloudHydratedRef.current)
    const abort=new AbortController(),onHide=()=>{if(document.visibilityState!=='visible')abort.abort()};document.addEventListener('visibilitychange',onHide)
    localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Dojo is checking the exact graph edit…')
    const startedAt=performance.now(),editSteps:TodoStepItem[]=[{label:'Resolve exact selected or named graph leaf',status:'done'},{label:'Execute typed Neo edit and check renderer',status:'in_progress'}]
    activeAbortRef.current=abort;activeRunMetaRef.current={prompt:text,startedAt,retryBaseVersion:version,retryAction:{kind:'edit',prompt:text},steps:editSteps}
    setActiveRun({prompt:text,run:{phaseLabel:'Checking the scoped graph…',elapsedMs:0,startedAt,running:true,steps:editSteps,thoughts:[]}})
    try{
      const run=await runDojoGraphEdit(snapshotSite,plan,project,version,owner,abort.signal)
      if(!currentScope()||abort.signal.aborted)return {ok:false,message:'The current draft or editing session changed. Nothing was saved.'}
      const changed=JSON.stringify(run.site)!==basis
      if(changed){commitSite(run.site,'Dojo graph edit','Dojo / Neo','Exact typed leaf and renderer checked. No external service or release changed.');setNoticeUndoIndex(version);setEditMode(false);setEditDirty(false);setSelectedItems([]);setMobilePanel('preview')}
      if(incoming!==undefined)setPrompt(previous=>previous.trim()===incoming||normalizeDojoAddress(previous)===text?'':previous)
      const message=(changed?graphEditReply(plan):'The selected setting is already applied. No draft change was needed.')+' Local Neo executed the typed edit; Dojo checked the rendered graph. Nothing was published.'
      setMessages(prev=>[...prev,{prompt:text,reply:message,versionIndex:currentRef.current,graphEditExecution:run.execution}])
      return {ok:true,message}
    }catch(e){const message=e instanceof Error?e.message:'The local graph edit could not be verified. Your draft is unchanged.';if(currentScope()&&!abort.signal.aborted)setNotice(message);return {ok:false,message}}
    finally{if(activeAbortRef.current===abort){activeAbortRef.current=null;activeRunMetaRef.current=null;setActiveRun(null)}document.removeEventListener('visibilitychange',onHide);localBuildLock.current=false;setLocalBuildBusy(false)}
  }
  async function applyImageAppearanceEdit(id:string,prompt:string){
    const base=siteRef.current
    try{const decision=planImageAppearanceEdit(base,id,prompt);if(!decision.plan)return {ok:false,message:decision.question}
      // A named exact current image goes through the same typed Neo worker as chat.
      return await executeTypedGraphEdit(base,decision.plan,prompt)
    }catch{return {ok:false,message:'I could not check this image in the current draft. Select it again and retry.'}}
  }
  return {executeTypedGraphEdit,applyImageAppearanceEdit}
}
