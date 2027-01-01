import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {AdminDojoChat} from '../src/components/AdminDojoChat'
import {original} from '../src/builderData'
import {openOwnerModuleCreationArchive} from '../src/ownerModuleCreationArchive'
import {openMatrixDraftStore} from '../src/matrixGraphDraftStore'
import '../src/index.css'
const user=auth.currentUser!
function Fixture(){
 const [revision,setRevision]=useState(0)
 return <main className="mx-auto flex h-dvh max-w-[460px] flex-col"><button onClick={()=>setRevision(v=>v+1)}>Change displayed Matrix revision</button><AdminDojoChat embedded ownerGraphUser={user} matrixGraphRevision={revision} sourceSite={original} getToken={async()=> 'fixture-owner-token'} onClose={()=>{}}/></main>
}
Object.assign(window,{candidateHistory:async()=>{const a=await openOwnerModuleCreationArchive(user.uid,()=>true);try{return await a.history()}finally{a.close()}},readCandidate:async(digest:string)=>{const a=await openOwnerModuleCreationArchive(user.uid,()=>true,true);try{return await a.read(digest)}finally{a.close()}},advanceStoredMatrix:async()=>{const a=await openMatrixDraftStore(user.uid,()=>true);try{const d=await a.read();await a.save(d.revision,{...d,revision:d.revision+1})}finally{a.close()}}})
createRoot(document.getElementById('root')!).render(<Fixture/>)
