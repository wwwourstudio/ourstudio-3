import React from 'react'
import {createRoot} from 'react-dom/client'
import {WorkspaceApp} from '../src/App'
import '../src/index.css'
window.history.replaceState(null,'','/')
createRoot(document.getElementById('root')!).render(<WorkspaceApp authUser={null} guestHandoff={null} onGuestHandoff={()=>{}} guestHandoffError={null} onGuestHandoffError={()=>{}}/>)
