import React from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {AdminDojoChat} from '../src/components/AdminDojoChat'
import {openMatrixDraftStore} from '../src/matrixGraphDraftStore'
import {runNeoMatrixGraphDraft} from '../src/runNeoMatrixGraphDraft'
import '../src/index.css'
const user=auth.currentUser!
createRoot(document.querySelector('#root')!).render(<div className="flex h-dvh min-h-0 flex-col"><output id="imported"></output><AdminDojoChat embedded ownerGraphUser={user} getToken={async()=>{throw Error('No remote auth')}} onClose={()=>{}} onMatrixGraphCommand={async(command,signal,onStart)=>{const store=await openMatrixDraftStore(user.uid,()=>auth.currentUser===user);try{const draft=await store.read(),result=await runNeoMatrixGraphDraft(draft,command,()=>auth.currentUser===user,signal,onStart),saved=await store.save(draft.revision,result.draft);document.querySelector('#imported')!.textContent=JSON.stringify({created:result.created,revision:saved.revision,count:saved.records.length,digest:result.receiptDigest});return {id:result.id,created:result.created,revision:saved.revision,workerId:result.workerId,receiptDigest:result.receiptDigest,rootIds:result.rootIds}}finally{store.close()}}}/></div>)
