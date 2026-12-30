import React from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {SuperAdminWorkspace} from '../src/components/SuperAdminWorkspace'
import '../src/index.css'
const user=auth.currentUser!
createRoot(document.getElementById('root')!).render(<SuperAdminWorkspace user={user} getToken={()=>user.getIdToken()} onExit={()=>{}} onSignOut={()=>{}}/>)
