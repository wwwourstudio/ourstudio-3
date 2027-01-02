import type {AdminDojoDispatchContext} from './dispatchTypes'
import {auth} from '../firebase'
import {isGithubAuditRequest,parseGithubAuditIntent,githubAuditReply} from '../neoGithubAudit'
import {runGithubAudit} from '../neoGithubAuditClient'
import {nativeNeoTeacherIntent,nativeNeoTeacherHelp,runNativeNeoTeacher} from '../nativeNeoChat'
import {isGraphAuditCommand,registeredAuditTask,selectNextRegisteredAudit} from '../ownerGraphAuditContract'
import {addedAdminTask} from '../adminTaskSelection'
import {runOwnerGraphAudit} from '../ownerGraphAuditClient'
/** Existing read-only GitHub audit, native proposal and graph audit. */
export function auditDispatch({ownerGraphUser,setRows,setBusy,mounted,controller,setGithubWorking,setNativeWorking,getToken,setAuditWorking,setAuditProgress}:AdminDojoDispatchContext,text:string,displayQuestion:string,c:AbortController){
  if(ownerGraphUser&&isGithubAuditRequest(text)){return (async()=>{
   const question=text.trim(),intent=/^(?:please\s+)?(?:audit|inspect|fix|repair|check)\s+github$/i.test(question)?{repo:'wwwourstudio/ourstudio-3',pr:null}:parseGithubAuditIntent(question)
   if(!intent){setRows(old=>[...old,{question:displayQuestion,reply:'Enter an exact public owner/repository or PR number. I will read its GitHub checks before proposing any repair.',nodes:[]}]);setBusy(false);return true}
   const hidden=()=>{if(document.visibilityState!=='visible')c.abort()},current=()=>mounted.current&&!c.signal.aborted&&auth.currentUser===ownerGraphUser&&ownerGraphUser.emailVerified
   document.addEventListener('visibilitychange',hidden);setGithubWorking(true)
   try{const access=await import('../firebaseOwnerAdminGraph').then(a=>a.checkOwnerAdminGraphAccess(ownerGraphUser));if(!current())return true;if(!access)throw Error('Current owner access unavailable.');const receipt=await runGithubAudit(intent,c.signal);if(current())setRows(old=>[...old,{question:displayQuestion,reply:githubAuditReply(receipt),nodes:[],githubAuditReceipt:receipt}])}
   catch(e){if(current())setRows(old=>[...old,{question:displayQuestion,reply:e instanceof Error?e.message:'GitHub audit unavailable. No source changed.',nodes:[]}])}
   finally{document.removeEventListener('visibilitychange',hidden);if(mounted.current&&controller.current===c){setGithubWorking(false);setBusy(false)}}return true})()
  }
  const nativeIntent=nativeNeoTeacherIntent(text)
  if(nativeIntent.kind!=='other'){return (async()=>{
   const question=text.trim()
   if(!ownerGraphUser||nativeIntent.kind==='clarify'){setRows(old=>[...old,{question:displayQuestion,reply:ownerGraphUser?nativeNeoTeacherHelp:'The native GPU proposal is available only in the authorized OurStudio owner workspace.',nodes:[]}]);setBusy(false);return true}
   const current=()=>mounted.current&&!c.signal.aborted&&auth.currentUser===ownerGraphUser&&ownerGraphUser.emailVerified
   setNativeWorking(true);setRows(old=>[...old,{question:displayQuestion,reply:'Neo is running the measured-state proposal on your local GPU. No website or source will be changed.',nodes:[]}])
   try{const result=await runNativeNeoTeacher(nativeIntent.state,{getToken,isCurrent:current,signal:c.signal});if(current())setRows(old=>[...old,{question:'',reply:'Native Metal: '+result.dispatches+' GPU dispatches checked against Rust CPU. Teacher proposal: '+result.subject+'. Proposal only; no source change. Receipt '+result.receiptSha256+'.',nodes:[]}])}
   catch(e){if(current())setRows(old=>[...old,{question:'',reply:e instanceof Error?e.message:'The local GPU proposal did not complete.',nodes:[]}])}
   finally{if(mounted.current&&!c.signal.aborted){setNativeWorking(false);setBusy(false)}}return true})()
  }
  if(ownerGraphUser&&!isGraphAuditCommand(text)&&/^(?:please )?(?:audit|check|verify)\b.*\b(?:dependency graph|dependencies|graph topology)\b/i.test(text.trim())){
   setRows(old=>[...old,{question:displayQuestion,reply:'Which exact action do you want? Use “Audit dependency graph” for the checked read-only topology audit; ask for source changes separately. No worker has been dispatched.',nodes:[]}]);setBusy(false);return true
  }
  if(ownerGraphUser&&isGraphAuditCommand(text)){return (async()=>{
   setAuditWorking(true)
   const question=text.trim(),current=()=>mounted.current&&!c.signal.aborted&&auth.currentUser===ownerGraphUser&&ownerGraphUser.emailVerified
   try{
    const [a,archive]=await Promise.all([import('../firebaseOwnerAdminGraph'),import('../ownerGraphAuditStore')]),before=await a.readOwnerAdminGraph(ownerGraphUser);if(!current())return true
    const selected=await selectNextRegisteredAudit(before,id=>archive.readCompletedGraphAuditReceipt(before,id,ownerGraphUser.uid,current),current);if(!current())return true
    if(selected.kind==='blocked')throw Error(selected.reason)
    if(selected.kind==='complete'){setAuditProgress(old=>({...old,[selected.taskId]:'complete'}));setRows(old=>[...old,{question:displayQuestion,reply:'The existing original audit task already has an independently verified historical receipt. No duplicate task was created.',nodes:[]}]);return true}
    const existing=selected.kind==='run'?before.nodes.find(n=>n.id===selected.taskId):undefined;if(selected.kind==='run'&&!existing)throw Error('Exact original audit task disappeared.');const g=existing?before:await a.addOwnerAdminTask(ownerGraphUser,question),created=existing?{node:existing}:addedAdminTask(before,g,question)
    if(!current())return true
    if(!created||!registeredAuditTask(g,created.node.id))throw Error('Exact original audit task dependency topology unavailable. No worker assigned.')
    setRows(old=>[...old,{question:displayQuestion,reply:(existing?'Reused the existing audit workflow task.':'Saved the audit in your private dependency graph.')+' Worker Atlas is checking that exact graph now.',nodes:[]},{question:'',speaker:'Neo · Atlas',reply:'Assigned the exact owner graph audit.',nodes:[]}]);window.dispatchEvent(new Event('ourstudio-private-queue-changed'))
    const receipt=await runOwnerGraphAudit({graph:g,taskId:created.node.id,uid:ownerGraphUser.uid,current,readFresh:()=>a.readOwnerAdminGraph(ownerGraphUser),signal:c.signal,onProgress:p=>{if(current()&&p.taskId===created.node.id&&p.phase!=='complete')setAuditProgress(old=>({...old,[p.taskId]:p.phase}));if(current()&&p.phase==='verifier')setRows(old=>[...old,{question:'',speaker:'Neo · Atlas',reply:'Returned the actual graph audit result.',nodes:[]},{question:'',speaker:'Verifier · Vera',reply:'Independently checking the same graph.',nodes:[]}])}})
    if(!current())return true;const fresh=await a.readOwnerAdminGraph(ownerGraphUser),saved=await archive.readCompletedGraphAuditReceipt(fresh,created.node.id,ownerGraphUser.uid,current);if(!current()||!saved||saved.taskId!==created.node.id||saved.receiptDigest!==receipt.receiptDigest)throw Error('Exact original audit receipt readback unavailable. No completion inferred.');setAuditProgress(old=>({...old,[created.node.id]:'complete'}));window.dispatchEvent(new Event('ourstudio-private-queue-changed'))
    if(current())setRows(old=>[...old,{question:'',speaker:'Verifier · Vera',reply:'Local audit complete: '+receipt.neo.result.nodes+' nodes, '+receipt.neo.result.leaves+' leaves and '+receipt.neo.result.prerequisites+' prerequisite edges checked. Both workers agreed; encrypted receipt saved. No source change; operator verification remains separate.',nodes:[]}])
   }catch(e){if(current())setRows(old=>[...old,{question:displayQuestion,reply:e instanceof Error?e.message:'Graph audit did not complete.',nodes:[]}])}
   finally{if(mounted.current&&!c.signal.aborted){setBusy(false);setAuditWorking(false)}}return true})()
  }
 return false
}
