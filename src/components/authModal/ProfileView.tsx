import type {ManagedAuthViewContext} from './viewContext'
import {ChevronDown} from 'lucide-react'
import {AccountRecoveryPanel} from '../AccountRecoveryPanel'

type Props=Pick<ManagedAuthViewContext,'authUser'|'busyAction'|'handleSaveProfile'|'isBusy'|'name'|'setName'|'view'>

export function ProfileView({authUser,busyAction,handleSaveProfile,isBusy,name,setName,view}:Props){
  return <>
              {view === 'profile' && (
                <section className="space-y-4">
                  <h2 className="text-xl font-semibold tracking-tight text-white">Profile</h2>
                  <dl className="divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] px-4">
                    <div className="py-3"><dt className="text-xs text-muted">Display name</dt><dd className="mt-1 [overflow-wrap:anywhere] text-sm text-white">{authUser.displayName||'No display name'}</dd></div>
                    <div className="py-3"><dt className="text-xs text-muted">Email address</dt><dd className="mt-1 [overflow-wrap:anywhere] text-sm text-white">{authUser.email||'No email linked'}</dd></div>
                  </dl>
                  <details className="group rounded-xl border border-white/[0.08] px-4" onToggle={e=>{if(!e.currentTarget.open&&!isBusy)setName(authUser.displayName||'')}}>
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-white [&::-webkit-details-marker]:hidden">Edit display name <ChevronDown className="size-4 shrink-0 text-muted group-open:rotate-180"/></summary>
                    <form onSubmit={e=>void handleSaveProfile(e)} className="space-y-3 border-t border-white/[0.08] pb-4 pt-3">
                      <label htmlFor="acct-display-name" className="block text-xs text-muted">Display name</label>
                      <input id="acct-display-name" name="display-name" autoComplete="name" type="text" disabled={isBusy} value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" className="h-11 w-full rounded-lg border border-white/[0.12] bg-black/30 px-3 text-sm text-white disabled:opacity-50"/>
                      <button type="submit" disabled={isBusy} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-black disabled:opacity-50 sm:w-auto">{busyAction==='save-profile'&&<span className="size-4 animate-spin rounded-full border-2 border-black/25 border-t-black"/>}Save profile</button>
                    </form>
                  </details>
                  <AccountRecoveryPanel key={authUser.uid} user={authUser}/>
                </section>
              )}


  </>
}
