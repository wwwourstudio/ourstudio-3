import React from 'react'
import {createRoot} from 'react-dom/client'
import {DependencyMapView} from '../src/DependencyMapView'
import {original} from '../src/builderData'
import '../src/index.css'
/** Synthetic account warning; no actual account, provider auth, network or production route. */
createRoot(document.getElementById('root')!).render(<main className="flex h-dvh min-h-0 w-full flex-col items-center bg-shell p-2 text-ink sm:p-4"><div className="flex min-h-0 w-full max-w-[995px] flex-1 flex-col">
  <DependencyMapView site={original} accountContext={{signedIn:true,emailVerified:true,providerLabel:'Synthetic',displayName:'Fixture owner',cloudStatus:'error'}} initialFocusNodeId="leaf-account-session"
    onBackToSite={()=>{}} onApplySite={()=>{throw Error('Unexpected site edit in map presentation test')}} onInspectElement={()=>{}} onOpenAccountView={()=>{}} onLog={()=>{}} />
</div></main>)
