import React from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {AdminDojoChat} from '../src/components/AdminDojoChat'
const token=async()=> 'fixture-owner-token'
createRoot(document.querySelector('#root')!).render(<AdminDojoChat embedded ownerGraphUser={auth.currentUser!} getToken={token} onClose={()=>{}} onSourceImportRequest={path=>{document.querySelector('#chosen')!.textContent=path}} onSourceLabelRequest={(request,revision)=>{document.querySelector('#chosen')!.textContent=request.path+':'+revision}} onDiagnosticCandidate={(path,revision)=>{document.querySelector('#chosen')!.textContent=path+':'+revision}}/>)
