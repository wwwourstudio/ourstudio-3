import React from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {AdminDojoChat} from '../src/components/AdminDojoChat'
import {original} from '../src/builderData'
import {openMatrixDraftStore} from '../src/matrixGraphDraftStore'
import '../src/index.css'
const user=auth.currentUser!
const store=await openMatrixDraftStore(user.uid,()=>auth.currentUser===user)
await store.read();store.close()
createRoot(document.querySelector('#root')!).render(<div className="h-dvh flex flex-col"><AdminDojoChat embedded ownerGraphUser={user} sourceSite={original} getToken={async()=>{throw Error('Unexpected remote token')}} onClose={()=>{}}/></div>)
