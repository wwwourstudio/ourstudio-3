import React from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {AdminDojoChat} from '../src/components/AdminDojoChat'
import {openMatrixDraftStore} from '../src/matrixGraphDraftStore'
import {executeOwnerMatrixRequest,type NaturalPlanSession} from '../src/executeOwnerMatrixRequest'
import '../src/index.css'
const user=auth.currentUser!,session:NaturalPlanSession={current:null}
createRoot(document.querySelector('#root')!).render(<div className="flex h-dvh min-h-0 flex-col"><output id="imported"></output><AdminDojoChat embedded ownerGraphUser={user} getToken={async()=>{throw Error('No remote auth')}} onClose={()=>{}} onMatrixGraphCommand={async(command,signal,onStart)=>{const store=await openMatrixDraftStore(user.uid,()=>auth.currentUser===user);try{const result=await executeOwnerMatrixRequest(command,{owner:user.uid,store,session,current:()=>auth.currentUser===user,signal,onStart,onSaved:()=>{}});if(!('message' in result)){const saved=await store.read();document.querySelector('#imported')!.textContent=JSON.stringify({created:result.created,revision:saved.revision,count:saved.records.length,digest:result.receiptDigest})}return result}finally{store.close()}}}/></div>)
