import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import type { User } from 'firebase/auth'
import {installState,subscribeInstall,requestWebAppInstall} from '../webAppInstall'
import {isDesktopMac} from '../desktopPlatform'
import { Icon } from './Icon'
import type { AccountViewId } from '../dependencyMap'
import {checkAdminAccess} from './AdminDojoChat'

function getProviderLabel(user: User): string {
  const providerId = user.providerData[0]?.providerId
  if (providerId === 'github.com') return 'GitHub account'
  if (providerId === 'password') return 'Email account'
  return providerId === 'google.com' ? 'Google account' : 'Account'
}

function WavingUserIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="os-user-svg shrink-0 overflow-visible"
    >
      {/* Head & torso gently lean in during the wave */}
      <g className="os-user-body-group">
        <path d="M16.6 21v-1.8a3.8 3.8 0 0 0-3.8-3.8H7.6a3.8 3.8 0 0 0-3.8 3.8V21" />
        <circle className="os-user-head" cx="10.2" cy="7.2" r="3.7" />
      </g>
      {/* Articulated forearm + open waving hand emerging on hover / open */}
      <g className="os-user-arm">
        <path d="M15.2 15.5 18.2 10.8" strokeWidth={1.65} />
        <g className="os-user-hand">
          <path d="M17.4 9.7 16.9 7.6" strokeWidth={1.45} />
          <path d="M18.3 9.4 18.5 7.0" strokeWidth={1.45} />
          <path d="M19.2 9.8 20.1 7.7" strokeWidth={1.45} />
          <path d="M17.1 10.8c.5-.9 1.9-1.2 2.4-.4.3.6-.1 1.6-.9 1.9" strokeWidth={1.35} />
        </g>
      </g>
      {/* Synchronized sweeping motion arcs */}
      <path className="os-user-wave-arc os-user-wave-arc-1" d="M20.2 5.4a3.2 3.2 0 0 1 1.5 2.7" strokeWidth={1.25} />
      <path className="os-user-wave-arc os-user-wave-arc-2" d="M21.4 3.6a5.4 5.4 0 0 1 2.2 4.4" strokeWidth={1.15} />
    </svg>
  )
}

type Props = {
  accountRef:RefObject<HTMLDivElement|null>
  authUser:User|null
  accountOpen:boolean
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
  versionLabel?:string
}

