import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import type {User} from 'firebase/auth'
import {auth} from '../src/firebase'
import {ProtectedSystemProject} from '../src/components/ProtectedSystemProject'
import '../src/index.css'
const makeUser=(role:string)=>({uid:role==='ordinary'?'ordinary':'owner',displayName:'Synthetic '+role,emailVerified:true,getIdToken:async()=>role}) as User
const first=makeUser('ordinary');(auth as unknown as {currentUser:User|null}).currentUser=first
function Fixture(){const [user,setUser]=useState(first);const select=(role:string)=>{const next=makeUser(role);(auth as unknown as {currentUser:User|null}).currentUser=next;setUser(next)};return <main className="mx-auto max-w-4xl min-w-0 space-y-3 p-4 text-white"><div className="flex flex-wrap gap-2"><button onClick={()=>select('ordinary')}>Ordinary fixture</button><button onClick={()=>select('owner-no-device')}>Owner no device</button><button onClick={()=>select('owner')}>Enrolled owner fixture</button></div><ProtectedSystemProject user={user}/><button type="button">Ordinary draft</button></main>}
createRoot(document.getElementById('root')!).render(<Fixture/>);
