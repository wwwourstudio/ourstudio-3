import {useEffect,useRef,useState} from 'react'
import {publishSiteToCloud} from '../../cloudProjects'
import {checkReleaseAuthority} from '../../releaseClient'
import {canonicalJson,releaseVersionSnapshot} from '../../releaseProtocol'
import {startReview,reviewed,requested,received,readback,blocked,fraction,type ReleaseProgress} from '../../releaseProgress'
import {publishIdentity,publishQualification} from './publishQualification'
import {usePublishDrawerFocus} from './usePublishDrawerFocus'
import {usePublishedLinks} from './usePublishedLinks'
import type {PublishModalProps,ConfirmedLink} from './publishModalTypes'

/** Exact release review, authorization, cancellation and readback state machine
 * (design-232 / design-234 / design-237). Nothing publishes from mount. */
export function usePublishModal(props:PublishModalProps){
 const {open,startInConnections=false,returnFocus,projectName,projectId,hasPublishedRevision=false,versionIndex,versionSnapshot,site,responsiveEvidence,capabilityBlockedReason,authUser,exporting,onClose,onSignIn,onFixLocal,onPublished,onProgress,onUnpublished}=props
 const {displayName,defaultSlug}=publishIdentity({site,projectName})
  const scope=JSON.stringify([authUser?.uid??null,projectId])
  const [linkDrafts,setLinkDrafts]=useState<Record<string,string>>({})
  const confirmedLinks=useRef(new Map<string,ConfirmedLink>())
  const prior=confirmedLinks.current.get(scope)
  const needsExistingLink=hasPublishedRevision&&!prior&&linkDrafts[scope]===undefined
  const slug=linkDrafts[scope]??prior?.slug??(hasPublishedRevision?'':defaultSlug)
  const setSlug=(next:string)=>setLinkDrafts(prev=>({...prev,[scope]:next}))
  const [publishing, setPublishing] = useState(false)
  const [authorityStatus,setAuthorityStatus]=useState<'checking'|'available'|'unavailable'>('checking')
  const [workflow,setWorkflow]=useState<ReleaseProgress|null>(null)
  const publishedDetails=useRef<HTMLDetailsElement>(null)
  const currentGate=useRef(''),reviewGate=useRef('');
  const attempt=useRef(0),working=useRef(false),chosen=useRef(''),operation=useRef<AbortController|null>(null)
  const [failedAttempt,setFailedAttempt]=useState(false),[reviewOnly,setReviewOnly]=useState(false)
  const snapshotIdentity=canonicalJson([site,versionSnapshot?releaseVersionSnapshot(versionSnapshot):null])

 const {dlg,connectionsDetails,keepFocus}=usePublishDrawerFocus({open,returnFocus,exporting,startInConnections,phase:workflow?.phase})
  useEffect(()=>{
    attempt.current++;operation.current?.abort();working.current=false;setWorkflow(null);setPublishing(false);setFailedAttempt(false);setReviewOnly(false)
    return ()=>{attempt.current++;operation.current?.abort();working.current=false}
  },[open,projectId,versionIndex,authUser?.uid,snapshotIdentity])
  useEffect(()=>{
    if(!open)return
    let active=true;const controller=new AbortController();setAuthorityStatus('checking')
    void checkReleaseAuthority(controller.signal).then(result=>{if(active)setAuthorityStatus(result.configured?'available':'unavailable')}).catch(()=>{if(active)setAuthorityStatus('unavailable')})
    return ()=>{active=false;controller.abort()}
  },[open,projectId,versionIndex,authUser?.uid])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [publishedUrl, setPublishedUrl] = useState('')


 const {publishedList,listLoading,listError,busySlug,setBusySlug,copiedSlug,setCopiedSlug,loadList,handleUnpublish,handleCopy}=usePublishedLinks({authUser,open,onUnpublished,setNotice,setError,onRemoved:(targetSlug,url)=>{
  if(confirmedLinks.current.get(scope)?.slug===targetSlug)confirmedLinks.current.delete(scope)
  if(publishedUrl===url)setPublishedUrl('')
 }})
  useEffect(() => {
    if (open) {
      setError('')
      setNotice('')
      setCopiedSlug(null)
      setPublishedUrl('')
    }
  }, [open, defaultSlug, projectId, versionIndex, authUser?.uid])

  useEffect(()=>{if(open&&reviewOnly&&!workflow&&publishedDetails.current)publishedDetails.current.open=true},[open,reviewOnly,workflow])
  if (!open) return null

  const {responsiveVerified,releaseCompiled,releaseBlock,localLogo,siteWordmark,slugValid,checks,localFix}=publishQualification({site,versionSnapshot,responsiveEvidence,capabilityBlockedReason,authUser},slug)
  const gateKey=canonicalJson([checks,snapshotIdentity,authUser?.uid??'guest']);currentGate.current=gateKey
  const newerDraft=Boolean(prior&&prior.project===projectId&&prior.owner===authUser?.uid&&versionIndex>prior.index&&snapshotIdentity!==prior.identity)
  const fixDescription=failedAttempt?'Review existing links before making another release request. No retry is automatic.':localFix?'Resolve the exact blocked dependency or owner question before publishing.':!authUser?'Sign in to verify ownership.':'Recheck the release connection only. A new publish requires your approval.'
  function fix(){
    if(working.current)return
    if(failedAttempt){setWorkflow(null);setReviewOnly(true);return}
    if(localFix&&onFixLocal){onClose();onFixLocal(localFix);return}
    if(!authUser){onClose();void onSignIn();return}
    void review(chosen.current,false)
  }
  const close=()=>{if(!working.current)onClose()}
  function show(state:ReleaseProgress,phase?:'idle'|'publishing'|'confirmed'){setWorkflow(state);if(phase)onProgress?.(phase,fraction(state))}
  async function publishExact(review:ReleaseProgress,token:number) {
    if(review.phase!=='ready'||token!==attempt.current)return
    if(!authUser||!releaseCompiled){show(blocked(review,'Release inputs changed. Review the current revision again.'),'idle');return}
    if(reviewGate.current!==currentGate.current){show(blocked(review,'Release inputs changed. Review the current revision again.'),'idle');return}
    working.current=true;setPublishing(true);setBusySlug(chosen.current);setFailedAttempt(false)
    operation.current?.abort();const controller=new AbortController();operation.current=controller
    let stage=requested(review);show(stage,'publishing')
    try{
      const result=await publishSiteToCloud(authUser,chosen.current,projectId,versionIndex,site,versionSnapshot,()=>{
        if(token!==attempt.current)return
        stage=received(stage);show(stage,'publishing')
      },controller.signal)
      if(token!==attempt.current)return
      if(reviewGate.current!==currentGate.current){setFailedAttempt(true);setReviewOnly(true);show(blocked(stage,'Release inputs changed before confirmation. Review existing links.'),'idle');return}
      stage=readback(stage,result.url,window.location.origin)
      if(stage.phase!=='confirmed')throw new Error('Exact public artifact not confirmed.')
      setSlug(result.slug);setPublishedUrl(result.url);confirmedLinks.current.set(scope,{project:projectId,owner:authUser.uid,index:versionIndex,identity:snapshotIdentity,url:result.url,slug:result.slug})
      onPublished(result.slug,result.url);show(stage,'confirmed');void loadList()
    }catch(err){if(token===attempt.current){setFailedAttempt(true);setReviewOnly(true);show(blocked(stage,err instanceof Error&&['TimeoutError','AbortError'].includes(err.name)?'Release confirmation timed out. The outcome is not verified.':'The exact release or public artifact could not be confirmed.'),'idle')}}
    finally{if(token===attempt.current){working.current=false;setPublishing(false);setBusySlug(null)}}
  }
  async function review(targetSlug?:string,publishAfter=false){
    if(working.current)return
    const selected=targetSlug??slug
    if(!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(selected)){setError('Choose a valid platform link name first.');setWorkflow(null);return}
    const token=++attempt.current;working.current=true;reviewGate.current=gateKey;setFailedAttempt(false)
    chosen.current=selected
    let stage=startReview(checks);show(stage)
    operation.current?.abort();const controller=new AbortController();operation.current=controller
    const result=await checkReleaseAuthority(controller.signal)
    if(token!==attempt.current)return
    if(reviewGate.current!==currentGate.current){working.current=false;show(blocked(stage,'Release inputs changed. Review the current revision again.'),'idle');return}
    stage=reviewed(stage,checks,result.configured,result.reason);setAuthorityStatus(result.configured?'available':'unavailable')
    working.current=false;show(stage)
    if(publishAfter&&stage.phase==='ready')await publishExact(stage,token)
  }
  const handlePublish=(targetSlug?:string)=>review(targetSlug,!reviewOnly&&!newerDraft)


  return {dlg,connectionsDetails,publishedDetails,keepFocus,scope,slug,setSlug,prior,needsExistingLink,publishing,authorityStatus,workflow,setWorkflow,attempt,working,chosen,failedAttempt,reviewOnly,displayName,newerDraft,localLogo,siteWordmark,slugValid,releaseCompiled,responsiveVerified,releaseBlock,fixDescription,fix,close,publishExact,review,handlePublish,handleUnpublish,handleCopy,publishedList,listLoading,listError,busySlug,copiedSlug,loadList,notice,error,setError,publishedUrl}
}
export type PublishModalModel=NonNullable<ReturnType<typeof usePublishModal>>
