import React from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserSystemSource} from '../src/components/BrowserSystemSource'
import {auth} from '../src/firebase'
import '../src/index.css'
const user=auth.currentUser!
createRoot(document.getElementById('root')!).render(<BrowserSystemSource user={user} publishRequested={false} request={new URLSearchParams(location.search).has('request')?{path:'src/components/Fixture.tsx',before:'Original label',after:'Updated label'}:undefined}/>)