export function AccountSettingsMenu({accountRef,authUser,accountOpen,setAccountOpen,cloudStatus,onOpenAccount,onSignIn,onSignOut,onOpenDepMapAccount,onOpenHistory,onOpenPublish,versionLabel,getAdminToken,onOpenPrivateAdmin}:Props){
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
  useEffect(()=>{
    setVerifiedAdminOwner(null)
    if(!accountOpen||!authUser||!getAdminToken||!onOpenPrivateAdmin)return
    const controller=new AbortController()
    void checkAdminAccess(getAdminToken,controller.signal).then(allowed=>{
      if(!controller.signal.aborted&&allowed)setVerifiedAdminOwner(authUser.uid)
    })
    return()=>controller.abort()
  },[accountOpen,authUser?.uid,getAdminToken,onOpenPrivateAdmin])

  const close=()=>{setAccountOpen(false);trigger.current?.focus()}
  useEffect(()=>{
    if(!accountOpen)return
    const outside=(event:PointerEvent)=>{if(!accountRef.current?.contains(event.target as Node))setAccountOpen(false)}
    document.addEventListener('pointerdown',outside)
    return()=>document.removeEventListener('pointerdown',outside)
  },[accountOpen,accountRef,setAccountOpen])
  const item='flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-white/75 hover:bg-white/[0.07] hover:text-white focus-visible:outline focus-visible:outline-white'
  function action(view:AccountViewId){close();onOpenAccount(view)}
  return <div ref={accountRef} className="relative">
    <button ref={trigger} type="button" aria-label={authUser?'Account menu':'Sign in'} title={authUser?'Account settings':'Sign in'} aria-expanded={authUser?accountOpen:undefined} aria-controls={authUser&&accountOpen?'ourstudio-account-menu':undefined} aria-haspopup={authUser?'menu':undefined} onClick={()=>authUser?setAccountOpen(open=>!open):onSignIn()} onKeyDown={event=>{if(authUser&&(event.key==='ArrowDown'||event.key==='ArrowUp')){event.preventDefault();setAccountOpen(true);requestAnimationFrame(()=>{const items=menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]');items?.[event.key==='ArrowDown'?0:items.length-1]?.focus()})}}} className={`os-account-trigger inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border-0 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-white ${accountOpen?'bg-white/5 text-white':'text-muted'}`}><WavingUserIcon size={20}/></button>
    {authUser&&accountOpen&&<div ref={menu} role="menu" id="ourstudio-account-menu" aria-label="Account settings" className="fixed inset-x-3 top-[68px] z-50 max-h-[calc(100dvh-80px)] overflow-y-auto rounded-xl border border-white/[0.08] bg-[#1a1a1c]/95 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.68)] backdrop-blur-xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-64" onKeyDown={event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close()}
      if(event.key==='ArrowDown'||event.key==='ArrowUp'||event.key==='Home'||event.key==='End'){event.preventDefault();event.stopPropagation();const stops=Array.from(menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]')??[]);const index=stops.indexOf(document.activeElement as HTMLElement);const next=event.key==='Home'?0:event.key==='End'?stops.length-1:event.key==='ArrowDown'?(index+1)%stops.length:(index<=0?stops.length-1:index-1);stops[next]?.focus()}
    }}>
      <div className="px-2.5 py-2"><div className="truncate text-xs font-semibold text-white">{authUser.displayName||'Account'}</div><div className="truncate text-[11px] text-muted">{authUser.email||getProviderLabel(authUser)}</div><div className="mt-1 text-[10px] text-muted/75">{cloudStatus==='syncing'?'Syncing…':cloudStatus==='synced'?'Cloud synced':cloudStatus==='error'?'Sync error':'Signed in'}</div></div>
      <div className="my-1 h-px bg-line"/>
      <button type="button" role="menuitem" onClick={()=>action('profile')} className={item}><Icon name="user" size={15}/>Profile</button>
      <button type="button" role="menuitem" onClick={()=>action('my-sites')} className={item}><Icon name="layers" size={15}/>My sites</button>
      {!authUser.emailVerified&&<button type="button" role="menuitem" onClick={()=>action('verify')} className={item}><Icon name="check" size={15}/>Verify email</button>}
      <button type="button" role="menuitem" onClick={()=>action('security')} className={item}><Icon name="settings" size={15}/>Security &amp; password</button>
      {verifiedAdminOwner===authUser.uid&&onOpenPrivateAdmin&&<button type="button" role="menuitem" onClick={()=>{close();onOpenPrivateAdmin()}} className={item}><Icon name="map" size={15}/>Private Dojo</button>}
      {(onOpenHistory||onOpenPublish||onOpenDepMapAccount)&&<><div className="my-1 h-px bg-line"/>
      {onOpenHistory&&<button type="button" role="menuitem" onClick={()=>{close();onOpenHistory()}} className={item}><Icon name="history" size={15}/>History changelog</button>}
      {onOpenPublish&&<button type="button" role="menuitem" onClick={()=>{close();onOpenPublish()}} className={item}><Icon name="globe" size={15}/>Publish{versionLabel?` ${versionLabel}`:''}</button>}
      {onOpenDepMapAccount&&<button type="button" role="menuitem" onClick={()=>{close();onOpenDepMapAccount()}} className={item}><Icon name="map" size={15}/>Auth dependency graph</button>}</>}
      {showMacInstall&&<><button type="button" role="menuitem" onClick={()=>void installApp()} disabled={installPending} className={item}><Icon name="download" size={15}/>Install OurStudio</button>{installHelp&&<p role="status" className="px-2.5 pb-2 text-[11px] leading-relaxed text-muted">{installHelp}</p>}</>}
      <div className="my-1 h-px bg-line"/><button type="button" role="menuitem" onClick={()=>{close();onSignOut()}} className={item}><Icon name="logout" size={15}/>Sign out</button>
    </div>}
  </div>
}
