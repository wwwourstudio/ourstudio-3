import type {Dispatch,SetStateAction,RefObject} from 'react'
import {normalizeSite,type Site,type Version,type Message,type SelectedElement,type LogLevel,type SectionId} from '../builderData'
type Setter<T>=Dispatch<SetStateAction<T>>
import type {User} from 'firebase/auth'
import {auth} from '../firebase'
import {saveCloudProject} from '../cloudProjects'
import {draftContent} from '../ownerDrafts'
import {saveVerifiedOwnerBrandKit,saveVerifiedOwnerBrandParameters} from '../ownerBrandKitCommit'
import {checkBrandParameters,type BrandParameterDraft} from '../brandKitParameters'
import {BRAND_KIT_LEAF,bindBrandKit,exactBrandKitBinding,checkBrandKitCandidate,validExistingBrandKit,type BrandKitChoices,type BrandKitWorkflowBinding} from '../brandKitWorkflow'
import {buildDependencyMap} from '../dependencyMap'
import {canonicalJson} from '../releaseProtocol'
import {saveProjectsState,loadProjectsState,type ProjectRecord} from '../projectStorage'
import {elementGraphReference} from '../elementGraph'
import type {RepairQuestionBinding} from '../repairQuestion'
import type {BrandingTabId} from '../SiteBrandingCard'
import type {useCloudStatus} from '../workspace-owner/useCloudStatus'
type Scope=Pick<ReturnType<typeof useCloudStatus>,'setCloudStatus'|'recordCloudFailure'|'settleCloudPhase'> & {
 authUser:User|null;activeRun:unknown;localBuildBusy:boolean;brandKitApprovalLock:RefObject<boolean>;setNotice:Setter<string>;siteRef:RefObject<Site>;repairDraftRef:RefObject<RepairQuestionBinding|null>;setPrompt:Setter<string>;setHoverPreviewSite:Setter<Site|null>;setBrandingTab:Setter<BrandingTabId>;setLogoStudioOpen:Setter<boolean>;setSelectedItems:Setter<SelectedElement[]>;setDrawerView:Setter<'logs'|'map'>;setDrawerOpen:Setter<boolean>;setMobilePanel:Setter<'chat'|'preview'>;
 activeProjectIdRef:RefObject<string>;currentRef:RefObject<number>;guest:boolean;localMessagesRef:RefObject<Message[]>;commitVerifiedLocalRepair:(base:Site,next:Site,label:string,nodeIds:string[])=>boolean;setMessages:Setter<Message[]>;verifiedAccountReady:boolean;cloudHydratedRef:RefObject<boolean>;ownerNameSave:RefObject<{owner:User;project:string}|null>;cloudSnapshotRef:RefObject<{projects:ProjectRecord[];versions:Version[];current:number;messages:Message[]}>;acknowledgedCloud:RefObject<Map<string,string>>;conflicts:RefObject<Set<string>>;confirmed:RefObject<Map<string,string>>;cloudWrites:RefObject<Promise<unknown>>;
 queuePixelWave:(prev:Site,next:Site)=>void;versionsRef:RefObject<Version[]>;setProjects:Setter<ProjectRecord[]>;setVersions:Setter<Version[]>;setCurrent:Setter<number>;setWavePulse:Setter<number>;addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void;projects:ProjectRecord[];messages:Message[];formatTime:()=>string;commitSite:(site:Site,label:string,source?:string,logMessage?:string,depNodeId?:string)=>void
}
export function workspaceBrandActions({authUser,activeRun,localBuildBusy,brandKitApprovalLock,setNotice,siteRef,repairDraftRef,setPrompt,setHoverPreviewSite,setBrandingTab,setLogoStudioOpen,setSelectedItems,setDrawerView,setDrawerOpen,setMobilePanel,activeProjectIdRef,currentRef,guest,localMessagesRef,commitVerifiedLocalRepair,setMessages,verifiedAccountReady,cloudHydratedRef,ownerNameSave,cloudSnapshotRef,acknowledgedCloud,conflicts,confirmed,cloudWrites,setCloudStatus,recordCloudFailure,queuePixelWave,versionsRef,setProjects,setVersions,setCurrent,setWavePulse,settleCloudPhase,addLog,projects,messages,formatTime,commitSite}:Scope){
  function brandOwnerScope():string|null{
    if(authUser)return auth.currentUser?.uid===authUser.uid?'private:'+authUser.uid:null
    return auth.currentUser?null:'guest'
  }
  async function openGuidedBrandKit(_legacyIndex?:number){
    if(activeRun||localBuildBusy||brandKitApprovalLock.current){setNotice('Wait for the current request before updating Site DNA.');return}
    if(siteRef.current.buildPhase==='awaiting-clarification'){setNotice('Complete the plan before editing Site DNA.');return}
    if(repairDraftRef.current){const former=repairDraftRef.current.prompt;setPrompt(value=>value===former?'':value)}
    repairDraftRef.current=null
    setHoverPreviewSite(null)
    setBrandingTab('colors')
    setLogoStudioOpen(true)
    setSelectedItems([])
    setDrawerView('logs')
    setDrawerOpen(false)
    setMobilePanel('chat')
    setNotice('Swatches, typography, button corners, and mark controls now live directly inside Site DNA.')
  }
  async function approveGuidedBrandKit(msgIndex:number,binding:BrandKitWorkflowBinding,choice:BrandKitChoices|'existing'):Promise<boolean>{
    if(brandKitApprovalLock.current||activeRun||localBuildBusy)return false
    const owner=brandOwnerScope(),projectId=activeProjectIdRef.current,index=currentRef.current,base=siteRef.current
    if(!owner||binding.projectId!==projectId||binding.versionIndex!==index)return false
    if(owner==='guest'){
      if(!guest||auth.currentUser)return false
      brandKitApprovalLock.current=true
      try{
        if(!await exactBrandKitBinding(base,projectId,index,owner,binding))return false
        const latest=localMessagesRef.current[msgIndex]?.brandKitWorkflow
        if(!latest||latest.status!=='pending'||latest.revision!==binding.revision||brandOwnerScope()!==owner||activeProjectIdRef.current!==projectId||currentRef.current!==index||JSON.stringify(siteRef.current)!==JSON.stringify(base))return false
        const checked=choice==='existing'?null:checkBrandKitCandidate(base,choice)
        if(choice==='existing'?!validExistingBrandKit(base):!checked?.ready)return false
        if(checked&&JSON.stringify(checked.candidate)!==JSON.stringify(base)&&!commitVerifiedLocalRepair(base,checked.candidate,'Approved Brand Kit',[BRAND_KIT_LEAF]))return false
        setMessages(prev=>prev.map((m,i)=>i===msgIndex&&m.brandKitWorkflow?.revision===binding.revision?{...m,brandKitWorkflow:{...binding,status:'approved'},clarifySubmitted:true,reply:checked?'Brand Kit approved. Exact local checks passed; rendered browser checks remain separate.':'Existing Brand Kit confirmed. No new version was needed.'}:m))
        return true
      }catch{setNotice('Brand Kit could not be verified. No confirmation recorded.');return false}
      finally{brandKitApprovalLock.current=false}
    }
    const user=auth.currentUser
    if(!user||!authUser||authUser.uid!==user.uid||owner!==`private:${user.uid}`||!verifiedAccountReady||!cloudHydratedRef.current||ownerNameSave.current){
      setNotice('Verify your private account session before saving this Brand Kit. Your draft remains unchanged.')
      return false
    }
    const latestRecord=()=>{const data=cloudSnapshotRef.current,p=data.projects.find(item=>item.id===projectId);return p&&activeProjectIdRef.current===projectId?{...p,versions:data.versions,current:data.current,messages:data.messages}:null}
    const original=latestRecord(),expected=acknowledgedCloud.current.get(projectId)
    if(!original||!expected||conflicts.current.has(projectId)||confirmed.current.get(projectId)!==draftContent(original)){
      setNotice('Wait for the current private draft to finish syncing before saving this Brand Kit. Your draft remains unchanged.')
      return false
    }
    const originalContent=draftContent(original),basis=JSON.stringify(base),lock={owner:user,project:projectId}
    const currentScope=()=>{const latest=latestRecord();return auth.currentUser===user&&cloudHydratedRef.current&&activeProjectIdRef.current===projectId&&currentRef.current===index&&JSON.stringify(siteRef.current)===basis&&!!latest&&draftContent(latest)===originalContent&&!conflicts.current.has(projectId)}
    brandKitApprovalLock.current=true;ownerNameSave.current=lock
    let attempted=false
    try{
      const work=cloudWrites.current.catch(()=>{}).then(async()=>{
        if(!currentScope()||confirmed.current.get(projectId)!==originalContent||acknowledgedCloud.current.get(projectId)!==expected){
          throw Error('The confirmed private revision changed. Your draft remains unchanged.')
        }
        return saveVerifiedOwnerBrandKit({...original,cloudRevision:expected},user.uid,binding,msgIndex,choice,currentScope,async next=>{
          attempted=true;setCloudStatus('syncing')
          return saveCloudProject(user,next)
        })
      })
      cloudWrites.current=work
      const result=await work
      if(auth.currentUser!==user)return false
      const saved=result.record
      confirmed.current.set(projectId,draftContent(saved))
      acknowledgedCloud.current.set(projectId,saved.cloudRevision!)
      if(!result.scopeCurrent||!currentScope()){
        conflicts.current.add(projectId)
        recordCloudFailure('save',Error('Private draft changed during Brand Kit save; reopen the saved workspace.'),projectId)
        if(activeProjectIdRef.current===projectId)setNotice('Brand Kit was saved, but this editor changed. Reopen your saved site before editing.')
        return true
      }
      const nextSite=saved.versions[saved.current].site
      queuePixelWave(siteRef.current,nextSite)
      versionsRef.current=saved.versions;currentRef.current=saved.current;siteRef.current=nextSite
      setProjects(prev=>prev.map(p=>p.id===projectId?saved:p))
      setHoverPreviewSite(null);setVersions(saved.versions);setCurrent(saved.current);setMessages(saved.messages);setWavePulse(p=>p+1)
      settleCloudPhase('save',undefined,projectId)
      setNotice(result.changed?'Brand Kit approved and saved to your private account.':'Existing Brand Kit confirmed in your private account.')
      addLog('info','Brand Kit','Exact private owner Brand Kit saved with revision readback.',BRAND_KIT_LEAF)
      return true
    }catch(error){
      if(auth.currentUser===user){
        if(attempted){conflicts.current.add(projectId);recordCloudFailure('save',error,projectId)}
        if(activeProjectIdRef.current===projectId)setNotice(error instanceof Error?error.message:'Brand Kit save could not be confirmed. Your draft remains unchanged.')
      }
      return false
    }finally{
      if(ownerNameSave.current===lock)ownerNameSave.current=null
      brandKitApprovalLock.current=false
    }
  }
  async function approveBrandParameters(base:Site,draft:BrandParameterDraft,projectId:string,index:number):Promise<boolean>{
    const owner=brandOwnerScope()
    if(!owner||activeRun||localBuildBusy||brandKitApprovalLock.current||activeProjectIdRef.current!==projectId||currentRef.current!==index||JSON.stringify(siteRef.current)!==JSON.stringify(base))return false
    if(owner==='guest'){
      if(!guest||auth.currentUser)return false
      brandKitApprovalLock.current=true
      try{
        const binding=await bindBrandKit(base,projectId,index,owner)
        if(!await exactBrandKitBinding(siteRef.current,activeProjectIdRef.current,currentRef.current,brandOwnerScope()??'unavailable',binding)||activeProjectIdRef.current!==projectId||currentRef.current!==index||brandOwnerScope()!==owner||JSON.stringify(siteRef.current)!==JSON.stringify(base))return false
        const result=checkBrandParameters(base,draft)
        if(!result.ready)return false
        const next=result.candidate
        const leaf=buildDependencyMap(next).nodeMap[BRAND_KIT_LEAF]
        if(leaf?.issues.length===0)return commitVerifiedLocalRepair(base,next,'Updated Site DNA parameters',[BRAND_KIT_LEAF])
        const previous=versionsRef.current[currentRef.current]?.capabilityBindings
        const nextVersions=[...versionsRef.current,{site:next,label:'Updated Site DNA parameters',time:formatTime(),elementGraph:elementGraphReference(),...(previous?{capabilityBindings:previous}:{})}]
        const pending=projects.map(p=>p.id===projectId?{...p,versions:nextVersions,current:nextVersions.length-1,messages,updatedAt:new Date().toISOString()}:p)
        if(!saveProjectsState(pending,projectId))return false
        const saved=loadProjectsState().projects.find(p=>p.id===projectId)
        if(saved?.current!==nextVersions.length-1||JSON.stringify(saved.versions[saved.current]?.site)!==JSON.stringify(next))return false
        commitSite(next,'Updated Site DNA parameters','Site DNA','Exact local Site DNA parameter values saved; remaining issues stay open.',BRAND_KIT_LEAF)
        return true
      }catch{setNotice('Exact Site DNA save was not confirmed.');return false}
      finally{brandKitApprovalLock.current=false}
    }
    const user=auth.currentUser
    if(!user||!authUser||authUser.uid!==user.uid||owner!==`private:${user.uid}`||!verifiedAccountReady||!cloudHydratedRef.current||ownerNameSave.current){
      setNotice('Verify your private account session before saving Site DNA. Your draft remains unchanged.')
      return false
    }
    const latestRecord=()=>{const data=cloudSnapshotRef.current,p=data.projects.find(item=>item.id===projectId);return p&&activeProjectIdRef.current===projectId?{...p,versions:data.versions,current:data.current,messages:data.messages}:null}
    const original=latestRecord(),expected=acknowledgedCloud.current.get(projectId)
    if(!original||!expected||conflicts.current.has(projectId)||confirmed.current.get(projectId)!==draftContent(original)){
      setNotice('Wait for the current private draft to finish syncing before saving Site DNA. Your draft remains unchanged.')
      return false
    }
    // The editor renders a normalized view (e.g. legacy sites omit default page/layout fields),
    // while private storage signs the exact raw version. Bind the raw revision only after
    // proving its displayed normalization is identical to the approved modal base.
    const storedBase=original.versions[index]?.site
    if(!storedBase||canonicalJson(normalizeSite(storedBase))!==canonicalJson(base)){
      setNotice('The displayed Site DNA differs from the confirmed private revision. Reopen the saved site before editing.')
      return false
    }
    const originalContent=draftContent(original),basis=JSON.stringify(base),lock={owner:user,project:projectId}
    const currentScope=()=>{const latest=latestRecord();return auth.currentUser===user&&cloudHydratedRef.current&&activeProjectIdRef.current===projectId&&currentRef.current===index&&JSON.stringify(siteRef.current)===basis&&!!latest&&draftContent(latest)===originalContent&&!conflicts.current.has(projectId)}
    brandKitApprovalLock.current=true;ownerNameSave.current=lock
    let attempted=false
    try{
      const binding=await bindBrandKit(storedBase,projectId,index,owner)
      const work=cloudWrites.current.catch(()=>{}).then(async()=>{
        if(!currentScope()||confirmed.current.get(projectId)!==originalContent||acknowledgedCloud.current.get(projectId)!==expected){
          throw Error('The confirmed private revision changed. Your draft remains unchanged.')
        }
        return saveVerifiedOwnerBrandParameters({...original,cloudRevision:expected},user.uid,binding,draft,currentScope,async next=>{
          attempted=true;setCloudStatus('syncing')
          return saveCloudProject(user,next)
        })
      })
      cloudWrites.current=work
      const result=await work
      if(auth.currentUser!==user)return false
      const saved=result.record
      confirmed.current.set(projectId,draftContent(saved))
      acknowledgedCloud.current.set(projectId,saved.cloudRevision!)
      if(!result.scopeCurrent||!currentScope()){
        conflicts.current.add(projectId)
        recordCloudFailure('save',Error('Private draft changed during Site DNA save; reopen the saved workspace.'),projectId)
        if(activeProjectIdRef.current===projectId)setNotice('Site DNA was saved, but this editor changed. Reopen your saved site before editing.')
        return true
      }
      if(!result.changed)return true
      const nextSite=saved.versions[saved.current].site
      queuePixelWave(siteRef.current,nextSite)
      versionsRef.current=saved.versions;currentRef.current=saved.current;siteRef.current=nextSite
      setProjects(prev=>prev.map(p=>p.id===projectId?saved:p))
      setHoverPreviewSite(null);setVersions(saved.versions);setCurrent(saved.current);setWavePulse(p=>p+1)
      settleCloudPhase('save',undefined,projectId)
      setNotice('Site DNA updated and saved to your private account.')
      addLog('info','Site DNA','Exact private owner Site DNA parameters saved with revision readback.',BRAND_KIT_LEAF)
      return true
    }catch(error){
      if(auth.currentUser===user){
        if(attempted){conflicts.current.add(projectId);recordCloudFailure('save',error,projectId)}
        if(activeProjectIdRef.current===projectId)setNotice(error instanceof Error?error.message:'Site DNA save could not be confirmed. Your draft remains unchanged.')
      }
      return false
    }finally{
      if(ownerNameSave.current===lock)ownerNameSave.current=null
      brandKitApprovalLock.current=false
    }
  }

  function closeGuidedBrandKit(msgIndex:number,binding:BrandKitWorkflowBinding){
    if(binding.projectId!==activeProjectIdRef.current||brandKitApprovalLock.current)return
    setMessages(prev=>prev.map((m,i)=>i===msgIndex&&m.brandKitWorkflow?.revision===binding.revision&&m.brandKitWorkflow.status==='pending'?{...m,brandKitWorkflow:{...binding,status:'cancelled'},clarifyingQuestions:undefined,clarifySubmitted:false,reply:'Brand Kit review closed. No site change; any unresolved dependency remains open.'}:m))
  }

  return {brandOwnerScope,openGuidedBrandKit,approveGuidedBrandKit,approveBrandParameters,closeGuidedBrandKit}
}
