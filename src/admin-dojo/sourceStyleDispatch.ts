import {auth} from '../firebase'
import type {AdminDojoDispatchContext} from './dispatchTypes'
import {parseSourceStyleIntent,sourceStyleLabel} from '../sourceStyleSynthesis'
import {readBrowserSourceSnapshot,readBrowserSourceFile} from '../browserSystemSource'
import {synthesizeOwnerSourceStyle} from '../ownerSourceCiClient'
import {bindSourceStyle} from '../sourceStyleBinding'
import {selectedStyleTarget,sameSelectedStyleTarget,parseSelectedSourceStyle,resemblesSelectedSourceStyle,selectedStyleConfirmation,selectionMatchesSource,selectedStyleReviewDigest,type SelectedStyleReview,selectedTextTarget,sameSelectedTextTarget,parseSelectedSourceText,resemblesSelectedSourceText,selectedTextConfirmation,selectedTextReviewDigest,bindSelectedSourceText,type SelectedTextReview} from '../selectedSourceStyleReview'
import {executeGraphOperationChat} from '../dojoGraphOperationChat'
import {SOURCE_LEAF_OPERATION_TARGET} from '../sourceLeafOperationDescriptor'
import type {StoredLeafCandidate} from '../ownerDojoTranscript'
import type {SourceLeafEvent} from '../runDojoSourceLeafPlan'
export function sourceStyleDispatch(context:AdminDojoDispatchContext,text:string,question:string){
 const textResult=sourceTextDispatch(context,text,question);if(textResult)return textResult
 const {ownerGraphUser:user,sourceSite,moduleGraph:graph,matrixGraphRevision,controller,mounted,setInput,setBusy,setRows,setLeafRunning,setLeafCandidate,setLeafBefore,setLeafCompile,setLeafEvents,memoryReady,selectedStyleReview,latestSelectedSourceElement}=context
 const direct=parseSourceStyleIntent(text),confirmation=selectedStyleConfirmation(text),selectedRequest=resemblesSelectedSourceStyle(text),confirmationRequest=/^confirm selected style change\b/i.test(text.trim())
 if(!direct&&!selectedRequest&&!confirmationRequest&&!confirmation)return false
 const target=selectedStyleTarget(latestSelectedSourceElement.current),review=confirmation&&selectedStyleReview.current&&!('kind' in selectedStyleReview.current)?selectedStyleReview.current:null
 const intent=direct??(selectedRequest&&target?parseSelectedSourceStyle(text,target):null)??review?.query
 setInput('')
 const reply=(message:string)=>{setRows(old=>[...old,{question,reply:message,nodes:[]}]);return true}
 if(confirmationRequest&&(!review||confirmation!==review.digest))return reply('That selected style review is not current. Select the exact element and request the change again. No worker assigned.')
 if(selectedRequest&&!intent){selectedStyleReview.current=null;return reply('Select an actual source-backed element with an authored data-el marker and supported static style. Specify font size 10–48px, text/background color as #RRGGBB, or gap 0–64px. No worker assigned.')}
 if(!intent)return reply('An exact typed source-style request is required. No worker assigned.')
 const label=sourceStyleLabel(intent)
 if(!user?.emailVerified||!sourceSite||!graph||!memoryReady||matrixGraphRevision===undefined)return reply('Audit source code and open the owner graph before exact '+label+' synthesis. No worker assigned.')
 if(review&&(review.owner!==user.uid||review.matrixRevision!==matrixGraphRevision||!sameSelectedStyleTarget(target,review.selection)||review.query.revision!==graph.revision||review.query.tree!==graph.tree)){selectedStyleReview.current=null;return reply('Selected element, owner, source or graph changed since review. Request a fresh review. No worker assigned.')}
 if(selectedRequest||confirmation)selectedStyleReview.current=null
 return (async()=>{
 const c=new AbortController();controller.current=c;setBusy(true)
 const current=()=>mounted.current&&!c.signal.aborted&&auth.currentUser===user
 const selectionCurrent=()=>!target||sameSelectedStyleTarget(selectedStyleTarget(latestSelectedSourceElement.current),target)
 const report=(reply:string,speaker?:string)=>{if(current())setRows(old=>[...old,{question:'',reply,speaker,nodes:[]}])}
 setRows(old=>[...old,{question,reply:'Checking the exact static '+label+' target against the pinned source graph. No source changed.',nodes:[]}])
 try{
 const snapshot=await readBrowserSourceSnapshot(c.signal);if(snapshot.revision!==graph.revision||snapshot.tree!==graph.tree||!current())throw Error('Source audit is stale. Audit current source before synthesis.')
 const q={...intent,revision:graph.revision,tree:graph.tree},file=await readBrowserSourceFile(snapshot,q.path,c.signal)
 const receipt=review?review.receipt:await synthesizeOwnerSourceStyle(user,q,c.signal)
 const edit=await bindSourceStyle(q,receipt,file,graph,user.uid);if(!edit||!current())throw Error('Exact typed '+label+' token and source-region evidence did not verify. No worker assigned.')
 if((selectedRequest||review)&&(!target||!selectionCurrent()||!selectionMatchesSource(target,file,receipt)))throw Error('The rendered selection does not match the exact current static source target. No worker assigned.')
 if(selectedRequest&&!review&&target){
 const data:Omit<SelectedStyleReview,'digest'>={nonce:crypto.randomUUID(),owner:user.uid,matrixRevision:matrixGraphRevision,selection:target,query:q,receipt,leafId:edit.id}
 const digest=await selectedStyleReviewDigest(data);if(!current()||!selectionCurrent())throw Error('Selected source changed before review. No worker assigned.')
 selectedStyleReview.current={...data,digest}
 const confirm='Confirm selected style change: '+digest
 report('Review selected '+label+' change. Confirm below to prepare and compile the candidate. Nothing is published. No worker assigned.')
 report('Exact reviewed source in '+target.path+' · '+edit.id+'. '+edit.before+' → '+edit.after+'. Current source SHA-256 '+receipt.sourceSha256+'. No source changed. Exact confirmation: '+confirm)
 setInput(confirm);return
 }
 if(review&&(review.leafId!==edit.id||review.digest!==await selectedStyleReviewDigest(review)||!selectionCurrent()||!current()))throw Error('Selected style review bytes or scope changed. No worker assigned.')
 report('Dojo synthesized the single '+label+' token change in '+edit.id+'. '+edit.before+' → '+edit.after+'. Assigning Neo to the exact graph-bound source operation.')
 setLeafRunning(true);setLeafEvents([])
 let stored:StoredLeafCandidate|undefined
 const options={sourceSite,expectedMatrixRevision:matrixGraphRevision,onLeafEvent:(event:SourceLeafEvent)=>{if(current()){setLeafEvents(old=>[...old,event]);setRows(old=>[...old,{question:'',speaker:event.speaker,reply:event.message,trace:event,nodes:[]}])}},onLeafCandidate:(record:StoredLeafCandidate)=>{stored=record;if(current()){setLeafCandidate(record.candidate);setLeafBefore(record.before);setLeafCompile(record.receipt??null)}}}
 await executeGraphOperationChat({kind:'graph-operation-run',leaf:SOURCE_LEAF_OPERATION_TARGET,input:{schema:'ourstudio.source-leaf-replacement.v1',edits:[{id:edit.id,code:edit.code}]}},user,graph,current,c.signal,report,options)
 if(!stored?.binding||!current())throw Error('Neo candidate receipt unavailable.')
 // Confirmed graph operation already checks this exact candidate once.
 }catch(e){report(e instanceof Error?e.message:'Exact source style synthesis unavailable. No source changed.')}finally{if(mounted.current&&controller.current===c){setBusy(false);setLeafRunning(false)}}
 return true
 })()
}

