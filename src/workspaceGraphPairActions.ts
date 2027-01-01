import type {RefObject} from 'react'
import {diffSiteChangedTargets,type Site,type SelectedElement,type Message,type TodoStepItem} from './builderData'
import {planGraphPair,runGraphPair,verifyGraphPair,type GraphPairDecision} from './dojoGraphPair'
import {auth} from './firebase'
import type {Set,ComparisonMutationScope} from './workspaceComparisonTypes'

type Scope=ComparisonMutationScope&{
 abSpotlightTimerRef:RefObject<number|null>;setAbClickSpotlight:Set<{label:string;ids:string[]}|null>;waveSeqRef:RefObject<number>;pendingWaveRef:RefObject<{ids:string[];accent:string;key:number;at:number}|null>;iframeRef:RefObject<HTMLIFrameElement|null>
 goalPassOwnerReady:(owner:string|null)=>boolean;repairDraftRef:RefObject<unknown>;pendingAttachment:unknown;graphPairPreviewEpoch:RefObject<number>;localMessagesRef:RefObject<Message[]>
 setGraphPairFocus:Set<{project:string;version:number;index:number;choice:'A'|'B'}|null>;setEditMode:Set<boolean>;setEditDirty:Set<boolean>;setSelectedItems:Set<SelectedElement[]>;setToolsOpen:Set<boolean>;setNoticeUndoIndex:Set<number|null>
}
/** Scoped, independently verified graph-pair alternatives and preview spotlight.
 * The workspace remains the owner of lock state, exact draft identity and commit. */
