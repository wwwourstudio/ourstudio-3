import type {AdminDojoDispatchContext} from './dispatchTypes'
import {auth} from '../firebase'
import {parseSourceLabelRequest,resemblesSourceLabelRequest,explicitSourceTodoRequest,sourceLabelHelp} from '../dojoSourceLabelRequest'
import {parseOwnerCiImportRequest} from '../ownerCiImport'
import {protectedChatIntent} from '../protectedChatIntent'
import {addedAdminTask} from '../adminTaskSelection'
import {queueExecutionStatuses} from '../queueExecutionStatus'
import {makeAdminManifest} from '../adminHealthContract'
/** Last-resort scoped source intent or private task/conversation admission. */
export async function queueDispatch({ownerGraphUser,onSourceImportRequest,onSourceLabelRequest,setRows,mounted,getToken,request,mode,setFailed,setReady,setBusy}:AdminDojoDispatchContext,text:string,displayQuestion:string,c:AbortController){
  try{
   const question=text.trim(),sourceLabel=parseSourceLabelRequest(question),sourceImport=parseOwnerCiImportRequest(question),explicitTodo=explicitSourceTodoRequest(question)
   if(!explicitTodo&&sourceImport){if(!ownerGraphUser||!onSourceImportRequest){setRows(old=>[...old,{question:displayQuestion,reply:'Protected source access unavailable. No source changed.',nodes:[]}]);return}const access=await import('../firebaseOwnerAdminGraph').then(a=>a.checkOwnerAdminGraphAccess(ownerGraphUser));if(!mounted.current||c.signal.aborted||auth.currentUser!==ownerGraphUser)return;if(!access){setRows(old=>[...old,{question:displayQuestion,reply:'Protected source access unavailable. No source changed.',nodes:[]}]);return}setRows(old=>[...old,{question:displayQuestion,reply:'Dojo will verify one unresolved import in the selected source. Main stays unchanged.',nodes:[]}]);onSourceImportRequest(sourceImport);return}
   if(!explicitTodo&&/\bfix\s+(?:the\s+|this\s+)?unresolved\s+import\b/i.test(question)){setRows(old=>[...old,{question:displayQuestion,reply:'Choose a source file or say Fix the unresolved import in src/your-file.ts. No to-do was added.',nodes:[]}]);return}
   if(!explicitTodo&&sourceLabel){
    // A real source request enters the exact owner-scoped browser worker path;
    // it must never be admitted into the Firebase planned-task queue first.
    if(!ownerGraphUser||!onSourceLabelRequest){setRows(old=>[...old,{question:displayQuestion,reply:'The protected source editor is unavailable. No source or to-do item was changed.',nodes:[]}]);return}
    const access=await import('../firebaseOwnerAdminGraph').then(a=>a.checkOwnerAdminGraphAccess(ownerGraphUser))
    if(!mounted.current||c.signal.aborted||auth.currentUser!==ownerGraphUser)return
    if(!access){setRows(old=>[...old,{question:displayQuestion,reply:'The protected source editor is unavailable. No source or to-do item was changed.',nodes:[]}]);return}
    setRows(old=>[...old,{question:displayQuestion,reply:'Dojo is preparing the exact '+(sourceLabel.kind==='className'?'static style class':'label')+' change in the browser from pinned public source. Main and the live site remain unchanged.',nodes:[]}]);onSourceLabelRequest(sourceLabel);return
   }
   if(!explicitTodo&&resemblesSourceLabelRequest(question)){setRows(old=>[...old,{question:displayQuestion,reply:'Which exact visible label or static style class should change? '+sourceLabelHelp+' No source or to-do was changed.',nodes:[]}]);return}
   const intent=protectedChatIntent(question)
   if(intent.kind==='local'){setRows(old=>[...old,{question:displayQuestion,reply:intent.reply,nodes:[]}]);return}
   if(ownerGraphUser){const a=await import('../firebaseOwnerAdminGraph');const status=intent.kind==='status';const before=await a.readOwnerAdminGraph(ownerGraphUser);const g=status?before:await a.addOwnerAdminTask(ownerGraphUser,question);const created=status?null:addedAdminTask(before,g,question);if(!mounted.current||c.signal.aborted)return;const states=queueExecutionStatuses(g.nodes),counts=[...states.values()].reduce((v,status)=>{v[status]=(v[status]??0)+1;return v},{} as Record<string,number>);const reply=status?'Cloud graph: '+g.nodes.length+' dependencies · '+(counts.verified??0)+' complete · '+(counts.working??0)+' working · '+(counts.error??0)+' errors. Compiler, hosting and live release are not inferred from this graph.':'Added to your private dependency graph as a planned task.'+(created?' '+created.plannedLeaves+' planned prerequisite leaves under '+created.node.label+'.':'')+' No source change or Neo execution has been reported.';setRows(old=>[...old,{question:displayQuestion,reply,nodes:[]}]);if(!status)window.dispatchEvent(new Event('ourstudio-private-queue-changed'));return}

   const result=await request(getToken,'/chat',text.trim(),c.signal)
   if(c.signal.aborted||!mounted.current)return
   if(typeof result.reply!=='string'||result.reply.length>1000||!Array.isArray(result.nodes))throw Error()
   // Server response is allowlisted; client never renders custom HTML or arbitrary link targets.
   const ids=new Set(result.nodes.map((n:unknown)=>n&&typeof n==='object'&&'id' in n?n.id:null))
   const nodes=makeAdminManifest(result.nodes,mode.current).nodes.filter(n=>ids.has(n.id))
   setRows(old=>[...old,{question:displayQuestion,reply:result.reply,nodes}]);if(result.queueChanged===true)window.dispatchEvent(new Event('ourstudio-private-queue-changed'))
  }catch(error){if(mounted.current&&!c.signal.aborted){if(ownerGraphUser&&((error as {code?:string})?.code!=='permission-denied'))setRows(old=>[...old,{question:displayQuestion,reply:'Private graph request could not be completed. '+(error instanceof Error?error.message:'Please retry.'),nodes:[]}]);else{setFailed(true);setReady(false);setRows([])}}}
  finally{if(mounted.current&&!c.signal.aborted)setBusy(false)}
}