/** Selected text uses existing scoped native locator and exact leaf executor.
 * The review commits both the selected rendered anchor and the exact candidate. */
function sourceTextDispatch(context:AdminDojoDispatchContext,text:string,question:string){
 const {ownerGraphUser:user,sourceSite,moduleGraph:graph,matrixGraphRevision,controller,mounted,setInput,setBusy,setRows,setLeafRunning,setLeafCandidate,setLeafBefore,setLeafCompile,setLeafEvents,memoryReady,selectedStyleReview,latestSelectedSourceElement}=context
 const confirmation=selectedTextConfirmation(text),selectedRequest=resemblesSelectedSourceText(text),confirmationRequest=/^confirm selected text change\b/i.test(text.trim())
 if(!selectedRequest&&!confirmationRequest&&!confirmation)return false
 const target=selectedTextTarget(latestSelectedSourceElement.current),review=confirmation&&selectedStyleReview.current&&'kind' in selectedStyleReview.current?selectedStyleReview.current:null
 const request=review?.request??(target?parseSelectedSourceText(text,target):null)
 setInput('')
 const reply=(message:string)=>{setRows(old=>[...old,{question,reply:message,nodes:[]}]);return true}
 if(confirmationRequest&&(!review||confirmation!==review.digest))return reply('That selected text review is not current. Request a fresh review. No worker assigned.')
 selectedStyleReview.current=null
 if(!target||!request)return reply('Select an actual source-backed static text or accessibility label, then specify its replacement, for example Change this text to "Contact". Dynamic, unmapped or ambiguous content needs a qualified capability. No worker assigned.')
 if(!user?.emailVerified||!sourceSite||!graph||!memoryReady||matrixGraphRevision===undefined)return reply('Audit source code and open the owner graph before reviewing the selected text. No worker assigned.')
 if(review&&(review.owner!==user.uid||review.matrixRevision!==matrixGraphRevision||review.revision!==graph.revision||review.tree!==graph.tree||!sameSelectedTextTarget(target,review.selection)))return reply('Selected element, owner, source or graph changed since review. Request a fresh review. No worker assigned.')
 return (async()=>{
 const c=new AbortController();controller.current=c;setBusy(true)
 const current=()=>mounted.current&&!c.signal.aborted&&auth.currentUser===user&&user.emailVerified&&sameSelectedTextTarget(selectedTextTarget(latestSelectedSourceElement.current),target)
 const report=(reply:string,speaker?:string)=>{if(mounted.current&&controller.current===c&&!c.signal.aborted&&auth.currentUser===user&&user.emailVerified)setRows(old=>[...old,{question:'',reply,speaker,nodes:[]}])}
 setRows(old=>[...old,{question,reply:'Checking one exact static text leaf against the current source. Nothing is changed yet.',nodes:[]}])
 let store:Awaited<ReturnType<typeof import('../matrixGraphDraftStore').openMatrixDraftStore>>|undefined
 try{
 const {sha256}=await import('../releaseProtocol'),{openMatrixDraftStore}=await import('../matrixGraphDraftStore'),{locateOwnerSource}=await import('../ownerSourceCiClient')
 if(!current())throw Error('Selected source or owner changed.')
 store=await openMatrixDraftStore(user.uid,current,true)
 const draft=await store.read(),matrixDigest=await sha256(JSON.stringify(draft));if(draft.revision!==matrixGraphRevision||review&&matrixDigest!==review.matrixDigest||!current())throw Error('Reviewed Matrix revision changed. No worker assigned.')
 const snapshot=await readBrowserSourceSnapshot(c.signal);if(snapshot.revision!==graph.revision||snapshot.tree!==graph.tree||!current())throw Error('Source audit is stale. Audit current source before reviewing.')
 const file=await readBrowserSourceFile(snapshot,request.path,c.signal),receipt=review?.receipt??await locateOwnerSource(user,request,c.signal),edit=await bindSelectedSourceText(target,request,receipt,file,graph,user.uid)
 if(!edit||!current())throw Error('The selected text cannot be independently bound to one exact static JSX leaf. No worker assigned.')
 if(await sha256(JSON.stringify(await store.read()))!==matrixDigest||!current())throw Error('Reviewed Matrix changed. No worker assigned.')
 if(!review){
 const data:Omit<SelectedTextReview,'digest'>={kind:'text',nonce:crypto.randomUUID(),owner:user.uid,matrixRevision:matrixGraphRevision,matrixDigest,selection:target,request,revision:graph.revision,tree:graph.tree,receipt,leafId:edit.id,candidateDigest:edit.candidateDigest}
 const digest=await selectedTextReviewDigest(data);if(!current())throw Error('Selected source changed before review.')
 selectedStyleReview.current={...data,digest};const confirm='Confirm selected text change: '+digest
 report('Review the selected text change from "'+request.before+'" to "'+request.after+'". Confirm to prepare and compile the exact candidate. Nothing is published.')
 setInput(confirm);return
 }
 if(review.leafId!==edit.id||review.candidateDigest!==edit.candidateDigest||review.digest!==await selectedTextReviewDigest(review)||!current())throw Error('Selected text review bytes or scope changed. No worker assigned.')
 setLeafRunning(true);setLeafEvents([])
 let stored:StoredLeafCandidate|undefined
 await executeGraphOperationChat({kind:'graph-operation-run',leaf:SOURCE_LEAF_OPERATION_TARGET,input:{schema:'ourstudio.source-leaf-replacement.v1',edits:[{id:edit.id,code:edit.code}]}},user,graph,current,c.signal,report,{sourceSite,expectedMatrixRevision:matrixGraphRevision,onLeafEvent:event=>{if(current()){setLeafEvents(old=>[...old,event]);setRows(old=>[...old,{question:'',speaker:event.speaker,reply:event.message,trace:event,nodes:[]}])}},onLeafCandidate:record=>{stored=record;if(current()){setLeafCandidate(record.candidate);setLeafBefore(record.before);setLeafCompile(record.receipt??null)}}})
 if(!stored?.binding||stored.binding.candidateDigest!==review.candidateDigest||!current())throw Error('Exact reviewed candidate receipt unavailable.')
 }catch(e){report(e instanceof Error?e.message:'Exact selected text synthesis unavailable. No source changed.')}finally{store?.close();if(mounted.current&&controller.current===c){setBusy(false);setLeafRunning(false)}}
 return true
 })()
}
