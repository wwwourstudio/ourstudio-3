import React from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {AdminDojoChat} from '../src/components/AdminDojoChat'
const token=async()=> 'fixture'
createRoot(document.querySelector('#root')!).render(<AdminDojoChat embedded ownerGraphUser={auth.currentUser!} getToken={token} onClose={()=>{}}/> )
