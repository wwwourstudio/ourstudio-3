import React,{useCallback,useMemo,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import type {User} from 'firebase/auth'
import {AdminDojoChat} from '../src/components/AdminDojoChat'
import {AccountSettingsMenu} from '../src/components/AccountSettingsMenu'
import '../src/index.css'
function Fixture(){
 const [role,setRole]=useState('ordinary'),[menu,setMenu]=useState(false),[open,setOpen]=useState(false),[view,setView]=useState<'chat'|'queue'>('chat')
 const accountRef=useRef<HTMLDivElement>(null)
 const getToken=useMemo(()=>async()=>role,[role])
 const user=useMemo(()=>({uid:role,displayName:'Synthetic '+role,email:role+'@example.test',emailVerified:true,providerData:[{providerId:'password'}]}) as User,[role])
 const openPrivate=useCallback((v:'chat'|'queue'='chat')=>{setView(v);setOpen(true)},[])
 const choose=(value:string)=>{setRole(value);setMenu(false);setOpen(false)}
 return <main className="min-h-dvh bg-shell p-4 text-white"><div className="flex justify-between"><div><button onClick={()=>choose('ordinary')}>Ordinary fixture</button><button onClick={()=>choose('admin')}>Admin fixture</button></div><AccountSettingsMenu accountRef={accountRef} authUser={user} accountOpen={menu} setAccountOpen={setMenu} cloudStatus="synced" onOpenAccount={()=>{}} onSignIn={()=>{}} onSignOut={()=>choose('ordinary')} getAdminToken={getToken} onOpenPrivateAdmin={openPrivate}/></div>{open&&<AdminDojoChat getToken={getToken} initialView={view} onClose={()=>setOpen(false)}/>}</main>
}
createRoot(document.getElementById('root')!).render(<Fixture/>)
