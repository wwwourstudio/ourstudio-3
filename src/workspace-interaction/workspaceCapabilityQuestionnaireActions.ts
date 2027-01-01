import type {Dispatch,SetStateAction,RefObject} from 'react'
import type {Site,Message,Version,SelectedElement,RetryAction,LogLevel} from '../builderData'
type Setter<T>=Dispatch<SetStateAction<T>>
import type {User} from 'firebase/auth'
import {auth} from '../firebase'
import {normalizeFooterSocialLinks,validSocialUrl,type FooterSocialLink} from '../footerSocial'
import {elementGraphReference} from '../elementGraph'
import {saveProjectsState,loadProjectsState,type ProjectRecord} from '../projectStorage'
import {buildCapabilityPreview,removeCapabilityPreview,type CapabilityBindings,type InstallAnswers} from '../capabilityInstallFlow'
import {scopeForSite} from '../generalDojoIntent'
import {GENERAL_CAPABILITIES,planCapabilityRemoval} from '../generalDojoGraph'
type Scope={
 guest:boolean;activeProjectIdRef:RefObject<string>;activeProjectId:string;setNotice:Setter<string>;siteRef:RefObject<Site>;versionsRef:RefObject<Version[]>;currentRef:RefObject<number>;projects:ProjectRecord[];messages:Message[];commitSite:(site:Site,label:string,source?:string,logMessage?:string,depNodeId?:string,capabilityBindings?:CapabilityBindings)=>void;activeRun:unknown;localBuildBusy:boolean;setMessages:Setter<Message[]>;authUser:User|null;setSelectedItems:Setter<SelectedElement[]>
}
export function workspaceCapabilityQuestionnaireActions({guest,activeProjectIdRef,activeProjectId,setNotice,siteRef,versionsRef,currentRef,projects,messages,commitSite,activeRun,localBuildBusy,setMessages,authUser,setSelectedItems}:Scope){
  function commitFooterSocialLinks(links:FooterSocialLink[]):boolean {
    if(!guest||auth.currentUser||activeProjectIdRef.current!==activeProjectId){setNotice('Private social-link storage is not qualified for this account. No change applied.');return false}
    const base=siteRef.current,normalized=normalizeFooterSocialLinks(links)
    if(JSON.stringify(normalized)===JSON.stringify(normalizeFooterSocialLinks(base.footerSocialLinks)))return true
    const candidate:Site={...base,footerSocialLinks:normalized}
    const previous=versionsRef.current[currentRef.current]?.capabilityBindings
    const next=[...versionsRef.current,{site:candidate,label:'Updated footer social links',elementGraph:elementGraphReference(),...(previous?{capabilityBindings:previous}:{})}]
    const records=projects.map(p=>p.id===activeProjectId?{...p,versions:next,current:next.length-1,messages,updatedAt:new Date().toISOString()}:p)
    if(!saveProjectsState(records,activeProjectId)){setNotice('Private storage unavailable; no footer change applied.');return false}
    const saved=loadProjectsState().projects.find(p=>p.id===activeProjectId)
    if(saved?.current!==next.length-1||JSON.stringify(saved.versions[saved.current]?.site)!==JSON.stringify(candidate)){setNotice('Could not verify the saved footer revision. No current change applied.');return false}
    const missing=normalized.filter(l=>!validSocialUrl(l.platform,l.url)).length
    commitSite(candidate,'Updated footer social links','Dojo local footer graph',missing?missing+' required URL leaves remain unresolved; no claim of successful compilation.':'Owner URLs pass local HTTPS and platform checks; remote profile reachability is unverified.')
    return true
  }
  function saveFooterSocialRequest(index:number,links:FooterSocialLink[]):boolean{
    const request=messages[index]?.footerSocialRequest
    if(!request||request.status!=='pending'||request.projectId!==activeProjectIdRef.current||request.versionIndex!==currentRef.current||activeRun||localBuildBusy){setNotice('The project revision changed. Open a fresh social links questionnaire.');return false}
    if(!commitFooterSocialLinks(links))return false
    const normalized=normalizeFooterSocialLinks(links),missing=normalized.filter(l=>!validSocialUrl(l.platform,l.url)).length
    setMessages(prev=>prev.map((m,i)=>i===index?{...m,footerSocialRequest:{...request,versionIndex:currentRef.current,links:normalized,status:missing?'pending':'complete'},reply:missing?'Saved your requested links. Provide '+missing+' required URL value(s) before publishing.':'Saved your selected footer links. URL syntax and platform match checked locally; remote profile reachability is not verified.'}:m))
    return true
  }

  function finishCapabilityQuestionnaire(index: number, answers: InstallAnswers): string | null {
    const request = messages[index]?.capabilityInstall
    if (!request || request.status !== 'pending' || request.projectId !== activeProjectIdRef.current || request.versionIndex !== currentRef.current || activeRun) return 'This request belongs to a different or edited project version. Start a fresh capability request.'
    if(request.kind !== 'choose' && answers.kind !== request.kind) return 'Capability choice does not match this request.'
    try {
      const result = buildCapabilityPreview(siteRef.current, versionsRef.current[currentRef.current]?.capabilityBindings, authUser?.uid ?? 'local-editor', activeProjectIdRef.current, answers)
      commitSite(result.site, result.label, 'Capability Registry', 'Local preview graph created with explicit owner inputs. External services are not connected.', 'site-root', result.bindings)
      setMessages(prev => prev.map((m,i)=>i===index ? {...m,capabilityInstall:{...request,status:'complete'},dependencyTimeline:{context:'capability-preview',state:'plan-ready',steps:['complete','complete','complete','unavailable']},reply:result.label+' added. This is a local preview; production service connections still require qualification.'} : m))
      setSelectedItems([])

      return null
    } catch(err) { return err instanceof Error ? err.message : 'Capability did not compile.' }
  }

  function scopedModuleRemoval(site:Site,moduleId:string):Site['dojoIntent'] {
    const scope=scopeForSite(site),module=site.modules?.find(m=>m.id===moduleId)
    if(!scope||!module)return site.dojoIntent
    if(site.modules?.some(m=>m.id!==moduleId&&m.type===module.type))return site.dojoIntent
    const id=module.type==='app-workspace'?'workspace':module.type
    if(!GENERAL_CAPABILITIES.some(c=>c.id===id))return site.dojoIntent
    const change=planCapabilityRemoval(scope,id)
    if(!change.allowed)throw Error(change.reason)
    return {...change.scope,installed:[]}
  }

  function confirmCapabilityRemoval(index: number) {
    const request=messages[index]?.capabilityRemove
    if(!request||request.status!=='pending'||request.projectId!==activeProjectIdRef.current||request.versionIndex!==currentRef.current||activeRun) {
      setNotice('This removal belongs to a different or edited project version. Start a new request.');return
    }
    try {
      const existing=versionsRef.current[currentRef.current]?.capabilityBindings
      if(!existing) throw new Error('No locally attached capability found.')
      const nextIntent=scopedModuleRemoval(siteRef.current,request.id)
      const result=removeCapabilityPreview(siteRef.current,existing,authUser?.uid??'local-editor',activeProjectIdRef.current,request.id,true)
      commitSite({...result.site,...(nextIntent?{dojoIntent:nextIntent}:{})},result.label,'Capability Registry','Removed preview dependency and retained local archive; no cloud data removed.','site-root',result.bindings)
      setMessages(prev=>prev.map((m,i)=>i===index?{...m,capabilityRemove:{...request,status:'complete'},reply:'Preview removed. Its local data and related overrides remain archived; unrelated site elements are preserved.'}:m))
    }catch(err){setNotice(err instanceof Error?err.message:'Removal could not be verified.')}
  }

  return {commitFooterSocialLinks,saveFooterSocialRequest,finishCapabilityQuestionnaire,scopedModuleRemoval,confirmCapabilityRemoval}
}
