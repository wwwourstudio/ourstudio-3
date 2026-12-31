import React from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {WorkspaceApp} from '../src/App'
import '../src/index.css'
const user=auth.currentUser!
const params=new URLSearchParams(location.search),view=params.get('view')||'preview'
window.history.replaceState(null,'',params.get('mode')==='ordinary'?'/builder?project=fixture-customer':'/builder?system=ourstudio&view='+view)
createRoot(document.getElementById('root')!).render(<WorkspaceApp authUser={user} guestHandoff={null} onGuestHandoff={()=>{}} guestHandoffError={null} onGuestHandoffError={()=>{}}/>)
