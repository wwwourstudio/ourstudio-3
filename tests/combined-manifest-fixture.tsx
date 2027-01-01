import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {AdminDojoChat} from '../src/components/AdminDojoChat'
import {openMatrixDraftStore} from '../src/matrixGraphDraftStore'
import {applyMatrixCommand,parseMatrixGraphCommand} from '../src/matrixGraphDraft'
import {executeOwnerMatrixRequest,type NaturalPlanSession} from '../src/executeOwnerMatrixRequest'
import '../src/index.css'
const user=auth.currentUser!,session:NaturalPlanSession={current:null}
function Fixture(){const [revision,setRevision]=useState(0)
async function external(){const store=await openMatrixDraftStore(user.uid,()=>auth.currentUser===user);try{const draft=await store.read();const update=applyMatrixCommand(draft,parseMatrixGraphCommand('Add branch External revision '+draft.revision+' under matrix-v5-189')!);const saved=await store.save(draft.revision,update.draft);setRevision(saved.revision)}finally{store.close()}}
return <div className="flex h-dvh min-h-0 flex-col"><button type="button" onClick={()=>void external()}>Fixture external draft revision</button><output id="imported"></output><output id="revision">{revision}</output><AdminDojoChat embedded ownerGraphUser={user} matrixGraphRevision={revision} getToken={async()=>{throw Error('No remote auth')}} onClose={()=>{}} onMatrixGraphCommand={async(command,signal,onStart)=>{const store=await openMatrixDraftStore(user.uid,()=>auth.currentUser===user);try{const result=await executeOwnerMatrixRequest(command,{owner:user.uid,store,session,current:()=>auth.currentUser===user,signal,onStart,onSaved:d=>setRevision(d.revision)});if(!('message' in result)){const saved=await store.read();document.querySelector('#imported')!.textContent=JSON.stringify({created:result.created,revision:saved.revision,count:saved.records.length,digest:result.receiptDigest})}return result}finally{store.close()}}}/></div>}
createRoot(document.querySelector('#root')!).render(<Fixture/>)
