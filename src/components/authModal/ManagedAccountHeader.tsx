import type {ManagedAuthViewContext} from './viewContext'
import {MailCheck,Shield,UserRound} from 'lucide-react'
import {AccountGlyph,accountActionClass} from '../AccountGlyph'
import {getProviderName} from './authPresentation'

type Props=Pick<ManagedAuthViewContext,'accountVerified'|'authUser'|'cloudStatus'|'homeAlignedClose'|'isBusy'|'onClose'|'onVerificationConfirmed'|'pageLoading'|'switchView'|'view'>

export function ManagedAccountHeader({accountVerified,authUser,cloudStatus,homeAlignedClose,isBusy,onClose,onVerificationConfirmed,pageLoading,switchView,view}:Props){
  return <>
            <div className="shrink-0" data-account-header>
            {/* Signed-in account header — strictly account icon, zero photo */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-white">
                  <AccountGlyph size={20}/>
                </span>
                <div className="min-w-0">
                  <div className="[overflow-wrap:anywhere] text-[15px] font-semibold leading-snug text-white sm:text-lg">
                    {authUser.displayName || 'Account'}
                  </div>
                  <div className="[overflow-wrap:anywhere] text-xs leading-snug text-muted sm:text-sm">
                    {authUser.email || getProviderName(authUser)}
                  </div>
                </div>
              </div>
              <button type="button" onClick={onClose} disabled={isBusy||pageLoading} aria-label="Close account dialog" className={`${accountActionClass} shrink-0`}><AccountGlyph close enter={homeAlignedClose}/></button>
            </div>

            {/* Clean status row */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] sm:mt-3">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.05] px-2 py-1 text-muted">
                <span
                  className={`size-1.5 rounded-full ${
                    accountVerified ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {accountVerified ? 'Email verified' : 'Verification pending'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.05] px-2 py-1 text-muted">
                <span
                  className={`size-1.5 rounded-full ${
                    cloudStatus === 'synced'
                      ? 'bg-emerald-400'
                      : cloudStatus === 'syncing'
                        ? 'bg-white'
                        : cloudStatus === 'error'
                          ? 'bg-red-400'
                          : 'bg-white/40'
                  }`}
                />
                {cloudStatus === 'synced'
                  ? 'Cloud synced'
                  : cloudStatus === 'syncing'
                    ? 'Syncing…'
                    : cloudStatus === 'error'
                      ? 'Sync error'
                      : 'Signed in'}
              </span>
            </div>

            {/* Account sub-page tabs */}
            {!onVerificationConfirmed&&<div role="tablist" aria-label="Account pages" className="mt-3 grid grid-cols-4 rounded-xl bg-black/35 p-1 text-xs sm:text-sm"
              onKeyDown={event=>{
                if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return
                event.preventDefault();event.stopPropagation()
                const tabs=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
                const at=tabs.indexOf(document.activeElement as HTMLButtonElement)
                if(at<0||!tabs.length)return
                const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(at+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length
                tabs[next]?.focus();tabs[next]?.click()
              }}>
              {(
                [
                  { id: 'profile', label: 'Profile', icon: UserRound },
                  { id: 'my-sites', label: 'My sites', icon: UserRound },
                  { id: 'verify', label: 'Verify', icon: MailCheck },
                  { id: 'security', label: 'Security', icon: Shield },
                ] as const
              ).map(tab => {
                const TabIcon = tab.icon
                const active = view === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`account-tab-${tab.id}`}
                    aria-controls="account-tab-panel"
                    tabIndex={active?0:-1}
                    aria-selected={active}
                    onClick={() => switchView(tab.id)}
                    className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg font-medium transition-colors ${
                      active ? 'bg-white text-black' : 'text-muted hover:text-white'
                    }`}
                  >
                    <TabIcon className="hidden size-3.5 sm:block" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>}
            </div>


  </>
}
