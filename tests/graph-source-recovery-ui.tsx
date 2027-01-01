import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {original} from '../src/builderData'
import {GraphSourceHandoffReview} from '../src/components/GraphSourceHandoffReview'
import {openMatrixDraftStore} from '../src/matrixGraphDraftStore'
import {openOwnerDojoTranscript} from '../src/ownerDojoTranscript'
import type {SourceModuleGraph} from '../src/sourceModuleGraph'
import type {LeafCompileReceipt} from '../src/dojoSourceLeafPlan'
export async function mountRecovery(graph:SourceModuleGraph,digest:string,receipt?:LeafCompileReceipt){
 const user=auth.currentUser!,current=()=>auth.currentUser===user,store=await openMatrixDraftStore(user.uid,current);await store.read();store.close()
 if(receipt){const archive=await openOwnerDojoTranscript(user.uid,current);try{const record=await archive.loadCandidateByDigest(digest);if(!record)throw Error('Missing exact fixture candidate');await archive.saveCandidate({...record,receipt})}finally{archive.close()}}
 const root=document.createElement('div');document.body.append(root)
 function Fixture(){const [open,setOpen]=useState(true),[revision,setRevision]=useState(0);return <><button onClick={()=>setOpen(v=>!v)}>{open?'Collapse task':'Reopen task'}</button><button onClick={()=>{setOpen(false);setRevision(1)}}>Change Matrix scope</button>{open&&<GraphSourceHandoffReview scope={{user,site:original,graph,matrixRevision:revision}} digest={digest}/>}</>}
 createRoot(root).render(<Fixture/>)
}
