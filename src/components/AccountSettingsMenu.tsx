import {disconnectLocalAdmin,localBridgeAvailable,localBridgeConnected,pairLocalAdmin} from '../adminLocalBridge'
import {OWNER_LOCAL_ONLY} from '../localOnlyMode'
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import type { User } from 'firebase/auth'
import {installState,subscribeInstall,requestWebAppInstall} from '../webAppInstall'
import {isDesktopMac} from '../desktopPlatform'
import { Icon } from './Icon'
import {AccountGlyph,accountActionClass} from './AccountGlyph'
import type { AccountViewId } from '../dependencyMap'
import {checkAdminAccess} from './AdminDojoChat'
import {WorkspaceModeTabs} from './WorkspaceModeTabs'

function getProviderLabel(user: User): string {
  const providerId = user.providerData[0]?.providerId
  if (providerId === 'github.com') return 'GitHub account'
  if (providerId === 'password') return 'Email account'
  return providerId === 'google.com' ? 'Google account' : 'Account'
}

type Props = {
  accountRef:RefObject<HTMLDivElement|null>
  authUser:User|null
  accountOpen:boolean
  dialogOpen?:boolean
  setAccountOpen:(value:boolean|((open:boolean)=>boolean))=>void
  cloudStatus:'idle'|'syncing'|'synced'|'error'
  onOpenAccount:(view:AccountViewId)=>void
  onSignIn:()=>void
  onSignOut:()=>void
  onOpenDepMapAccount?:()=>void
  onOpenHistory?:()=>void
  onOpenPublish?:()=>void
  getAdminToken?:()=>Promise<string>
  onOpenPrivateAdmin?:()=>void
  onReplayTour?:()=>void
  verifiedPlatformAdmin?:boolean
  superAdmin?:boolean
  onOpenAdmin?:()=>void
  versionLabel?:string
}

