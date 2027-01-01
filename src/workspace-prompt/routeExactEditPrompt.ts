import type {PromptScope,PromptContext,PromptSnapshot} from './types'
import {auth,firebaseTarget} from '../firebase'
import {previewNameEdit} from '../previewNameEdit'
import {previewStyleEdit} from '../previewStyleEdit'
import {previewCopyEdit} from '../previewCopy'
import {saveVerifiedOwnerName} from '../ownerNameCommit'
import {draftContent} from '../ownerDrafts'
import {runLocalNameEdit,runLocalStyleEdit,runLocalCopyEdit} from '../localCompute'
import {saveCloudProject} from '../cloudProjects'
import {applyNameProposal} from '../localNameEdit'
import {loadProjectsState,saveProjectsState} from '../projectStorage'
import {elementGraphReference} from '../elementGraph'
import {timestampAppendedMessages} from '../chatMessageActions'
import {normalizeDojoAddress} from '../dojoEvidenceQuestion'
import {getElementLabel} from '../builderData'
export function routeExactEditPrompt({pendingAttachment,activeProject,guest,authUser,verifiedAccountReady,cloudHydratedRef,ownerNameSave,setNotice,activeProjectIdRef,currentRef,siteRef,localBuildLock,setLocalBuildBusy,cloudSnapshotRef,acknowledgedCloud,conflicts,confirmed,cloudWrites,setCloudStatus,queuePixelWave,versionsRef,setProjects,setHoverPreviewSite,setVersions,setCurrent,setMessages,setWavePulse,setPrompt,setMobilePanel,settleCloudPhase,addLog,recordCloudFailure,reconnect,formatTime,localMessagesRef,updateElementStyle,updateElementText}:Pick<PromptScope,'pendingAttachment'|'activeProject'|'guest'|'authUser'|'verifiedAccountReady'|'cloudHydratedRef'|'ownerNameSave'|'setNotice'|'activeProjectIdRef'|'currentRef'|'siteRef'|'localBuildLock'|'setLocalBuildBusy'|'cloudSnapshotRef'|'acknowledgedCloud'|'conflicts'|'confirmed'|'cloudWrites'|'setCloudStatus'|'queuePixelWave'|'versionsRef'|'setProjects'|'setHoverPreviewSite'|'setVersions'|'setCurrent'|'setMessages'|'setWavePulse'|'setPrompt'|'setMobilePanel'|'settleCloudPhase'|'addLog'|'recordCloudFailure'|'reconnect'|'formatTime'|'localMessagesRef'|'updateElementStyle'|'updateElementText'>,{incoming,text,overrideItems}:PromptContext,{snapshotItems,snapshotSite}:PromptSnapshot):boolean{
  let handled=true
  function route(){
    if(!pendingAttachment&&snapshotSite.logo&&!snapshotItems.length&&/^(?:please )?rename (?:the )?site to (?:"[^"\n]+"|“[^”\n]+”)[.!]?$/i.test(text)){
      setNotice('This site has a custom logo. Review its brand kit before changing the public text name. Nothing was changed.');return
    }
    const nameEdit=!pendingAttachment&&previewNameEdit(snapshotSite,activeProject.name,snapshotItems,text)
    if(nameEdit){
      // The authenticated branch uses only the existing owner-direct CAS and
      // verified readback. It cannot write guest storage or release namespaces.
      if(!guest||authUser||auth.currentUser){
        const user=auth.currentUser,project=activeProjectIdRef.current,version=currentRef.current,basis=JSON.stringify(snapshotSite)
        if(!user||authUser?.uid!==user.uid||!verifiedAccountReady||!cloudHydratedRef.current||firebaseTarget.mode!=='staging'||firebaseTarget.draftStorage!=='firebase-owner-direct'||ownerNameSave.current){setNotice('Verify the exact private owner workspace before renaming. No name changed.');return}
        const latestRecord=()=>{const data=cloudSnapshotRef.current,p=data.projects.find(p=>p.id===project);return p&&activeProjectIdRef.current===project?{...p,versions:data.versions,current:data.current,messages:data.messages}:null}
        const original=latestRecord(),expected=acknowledgedCloud.current.get(project)
        if(!original||original.name!==nameEdit.oldName||!expected||conflicts.current.has(project)||confirmed.current.get(project)!==draftContent(original)){setNotice('Wait for the current private site to finish saving before renaming. Your prompt is unchanged.');return}
        const originalContent=draftContent(original),lock={owner:user,project}
        const currentScope=()=>{const latest=latestRecord();return auth.currentUser===user&&cloudHydratedRef.current&&activeProjectIdRef.current===project&&currentRef.current===version&&JSON.stringify(siteRef.current)===basis&&!!latest&&draftContent(latest)===originalContent&&!conflicts.current.has(project)}
        localBuildLock.current=true;setLocalBuildBusy(true);ownerNameSave.current=lock;setNotice('Checking the exact site name on this device…')
        void(async()=>{
          let attempted=false
          try{
            const run=await runLocalNameEdit(snapshotSite,original.name,snapshotItems,text,nameEdit,project,version,user.uid)
            if(!currentScope())return
            const work=cloudWrites.current.catch(()=>{}).then(async()=>{
              if(!currentScope()||confirmed.current.get(project)!==originalContent||acknowledgedCloud.current.get(project)!==expected)throw Error('The confirmed private revision changed. Your prompt is unchanged.')
              return saveVerifiedOwnerName({...original,cloudRevision:expected},user.uid,run.edit,run.execution,text,currentScope,async next=>{attempted=true;setCloudStatus('syncing');return saveCloudProject(user,next)})
            })
            cloudWrites.current=work
            const result=await work
            if(auth.currentUser!==user)return
            const saved=result.record
            confirmed.current.set(project,draftContent(saved));acknowledgedCloud.current.set(project,saved.cloudRevision!)
            if(!result.scopeCurrent||!currentScope()){
              conflicts.current.add(project);recordCloudFailure('save',Error('Private draft changed during the confirmed rename; reopen the saved workspace.'),project)
              if(activeProjectIdRef.current===project)setNotice('The private rename was saved, but this editor changed. Reopen your saved site before another edit.');return
            }
            const nextSite=saved.versions[saved.current].site
            queuePixelWave(siteRef.current,nextSite);versionsRef.current=saved.versions;currentRef.current=saved.current;siteRef.current=nextSite
            setProjects(prev=>prev.map(p=>p.id===project?saved:p));setHoverPreviewSite(null);setVersions(saved.versions);setCurrent(saved.current);setMessages(saved.messages);setWavePulse(p=>p+1)
            setPrompt(previous=>previous.trim()===incoming||normalizeDojoAddress(previous)===text?'':previous);setMobilePanel('preview');setNotice('Renamed site and brand · private save confirmed');settleCloudPhase('save',undefined,project);addLog('info','Dojo local name','Exact private site name and visible text brand saved; no release changed.','site-root')
          }catch(error){if(auth.currentUser===user){if(attempted){conflicts.current.add(project);recordCloudFailure('save',error,project)}if(activeProjectIdRef.current===project)setNotice(error instanceof Error?error.message:'Private rename save could not be confirmed. Review the saved project before retrying.')}}
          finally{if(ownerNameSave.current===lock)ownerNameSave.current=null;localBuildLock.current=false;setLocalBuildBusy(false);if(auth.currentUser===user)reconnect(n=>n+1)}
        })();return
      }
      const project=activeProjectIdRef.current,version=currentRef.current,basis=JSON.stringify(snapshotSite),oldName=activeProject.name
      const currentScope=()=>!auth.currentUser&&activeProjectIdRef.current===project&&currentRef.current===version&&JSON.stringify(siteRef.current)===basis
      localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Checking the exact site name on this device…')
      void(async()=>{
        try{
          const run=await runLocalNameEdit(snapshotSite,oldName,snapshotItems,text,nameEdit,project,version,null)
          if(!currentScope())return
          const stored=loadProjectsState(),record=stored.projects.find(p=>p.id===project)
          if(stored.activeId!==project||!record||record.name!==oldName||record.current!==version||JSON.stringify(record.versions[version]?.site)!==basis||JSON.stringify(record.versions)!==JSON.stringify(versionsRef.current)||JSON.stringify(record.messages)!==JSON.stringify(localMessagesRef.current))throw Error('The saved project changed. Your prompt is unchanged; reopen the current draft.')
          const nextSite=applyNameProposal(snapshotSite,run.edit),previous=versionsRef.current[version]?.capabilityBindings
          const nextVersions=[...versionsRef.current,{site:nextSite,label:'Renamed site and brand',time:formatTime(),elementGraph:elementGraphReference(),...(previous?{capabilityBindings:previous}:{})}]
          const priorMessages=localMessagesRef.current,nextMessages=timestampAppendedMessages(priorMessages,[...priorMessages,{prompt:text,reply:`Renamed this draft and its text brand to ${run.edit.name}. The headline, page paths and any published link are unchanged. Local CPU Neo checked the name and Dojo verified its renderer.`,versionIndex:nextVersions.length-1,localNameExecution:run.execution}],Date.now())
          const nextRecord={...record,name:run.edit.name,versions:nextVersions,current:nextVersions.length-1,messages:nextMessages,updatedAt:new Date().toISOString()}
          const nextRecords=stored.projects.map(p=>p.id===project?nextRecord:p)
          saveProjectsState(nextRecords,project)
          const readback=loadProjectsState(),saved=readback.projects.find(p=>p.id===project)
          if(readback.activeId!==project||JSON.stringify(saved)!==JSON.stringify(nextRecord))throw Error('Exact private rename save could not be confirmed. Review the saved project before retrying.')
          queuePixelWave(siteRef.current,nextSite);versionsRef.current=nextVersions;currentRef.current=nextVersions.length-1;siteRef.current=nextSite
          setProjects(readback.projects);setHoverPreviewSite(null);setVersions(nextVersions);setCurrent(nextVersions.length-1);setMessages(nextMessages);setWavePulse(p=>p+1)
          setPrompt(previous=>previous.trim()===incoming||normalizeDojoAddress(previous)===text?'':previous);setMobilePanel('preview');setNotice('Renamed site and brand');addLog('info','Dojo local name','Exact site name and visible text brand saved; no release changed.','site-root')
        }catch(err){if(currentScope())setNotice(err instanceof Error?err.message:'Local name verification unavailable. Your prompt is unchanged.')}
        finally{localBuildLock.current=false;setLocalBuildBusy(false)}
      })();return
    }

    const styleEdit = !pendingAttachment && previewStyleEdit(snapshotSite,snapshotItems,text)
    if(styleEdit){
      const ownerUser=auth.currentUser,owner=ownerUser?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,basis=JSON.stringify(snapshotSite)
      if(owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){setNotice('Verify the current owner workspace before editing. Your prompt is unchanged.');return}
      const currentScope=()=>auth.currentUser===ownerUser&&activeProjectIdRef.current===project&&currentRef.current===version&&JSON.stringify(siteRef.current)===basis&&(!owner||cloudHydratedRef.current)
      localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Checking the exact color edit on this device…')
      void (async()=>{
        try{
          const run=await runLocalStyleEdit(snapshotSite,snapshotItems,text,styleEdit,project,version,owner)
          if(!currentScope())return
          updateElementStyle(run.edit.id,{color:run.edit.value},getElementLabel(run.edit.id))
          setPrompt(previous=>previous.trim()===incoming||normalizeDojoAddress(previous)===text?'':previous);setMobilePanel('preview')
          setMessages(prev=>[...prev,{prompt:text,reply:`Updated the ${getElementLabel(run.edit.id).toLowerCase()} color in your draft. Local CPU Neo checked the exact color and Dojo verified its renderer. You can undo this change.`,versionIndex:currentRef.current,localStyleExecution:run.execution}])
        }catch(err){if(currentScope())setNotice(err instanceof Error?err.message:'Local color verification unavailable. Your prompt is unchanged.')}
        finally{localBuildLock.current=false;setLocalBuildBusy(false)}
      })()
      return
    }

    const copyEdit = !pendingAttachment && previewCopyEdit(snapshotSite, snapshotItems, text)
    if (copyEdit) {
      const ownerUser=auth.currentUser,owner=ownerUser?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,basis=JSON.stringify(snapshotSite)
      if(owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){setNotice('Verify the current owner workspace before editing. Your prompt is unchanged.');return}
      const currentScope=()=>auth.currentUser===ownerUser&&activeProjectIdRef.current===project&&currentRef.current===version&&JSON.stringify(siteRef.current)===basis&&(!owner||cloudHydratedRef.current)
      localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Checking the literal text edit on this device…')
      void (async()=>{
        try{
          const run=await runLocalCopyEdit(snapshotSite,snapshotItems,text,copyEdit,project,version,owner)
          if(!currentScope())return
          updateElementText(run.edit.id,run.edit.text)
          setPrompt(previous=>previous.trim()===incoming||normalizeDojoAddress(previous)===text?'':previous)
          setMobilePanel('preview')
          setMessages(prev=>[...prev,{prompt:text,reply:`Updated the ${getElementLabel(run.edit.id).toLowerCase()} in your draft. Local CPU Neo checked this exact text replacement; Dojo verified it. You can undo this change.`,versionIndex:currentRef.current,localCopyExecution:run.execution}])
        }catch(err){if(currentScope())setNotice(err instanceof Error?err.message:'Local text verification unavailable. Your prompt is unchanged.')}
        finally{localBuildLock.current=false;setLocalBuildBusy(false)}
      })()
      return
    }

    handled=false
  }
  route()
  return handled
}
