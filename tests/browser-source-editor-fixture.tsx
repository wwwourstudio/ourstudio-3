import React from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserSystemSource} from '../src/components/BrowserSystemSource'
import {useOwnerSourceJob} from '../src/useOwnerSourceJob'
import {auth} from '../src/firebase'
import '../src/index.css'
const user=auth.currentUser!
function Fixture(){const job=useOwnerSourceJob(user);return <BrowserSystemSource job={job} user={user} publishRequested={false} expectedRevision={new URLSearchParams(location.search).has('stale-lookup')?'f'.repeat(40):undefined} request={new URLSearchParams(location.search).has('class')?{path:'src/components/Fixture.tsx',before:'bg-[#101012] px-2',after:'bg-[#111113] px-3 rounded-md',kind:'className'}:new URLSearchParams(location.search).has('request')?{path:'src/components/Fixture.tsx',before:'Original label',after:'Updated label'}:undefined}/>}
createRoot(document.getElementById('root')!).render(<Fixture/>)