export function workspaceGraphPairActions({siteRef,activeProjectIdRef,currentRef,localBuildLock,mediaTurnRef,activeAbortRef,activeRunMetaRef,setActiveRun,setLocalBuildBusy,setMessages,setPrompt,setMobilePanel,setNotice,setHoverPreviewSite,commitSite,abSpotlightTimerRef,setAbClickSpotlight,waveSeqRef,pendingWaveRef,iframeRef,goalPassOwnerReady,repairDraftRef,pendingAttachment,graphPairPreviewEpoch,localMessagesRef,setGraphPairFocus,setEditMode,setEditDirty,setSelectedItems,setToolsOpen,setNoticeUndoIndex}:Scope){
  function triggerAbSpotlight(label: string, baseSite: Site, nextSite: Site) {
    const ids = diffSiteChangedTargets(baseSite, nextSite)
    if (abSpotlightTimerRef.current) window.clearTimeout(abSpotlightTimerRef.current)
    setAbClickSpotlight({ label, ids })
    if (ids.length > 0) {
      const waveKey = ++waveSeqRef.current
      pendingWaveRef.current = {
        ids,
        accent: nextSite.accent || '#e6f66a',
        key: waveKey,
        at: Date.now(),
      }
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'os-play-wave', ids, accent: nextSite.accent || '#e6f66a', key: waveKey },
        '*',
      )
    }
    abSpotlightTimerRef.current = window.setTimeout(() => {
      setAbClickSpotlight(null)
      abSpotlightTimerRef.current = null
    }, 2600)
  }

  async function startGraphPair(text:string,items:SelectedElement[],fromComposer:boolean,submittedPrompt=text){
    const user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,base=siteRef.current,basis=JSON.stringify(base)
    if(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||!goalPassOwnerReady(owner)||repairDraftRef.current||pendingAttachment){setNotice('Finish the current input or verify the current owner workspace before comparing. Your draft is unchanged.');return}
    let decision:GraphPairDecision;try{decision=planGraphPair(base,items)}catch{decision={reason:'The current rendered element graph could not be inspected. Open a normal draft page first.'}}
    if(!decision.plan){setMessages(prev=>[...prev,{prompt:text,reply:decision.reason+' Your draft is unchanged.'}]);if(fromComposer)setPrompt('');setMobilePanel('chat');return}
    const plan=decision.plan,abort=new AbortController(),startedAt=performance.now(),steps:TodoStepItem[]=[{label:'Resolve one exact A/B graph scope',status:'done'},{label:'Neo checks both alternatives',status:'in_progress'}]
    const onHide=()=>{if(document.visibilityState!=='visible')abort.abort()};document.addEventListener('visibilitychange',onHide)
    const currentScope=()=>auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version&&JSON.stringify(siteRef.current)===basis&&goalPassOwnerReady(owner)
    graphPairPreviewEpoch.current++;setHoverPreviewSite(null);localBuildLock.current=true;setLocalBuildBusy(true);setMobilePanel('chat');setNotice('Dojo is building two local graph alternatives…')
    activeAbortRef.current=abort;activeRunMetaRef.current={prompt:text,startedAt,retryBaseVersion:version,steps};setActiveRun({prompt:text,run:{phaseLabel:'Verifying both exact alternatives…',elapsedMs:0,startedAt,running:true,steps,thoughts:[]}})
    try{
      const pair=await runGraphPair(base,plan,project,version,owner,abort.signal);
      if(abort.signal.aborted||!currentScope())return
      if(!await verifyGraphPair(base,pair.receipt,pair.a,pair.b,project,version,owner))throw Error('The two exact alternatives could not be independently rechecked. No draft revision changed.')
      if(abort.signal.aborted||!currentScope())return
      setEditMode(false);setEditDirty(false);setSelectedItems([]);setToolsOpen(false);setHoverPreviewSite(pair.a.site)
      if(fromComposer)setPrompt(previous=>previous.trim()===submittedPrompt?'':previous)
      setGraphPairFocus({project,version,index:localMessagesRef.current.length,choice:'A'})
      setMessages(prev=>[...prev,{prompt:text,reply:'Two verified '+plan.scope.sectionLabel+' alternatives are ready. Compare A and B, then choose Use to save one. No draft revision has changed. The alternatives are scoped local graph edits, not generated images or a learned model output.',versionIndex:version,localGraphPair:pair.receipt,abChoices:{kind:'local-edit',selected:'A',scope:plan.scope,a:pair.a,b:pair.b}}])
    }catch(e){if(currentScope()&&!abort.signal.aborted)setNotice(e instanceof Error?e.message:'The exact A/B graph could not be verified. Your draft is unchanged.')}
    finally{if(activeAbortRef.current===abort){activeAbortRef.current=null;activeRunMetaRef.current=null;setActiveRun(null)}document.removeEventListener('visibilitychange',onHide);localBuildLock.current=false;setLocalBuildBusy(false)}
  }
  function previewGraphPair(i:number,choice:'A'|'B'|null){
    const epoch=++graphPairPreviewEpoch.current,msg=localMessagesRef.current[i],pair=msg?.abChoices,receipt=msg?.localGraphPair,user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,base=siteRef.current,basis=JSON.stringify(base)
    if(!choice){setHoverPreviewSite(null);return}
    if(!pair||pair.kind!=='local-edit'||pair.locked||msg.versionIndex!==version||!receipt||!goalPassOwnerReady(owner)||activeRunMetaRef.current||localBuildLock.current)return
    void verifyGraphPair(base,receipt,pair.a,pair.b,project,version,owner).then(ok=>{if(!ok||epoch!==graphPairPreviewEpoch.current||auth.currentUser!==user||project!==activeProjectIdRef.current||version!==currentRef.current||JSON.stringify(siteRef.current)!==basis||localMessagesRef.current[i]?.abChoices?.locked)return;setGraphPairFocus({project,version,index:i,choice});setHoverPreviewSite(choice==='A'?pair.a.site:pair.b.site);setMobilePanel('preview')})
  }
  function cancelGraphPair(i:number){const msg=localMessagesRef.current[i];if(msg?.abChoices?.kind!=='local-edit'||msg.abChoices.locked||activeRunMetaRef.current||localBuildLock.current)return;graphPairPreviewEpoch.current++;setHoverPreviewSite(null);setMessages(prev=>prev.map((m,index)=>index===i&&m.abChoices?{...m,abChoices:{...m.abChoices,locked:true,cancelled:true}}:m));setNotice('Comparison closed. Your draft is unchanged.')}
  async function chooseGraphPair(i:number,choice:'A'|'B'){
    const msg=localMessagesRef.current[i],pair=msg?.abChoices,receipt=msg?.localGraphPair,user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,base=siteRef.current,basis=JSON.stringify(base)
    graphPairPreviewEpoch.current++;setHoverPreviewSite(null)
    if(!pair||pair.kind!=='local-edit'||pair.locked||!receipt||msg.versionIndex!==version||!goalPassOwnerReady(owner)||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current){setNotice('This comparison no longer belongs to the exact active draft. Nothing changed.');return}
    localBuildLock.current=true;setLocalBuildBusy(true)
    try{if(!await verifyGraphPair(base,receipt,pair.a,pair.b,project,version,owner)||auth.currentUser!==user||project!==activeProjectIdRef.current||version!==currentRef.current||JSON.stringify(siteRef.current)!==basis||!goalPassOwnerReady(owner)||localMessagesRef.current[i]?.abChoices?.locked)throw Error('The exact candidate or draft revision changed. Nothing was applied.')
      const chosen=choice==='A'?pair.a:pair.b;commitSite(chosen.site,'Verified A/B option '+choice,'Dojo / Neo','The selected candidate was independently checked; unrelated graph leaves unchanged.');setNoticeUndoIndex(version);setSelectedItems([]);setEditMode(false);setEditDirty(false);setMobilePanel('preview')
      setMessages(prev=>prev.map((m,index)=>index===i&&m.abChoices?{...m,versionIndex:currentRef.current,abChoices:{...m.abChoices,selected:choice,locked:true}}:m))
      setNotice('Saved verified option '+choice+'. You can undo it.')
    }catch(e){setNotice(e instanceof Error?e.message:'The exact pair could not be verified. Nothing changed.')}
    finally{localBuildLock.current=false;setLocalBuildBusy(false)}
  }

  return {triggerAbSpotlight,startGraphPair,previewGraphPair,cancelGraphPair,chooseGraphPair}
}