export function AccountSettingsMenu({accountRef,authUser,accountOpen,dialogOpen=false,setAccountOpen,cloudStatus,onOpenAccount,onSignIn,onSignOut,onOpenDepMapAccount,onOpenHistory,onOpenPublish,versionLabel,getAdminToken,onOpenPrivateAdmin,onReplayTour,verifiedPlatformAdmin,superAdmin=false,onOpenAdmin}:Props){
  const trigger=useRef<HTMLButtonElement>(null)
  const menu=useRef<HTMLDivElement>(null)
  const webAppState=useSyncExternalStore(subscribeInstall,installState,()=> 'unavailable' as const)
  const showMacInstall=typeof navigator!=='undefined'&&isDesktopMac(navigator)&&webAppState!=='installed'
  const priorInstallState=useRef(webAppState)
  const menuIsOpen=useRef(accountOpen);menuIsOpen.current=accountOpen
  const [installHelp,setInstallHelp]=useState('')
  const [installPending,setInstallPending]=useState(false)
  useEffect(()=>{if(!accountOpen)setInstallHelp('')},[accountOpen])
  useEffect(()=>{
    if(priorInstallState.current!=='installed'&&webAppState==='installed'&&accountOpen){
      setAccountOpen(false);trigger.current?.focus()
    }
    priorInstallState.current=webAppState
  },[webAppState,accountOpen,setAccountOpen])
  async function installApp(){if(installPending)return;setInstallPending(true);try{const help=await requestWebAppInstall();if(menuIsOpen.current)setInstallHelp(help)}finally{setInstallPending(false)}}
  const [verifiedAdminOwner,setVerifiedAdminOwner]=useState<string|null>(null)
  const [platformClaimOwner,setPlatformClaimOwner]=useState<string|null>(null)
  useEffect(()=>{setPlatformClaimOwner(null);if(!authUser||!authUser.emailVerified||typeof authUser.getIdTokenResult!=='function')return;let active=true;void authUser.getIdTokenResult().then(token=>{if(active&&token.claims.platformAdmin===true)setPlatformClaimOwner(authUser.uid)}).catch(()=>{});return()=>{active=false}},[authUser?.uid,authUser?.emailVerified])
  const [bridgeVersion,setBridgeVersion]=useState(0),[bridgeError,setBridgeError]=useState(''),[bridgeCode,setBridgeCode]=useState(''),[bridgePairing,setBridgePairing]=useState(false)
  async function pair(){setBridgeError('');try{await pairLocalAdmin(bridgeCode.trim());setBridgeCode('');setBridgePairing(false);setBridgeVersion(v=>v+1)}catch(e){setBridgeError(e instanceof Error?e.message:'Local connection failed.')}}
  useEffect(()=>{
    setVerifiedAdminOwner(null)
    if(verifiedPlatformAdmin!==undefined||superAdmin||!accountOpen||!authUser||!getAdminToken||!onOpenPrivateAdmin)return
    const controller=new AbortController()
    void (platformClaimOwner===authUser.uid?import('../firebaseOwnerAdminGraph').then(m=>m.checkOwnerAdminGraphAccess(authUser)):checkAdminAccess(getAdminToken,controller.signal)).then(allowed=>{
      if(!controller.signal.aborted&&allowed)setVerifiedAdminOwner(authUser.uid)
    })
    return()=>controller.abort()
  },[accountOpen,authUser?.uid,getAdminToken,onOpenPrivateAdmin,bridgeVersion,superAdmin,platformClaimOwner,verifiedPlatformAdmin])

  const canOpenSuperAdmin=verifiedPlatformAdmin!==undefined?verifiedPlatformAdmin:verifiedAdminOwner===authUser?.uid
  const close=()=>{setAccountOpen(false);trigger.current?.focus()}
  useEffect(()=>{
    if(!accountOpen)return
    const outside=(event:PointerEvent)=>{if(!accountRef.current?.contains(event.target as Node))setAccountOpen(false)}
    document.addEventListener('pointerdown',outside)
    return()=>document.removeEventListener('pointerdown',outside)
  },[accountOpen,accountRef,setAccountOpen])
  const item='flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-white/75 hover:bg-white/[0.07] hover:text-white '
  function action(view:AccountViewId){close();onOpenAccount(view)}
  if(OWNER_LOCAL_ONLY)return null
  return <div ref={accountRef} className="relative">
    <button ref={trigger} type="button" aria-label={authUser?'Account menu':'Sign in'} title={authUser?'Account settings':'Sign in'} aria-expanded={authUser?accountOpen:undefined} aria-controls={authUser&&accountOpen?'ourstudio-account-menu':undefined} aria-haspopup={authUser?'menu':undefined} onClick={()=>authUser?setAccountOpen(open=>!open):onSignIn()} onKeyDown={event=>{if(authUser&&(event.key==='ArrowDown'||event.key==='ArrowUp')){event.preventDefault();setAccountOpen(true);requestAnimationFrame(()=>{const items=menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]');items?.[event.key==='ArrowDown'?0:items.length-1]?.focus()})}}} className={`${accountActionClass} ${accountOpen?'text-white':''}`}><AccountGlyph close={dialogOpen}/></button>
    {authUser&&accountOpen&&<div ref={menu} role="menu" id="ourstudio-account-menu" aria-label="Account settings" className="fixed inset-x-3 top-[68px] z-50 max-h-[calc(100dvh-80px)] overflow-y-auto rounded-xl border border-white/[0.08] bg-[#1a1a1c]/95 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.68)] backdrop-blur-xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-64" onKeyDown={event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close()}
      if(event.key==='ArrowDown'||event.key==='ArrowUp'||event.key==='Home'||event.key==='End'){event.preventDefault();event.stopPropagation();const stops=Array.from(menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]')??[]);const index=stops.indexOf(document.activeElement as HTMLElement);const next=event.key==='Home'?0:event.key==='End'?stops.length-1:event.key==='ArrowDown'?(index+1)%stops.length:(index<=0?stops.length-1:index-1);stops[next]?.focus()}
    }}>
      <div className="px-2.5 py-2"><div className="truncate text-xs font-semibold text-white">{authUser.displayName||'Account'}</div><div className="truncate text-[11px] text-muted">{authUser.email||getProviderLabel(authUser)}</div><div className="mt-1 text-[10px] text-muted/75">{cloudStatus==='syncing'?'Syncing…':cloudStatus==='synced'?'Cloud synced':cloudStatus==='error'?'Sync error':'Signed in'}</div></div>
      <div className="my-1 h-px bg-line"/>
      {(canOpenSuperAdmin||superAdmin)&&<div className="px-2 py-1"><WorkspaceModeTabs superAdmin={superAdmin} onAdmin={()=>{if(superAdmin){close();onOpenAdmin?.()}}} onSuperAdmin={()=>{if(!superAdmin){close();onOpenPrivateAdmin?.()}}}/></div>}
      {!superAdmin&&<><button type="button" role="menuitem" onClick={()=>action('profile')} className={item}><Icon name="user" size={15}/>Profile</button>
      <button type="button" role="menuitem" onClick={()=>action('my-sites')} className={item}><Icon name="layers" size={15}/>My sites</button>
      
      {!authUser.emailVerified&&<button type="button" role="menuitem" onClick={()=>action('verify')} className={item}><Icon name="check" size={15}/>Verify email</button>}
      <button type="button" role="menuitem" onClick={()=>action('security')} className={item}><Icon name="settings" size={15}/>Security &amp; password</button></>}
      {localBridgeAvailable()&&platformClaimOwner===authUser.uid&&canOpenSuperAdmin&&<><button type="button" role="menuitem" onClick={()=>{if(localBridgeConnected()){disconnectLocalAdmin();setBridgeVersion(v=>v+1)}else setBridgePairing(v=>!v)}} className={item}><Icon name="monitor" size={15}/>{localBridgeConnected()?'Disconnect source device':'Connect source device'}</button>{bridgePairing&&<div className="space-y-2 p-2"><a href="http://127.0.0.1:8795/local-private-admin-pair" target="_blank" rel="noopener noreferrer" className="text-xs underline">Open local pairing code</a><input aria-label="Local pairing code" type="password" value={bridgeCode} onChange={e=>setBridgeCode(e.target.value)} autoComplete="off" className="w-full rounded bg-white/10 p-2 text-xs"/><button type="button" className={item} disabled={!bridgeCode} onClick={()=>void pair()}>Connect</button>{bridgeError&&<p role="alert" className="text-xs text-amber-200">{bridgeError}</p>}</div>}</>}

      {!superAdmin&&<><div className="my-1 h-px bg-line"/>
      {onOpenHistory&&<button type="button" role="menuitem" onClick={()=>{close();onOpenHistory()}} className={item}><Icon name="history" size={15}/>History changelog</button>}
      {onOpenPublish&&<button type="button" role="menuitem" onClick={()=>{close();onOpenPublish()}} className={item}><Icon name="globe" size={15}/>Publish{versionLabel?` ${versionLabel}`:''}</button>}
      <button type="button" role="menuitem" onClick={()=>{close();if(onOpenDepMapAccount)onOpenDepMapAccount();else onOpenAccount('my-sites')}} className={item}><Icon name="check" size={15}/>To-do list</button>
      {onReplayTour&&<button type="button" role="menuitem" onClick={()=>{close();onReplayTour()}} className={item}><Icon name="sparkle" size={15}/>Replay tour</button>}</>}
      {showMacInstall&&<><button type="button" role="menuitem" onClick={()=>void installApp()} disabled={installPending} className={item}><Icon name="download" size={15}/>Install OurStudio</button>{installHelp&&<p role="status" className="px-2.5 pb-2 text-[11px] leading-relaxed text-muted">{installHelp}</p>}</>}
      <div className="my-1 h-px bg-line"/><button type="button" role="menuitem" onClick={()=>{close();onSignOut()}} className={item}><Icon name="logout" size={15}/>Sign out</button>
    </div>}
  </div>
}
