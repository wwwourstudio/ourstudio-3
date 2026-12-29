import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {StudioHome} from '../src/components/StudioHome'
import {createDefaultProject} from '../src/projectStorage'
import {original} from '../src/builderData'
import type {User} from 'firebase/auth'
import '../src/index.css'
const user={uid:'fixture-owner',displayName:'Fixture Owner',email:'owner@example.invalid',emailVerified:true,providerData:[],getIdToken:async()=>{throw new Error('fixture must not request provider access')}} as unknown as User
const working=createDefaultProject('Gathered',structuredClone(original))
function Fixture(){const [last,setLast]=useState('');return <><StudioHome authUser={user} projects={[working]} onStart={()=>setLast('start')} onOpenProject={id=>setLast('open '+id)} onRenameProject={async()=>{setLast('rename')}} onCreateNew={()=>setLast('create')} onOpenAccount={()=>setLast('account')} onSignOut={()=>setLast('sign out')} onImport={()=>setLast('import')} cloudStatus="synced"/><output className="sr-only" data-fixture-result>{last}</output></>}
createRoot(document.getElementById('root')!).render(<Fixture/>)
