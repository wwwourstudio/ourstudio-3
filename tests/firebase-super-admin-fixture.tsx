import React from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {ProtectedEditorScope} from '../src/components/ProtectedEditorScope'
import '../src/index.css'
const user=auth.currentUser!
createRoot(document.getElementById('root')!).render(<ProtectedEditorScope user={user} getToken={()=>user.getIdToken()} onExit={()=>{}} onSignOut={()=>{}}/>)
