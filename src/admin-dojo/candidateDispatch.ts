import type {AdminDojoDispatchContext} from './dispatchTypes'
import {auth} from '../firebase'
import {parseSourceLeafIntent} from '../dojoSourceLeafPlan'
import {planComponentCodeRequest} from '../dojoComponentGraph'
import {asksEngineeringNotes,dojoEngineeringNotesReply} from '../dojoEngineeringNotes'
import {sourceCandidateActions} from './sourceCandidateActions'
/** Existing qualified candidate, engineering and selected leaf actions. */
export function candidateDispatch(context:AdminDojoDispatchContext,text:string,displayQuestion:string){
 const {ownerGraphUser,sourceSite,moduleGraph,setInput,setRows,controller,setBusy,setLeafRunning,setLeafEvents,setLeafCandidate,setLeafBefore,setLeafCompile,mounted,onComponentGraphCreated,onStressLeaf,onRepairFault,liveFault}=context,{executeLeafCandidate}=sourceCandidateActions(context)
   const generic=parseSourceLeafIntent(text)
  if(ownerGraphUser&&sourceSite&&(/^edit source leaves?[:\n]/i.test(text)||generic)){
   setInput('');if(!generic||!moduleGraph){setRows(old=>[...old,{question:displayQuestion,reply:'Audit source code, then Find source leaf <name>. Send Edit source leaves: {"edits":[{"id":"source-function:src/...:offset","code":"exact replacement source"}]}. No source changed.',nodes:[]}]);return true}
   return (async()=>{const user=ownerGraphUser,c=new AbortController();controller.current=c;setBusy(true);setLeafRunning(true);setLeafEvents([]);setLeafCandidate(null);setLeafBefore({});setLeafCompile(null)
   const current=()=>mounted.current&&!c.signal.aborted&&auth.currentUser===user
   setRows(old=>[...old,{question:displayQuestion,reply:'Dojo is binding the supplied code proposal to exact source graph leaves; Neo will write only assigned ranges.',nodes:[]}])
   try{await executeLeafCandidate(moduleGraph,generic.edits,user,c,current)}catch(e){if(current())setRows(old=>[...old,{question:'',reply:e instanceof Error?e.message:'Source leaf plan unavailable.',nodes:[]}])}finally{if(mounted.current&&controller.current===c){setBusy(false);setLeafRunning(false)}}return true})()
  }
 const newComponent=planComponentCodeRequest(text)
  if(ownerGraphUser&&sourceSite&&newComponent){
   setInput('');if(newComponent.kind==='clarify'){setRows(old=>[...old,{question:displayQuestion,reply:newComponent.question,nodes:[]}]);return true}
   return (async()=>{const user=ownerGraphUser,c=new AbortController();controller.current=c;setBusy(true);const current=()=>mounted.current&&!c.signal.aborted&&auth.currentUser===user
   setRows(old=>[...old,{question:displayQuestion,reply:'Dojo planned '+newComponent.graph.leaves.length+' reusable component code leaves. Assigning scoped Neo workers…',nodes:[]}])
   try{const output=await import('../runNeoComponentGraph').then(m=>m.runNeoComponentGraph(sourceSite,'system:ourstudio',0,user.uid,newComponent.graph,current,c.signal,moduleGraph?.revision,event=>{if(current())setRows(old=>[...old,{question:'',reply:event.message,speaker:event.speaker,nodes:[]}])}));if(current()){onComponentGraphCreated?.({graph:newComponent.graph,files:output.files,planDigest:output.report.planDigest});setRows(old=>[...old,{question:'',reply:'Neo produced '+output.files.length+' new modular TSX files. '+output.report.workerStarts+' observed worker starts; leaf source checked independently. These are code candidates, not a compiled or published source change.\n\n'+output.files.map(f=>f.path+'\n'+f.code).join('\n'),nodes:[]}])}}catch(e){if(current())setRows(old=>[...old,{question:'',reply:e instanceof Error?e.message:'Component leaf generation unavailable.',nodes:[]}])}finally{if(current())setBusy(false)}return true})()
  }
  if(asksEngineeringNotes(text)){setInput('');setRows(old=>[...old,{question:displayQuestion,reply:dojoEngineeringNotesReply(),nodes:[]}]);return true}
  if(ownerGraphUser&&/^(?:stress|break) (?:the )?selected leaf[.!]?$/i.test(text.trim())){setInput('');const admitted=onStressLeaf?.()===true;setRows(old=>[...old,{question:displayQuestion,reply:admitted?'Owner-only live stress action requested. Checking the actual rendered graph for the missing leaf.':'Select a qualified isolated source leaf first. No fault created.',nodes:[]}]);return true}
  if(ownerGraphUser&&/^(?:repair|restore|fix) (?:the )?(?:broken|stressed|selected) leaf[.!]?$/i.test(text.trim())&&liveFault){setInput('');const admitted=onRepairFault?.()===true;setRows(old=>[...old,{question:displayQuestion,reply:admitted?'Restoring the exact rendered source leaf. Waiting for the graph to observe it.':'Fault restoration unavailable.',nodes:[]}]);return true}
 return false
}
