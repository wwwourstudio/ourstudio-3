import React,{useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import type {User} from 'firebase/auth'
import {AccountSettingsMenu} from '../src/components/AccountSettingsMenu'
import {AuthModal} from '../src/components/AuthModal'
import {MySitesContent} from '../src/components/MySitesPage'
import {BrandLogo} from '../src/components/BrandLogo'
import {createBlankProject} from '../src/projectStorage'
import type {AccountViewId} from '../src/dependencyMap'
import '../src/index.css'
// UI-only synthetic fixtures. No account is authenticated, no provider is called.
const user={uid:'fixture-only',displayName:'Fixture Owner',email:'owner@example.test',emailVerified:true,providerData:[{providerId:'password'}]} as User
const draft={...createBlankProject('Working project'),cloudRevision:'fixture-saved'}
const live=[{slug:'fixture-live',title:'Published example',versionLabel:'V3',updatedAtLabel:'2026-01-02T10:00:00Z',url:window.location.origin+'/?preview=fixture-live'}]
function Fixture(){const [accountOpen,setAccountOpen]=useState(false);const [view,setView]=useState<AccountViewId>('profile');const [dialog,setDialog]=useState(false);const [mode,setMode]=useState<'loading'|'ready'|'error'>('ready');const [signed,setSigned]=useState(true);const ref=useRef<HTMLDivElement>(null);const [picked,setPicked]=useState('');const showcase=new URLSearchParams(location.search).has('sites');return <main className="min-h-dvh bg-shell p-4 sm:p-8 text-white"><header className="mx-auto flex max-w-[620px] justify-between"><BrandLogo/><AccountSettingsMenu accountRef={ref} authUser={signed?user:null} accountOpen={accountOpen} setAccountOpen={setAccountOpen} cloudStatus="synced" onOpenAccount={v=>{setView(v);setDialog(true)}} onSignIn={()=>{setView('signin');setDialog(true)}} onSignOut={()=>setSigned(false)}/></header>{showcase&&<div className="mx-auto mt-8 max-w-[620px] rounded-2xl border border-white/10 bg-[#1a1a1c] p-4 sm:p-7"><MySitesContent projects={[draft]} status={mode} releases={mode==='ready'?live:[]} onOpenProject={id=>setPicked(id)} onCreateNew={()=>setPicked('new')} onRetry={()=>setMode('ready')}/><div data-test-controls="true"><p role="status">{picked}</p><button onClick={()=>setMode('loading')}>Loading fixture</button><button onClick={()=>setMode('error')}>Error fixture</button></div></div>}<AuthModal open={dialog} initialView={view} authUser={signed?user:null} cloudStatus="synced" projects={[draft]} onClose={()=>setDialog(false)}/></main>}
createRoot(document.getElementById('root')!).render(<Fixture/>)
