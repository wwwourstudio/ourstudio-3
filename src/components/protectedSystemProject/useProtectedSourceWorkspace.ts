import {useCallback,useEffect,useRef,useState} from 'react'
import {auth} from '../../firebase'
import {adminFetch} from '../../adminLocalBridge'
import {isSystemGraphLocation} from '../../workspaceRoute'
import {bindSourceLabelRequest,type SourceLabelRequest} from '../../dojoSourceLabelRequest'
import {applyScopedSourceChange,readSystemFile,readSystemProject,type SourceFile,type SourceProposal,type SystemProject} from '../../protectedSystemProject'
import type {DojoSourceReceipt} from '../../dojoSourceContract'
import type {ImportRepairEvidence} from '../../dojoImportRepairContract'
import type {SourceQualification,SourcePushReceipt} from '../../server/sourcePromotion'
import {requestProtectedSource,sourceBlob} from './protectedSourceTransport'
import {protectedSourceLeafOperations} from './protectedSourceLeafOperations'
import {protectedSourcePromotion} from './protectedSourcePromotion'
import type {ProtectedSystemProjectProps,SourceOperationContext} from './protectedSourceTypes'

/** Account-scoped source workspace lifecycle; no owner source is stored in customer project state. */
export function useProtectedSourceWorkspace({user,autoOpenQueue=false,showQueue=true,autoOpenSource=false,requestedSourceLabel}:ProtectedSystemProjectProps){
 const [visible,setVisible]=useState<{owner:string;project:SystemProject}|null>(null),[open,setOpen]=useState(false),[selected,setSelected]=useState(''),[filter,setFilter]=useState(''),[file,setFile]=useState<SourceFile|null>(null),[before,setBefore]=useState(''),[after,setAfter]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[receipt,setReceipt]=useState<SourceProposal|null>(null),[leaf,setLeaf]=useState<DojoSourceReceipt|null>(null),[qualification,setQualification]=useState<SourceQualification|null>(null),[pushed,setPushed]=useState<SourcePushReceipt|null>(null)
 const [question,setQuestion]=useState(''),[diagnostic,setDiagnostic]=useState<ImportRepairEvidence|null>(null),[repairJobEnabled,setRepairJobEnabled]=useState(false)
 const requestRef=useRef<AbortController|null>(null),handledLabel=useRef<SourceLabelRequest|null>(null)
 const [queueAvailable,setQueueAvailable]=useState(false),[queueOpen,setQueueOpen]=useState(false)
 const [sourceLoad,setSourceLoad]=useState<'checking'|'ready'|'unavailable'>('checking'),[sourceRetry,setSourceRetry]=useState(0)
 const owner=user.uid
 function isCurrent(){return auth.currentUser===user&&auth.currentUser.uid===owner&&user.emailVerified}
 const queueToken=useCallback(async()=>{if(auth.currentUser!==user||!user.emailVerified)throw Error('Account changed.');return user.getIdToken()},[user])
 const queueUnavailable=useCallback(()=>{setQueueAvailable(false);setQueueOpen(false);clear()},[])

 const request=(path:string,signal:AbortSignal,body?:unknown)=>requestProtectedSource(user,isCurrent,path,signal,body)
 function clear(){handledLabel.current=null;setRepairJobEnabled(false);setQuestion('');setDiagnostic(null);setVisible(null);setOpen(false);setFile(null);setSelected('');setFilter('');setBefore('');setAfter('');setReceipt(null);setLeaf(null);setQualification(null);setPushed(null);setMessage('')}
 useEffect(()=>{clear();setSourceLoad('checking');setQueueAvailable(false);setQueueOpen(false);setBusy(false);const controller=new AbortController(),capController=new AbortController();requestRef.current=controller;if(isCurrent()){if(showQueue)void queueToken().then(token=>adminFetch('/api/admin/work-queue/status',{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:controller.signal})).then(r=>{if(r.ok&&isCurrent()&&!controller.signal.aborted){setQueueAvailable(true);if(autoOpenQueue||isSystemGraphLocation(window.location))setQueueOpen(true)}}).catch(()=>{});void request('',controller.signal).then(data=>{const project=readSystemProject(data);if(!project)throw Error('Protected project unavailable');if(isCurrent()&&!controller.signal.aborted){setVisible({owner,project});setSourceLoad('ready');if(autoOpenSource)setOpen(true);void request('/repair-job',capController.signal).then(cap=>{if(isCurrent()&&!capController.signal.aborted)setRepairJobEnabled(cap?.enabled===true)}).catch(()=>{})}}).catch(()=>{if(isCurrent()&&!controller.signal.aborted)setSourceLoad('unavailable')})}return()=>{controller.abort();capController.abort();requestRef.current?.abort()}},[user,queueToken,autoOpenQueue,showQueue,autoOpenSource,sourceRetry])
 const project=visible?.project
 useEffect(()=>{if(!requestedSourceLabel){handledLabel.current=null;return}if(!project||visible?.owner!==owner||handledLabel.current===requestedSourceLabel)return;setOpen(true);handledLabel.current=requestedSourceLabel;void loadSource(requestedSourceLabel.path,requestedSourceLabel)},[requestedSourceLabel,project?.revision,visible?.owner,owner])
 async function loadSource(path:string,labelRequest?:SourceLabelRequest){setQuestion('');setDiagnostic(null);setSelected(path);setFile(null);setBefore('');setAfter('');setReceipt(null);setLeaf(null);setQualification(null);setPushed(null);setMessage('');requestRef.current?.abort();const controller=new AbortController();requestRef.current=controller;if(!path){setBusy(false);return}setBusy(true);try{if(!project)throw Error('Source connection unavailable.');const row=project.files.find(f=>f.path===path);if(!row)throw Error('Source reference unavailable.');const raw=await request('/file?'+new URLSearchParams({revision:project.revision,path}),controller.signal),next=readSystemFile(raw,project,row);if(!next||await sourceBlob(next.text)!==next.blob)throw Error('Source integrity check failed.');if(!controller.signal.aborted&&isCurrent()){setFile(next);if(labelRequest){const exact=bindSourceLabelRequest(next,labelRequest);if(exact){setBefore(exact.before);setAfter(exact.after);setMessage('Exact existing label found. Review the change and ask Dojo to prepare the Neo source leaf.')}else setMessage('The requested label is missing or ambiguous. No source edit was prepared.')}}}catch(e){if(!controller.signal.aborted&&isCurrent()){setFile(null);setMessage(e instanceof Error?e.message:'Source unavailable.');if(e instanceof Error&&e.message==='Protected project access unavailable.')clear()}}finally{if(!controller.signal.aborted)setBusy(false)}}
 const change=file?{revision:file.revision,tree:file.tree,path:file.path,blob:file.blob,before,after}:null,candidate=change&&file?applyScopedSourceChange(file.text,change):null

 const operationContext:SourceOperationContext={project,file,change,candidate,question,busy,repairJobEnabled,leaf,receipt,qualification,request,requestRef,isCurrent,clear,setBusy,setBefore,setAfter,setReceipt,setLeaf,setDiagnostic,setQualification,setPushed,setRepairJobEnabled,setMessage}
 const leafOperations=protectedSourceLeafOperations(operationContext),promotion=protectedSourcePromotion(operationContext)
 function toggleOpen(){if(open){requestRef.current?.abort();setQuestion('');setDiagnostic(null);setFile(null);setSelected('');setBefore('');setAfter('');setReceipt(null);setLeaf(null);setQualification(null);setPushed(null);setBusy(false);setMessage('')}setOpen(!open)}
 return {visible,owner,isCurrent,project,open,toggleOpen,queueAvailable,queueOpen,setQueueOpen,queueToken,queueUnavailable,sourceLoad,setSourceRetry,selected,filter,setFilter,loadSource,busy,file,question,setQuestion,diagnostic,setDiagnostic,repairJobEnabled,before,setBefore,after,setAfter,receipt,setReceipt,leaf,setLeaf,qualification,setQualification,pushed,setPushed,candidate,message,...leafOperations,...promotion}
}
export type ProtectedSourceModel=ReturnType<typeof useProtectedSourceWorkspace>
