import {auth} from '../firebase'
import type {AdminDojoDispatchContext} from './dispatchTypes'
import {parseSourceStyleIntent,sourceStyleLabel} from '../sourceStyleSynthesis'
import {readBrowserSourceSnapshot,readBrowserSourceFile} from '../browserSystemSource'
import {synthesizeOwnerSourceStyle} from '../ownerSourceCiClient'
import {bindSourceStyle} from '../sourceStyleBinding'
import {executeGraphOperationChat} from '../dojoGraphOperationChat'
import {SOURCE_LEAF_OPERATION_TARGET} from '../sourceLeafOperationDescriptor'
import type {StoredLeafCandidate} from '../ownerDojoTranscript'
import type {SourceLeafEvent} from '../runDojoSourceLeafPlan'
export function sourceStyleDispatch(context:AdminDojoDispatchContext,text:string,question:string){
 const intent=parseSourceStyleIntent(text)
 if(!intent)return false
 const label=sourceStyleLabel(intent)
 const {ownerGraphUser:user,sourceSite,moduleGraph:graph,matrixGraphRevision,controller,mounted,setInput,setBusy,setRows,setLeafRunning,setLeafCandidate,setLeafBefore,setLeafCompile,setLeafEvents,memoryReady}=context
 setInput('')
 if(!user?.emailVerified||!sourceSite||!graph||!memoryReady||matrixGraphRevision===undefined){setRows(old=>[...old,{question,reply:'Audit source code and open the owner graph before exact '+label+' synthesis. No worker assigned.',nodes:[]}]);return true}
 return (async()=>{
 const c=new AbortController();controller.current=c;setBusy(true);setLeafRunning(true);setLeafEvents([])
 const current=()=>mounted.current&&!c.signal.aborted&&auth.currentUser===user
 const report=(reply:string,speaker?:string)=>{if(current())setRows(old=>[...old,{question:'',reply,speaker,nodes:[]}])}
 setRows(old=>[...old,{question,reply:'Checking the exact static '+label+' target against the pinned source graph. No source changed.',nodes:[]}])
 try{
 const snapshot=await readBrowserSourceSnapshot(c.signal);if(snapshot.revision!==graph.revision||snapshot.tree!==graph.tree||!current())throw Error('Source audit is stale. Audit current source before synthesis.')
 const q={...intent,revision:graph.revision,tree:graph.tree},file=await readBrowserSourceFile(snapshot,q.path,c.signal),receipt=await synthesizeOwnerSourceStyle(user,q,c.signal)
 const edit=await bindSourceStyle(q,receipt,file,graph,user.uid);if(!edit||!current())throw Error('Exact typed '+label+' token and source-region evidence did not verify. No worker assigned.')
 report('Dojo synthesized the single '+label+' token change in '+edit.id+'. '+edit.before+' → '+edit.after+'. Assigning Neo to the exact graph-bound source operation.')
 let stored:StoredLeafCandidate|undefined
 const options={sourceSite,expectedMatrixRevision:matrixGraphRevision,onLeafEvent:(event:SourceLeafEvent)=>{if(current()){setLeafEvents(old=>[...old,event]);setRows(old=>[...old,{question:'',speaker:event.speaker,reply:event.message,trace:event,nodes:[]}])}},onLeafCandidate:(record:StoredLeafCandidate)=>{stored=record;if(current()){setLeafCandidate(record.candidate);setLeafBefore(record.before);setLeafCompile(record.receipt??null)}}}
 await executeGraphOperationChat({kind:'graph-operation-run',leaf:SOURCE_LEAF_OPERATION_TARGET,input:{schema:'ourstudio.source-leaf-replacement.v1',edits:[{id:edit.id,code:edit.code}]}},user,graph,current,c.signal,report,options)
 if(!stored?.binding||!current())throw Error('Neo candidate receipt unavailable.')
 await executeGraphOperationChat({kind:'graph-operation-compile-source',digest:stored.binding.candidateDigest},user,graph,current,c.signal,report,options)
 }catch(e){report(e instanceof Error?e.message:'Exact source style synthesis unavailable. No source changed.')}finally{if(mounted.current&&controller.current===c){setBusy(false);setLeafRunning(false)}}
 return true
 })()
}
