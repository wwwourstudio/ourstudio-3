import type {ManagedAuthViewContext} from './viewContext'
import {pickAuthProps} from './types'
import {ManagedAccountHeader} from './ManagedAccountHeader'
import {ProfileView} from './ProfileView'
import {VerificationView} from './VerificationView'
import {SecurityView} from './SecurityView'
import {MySitesPage} from '../MySitesPage'

type Props=Pick<ManagedAuthViewContext,'accountVerified'|'authUser'|'busyAction'|'cloudStatus'|'confirmDelete'|'error'|'guestHandoffStatus'|'handleChangePassword'|'handleCheckVerification'|'handleDeleteAccount'|'handleResendVerification'|'handleSaveProfile'|'handleSignOut'|'homeAlignedClose'|'info'|'isBusy'|'isPasswordUser'|'name'|'newPassword'|'onClose'|'onCreateNew'|'onOpenDepMapAccount'|'onOpenProject'|'onVerificationConfirmed'|'pageLoading'|'passwordStrength'|'projects'|'setConfirmDelete'|'setName'|'setNewPassword'|'setShowPassword'|'showPassword'|'switchView'|'verificationRequest'|'view'>

export function ManagedAccountView(context:Props){
  const {authUser,error,guestHandoffStatus,info,onClose,onCreateNew,onOpenDepMapAccount,onOpenProject,onVerificationConfirmed,pageLoading,projects,view}=context
  return <>

          <div className="os-fade-in flex min-h-0 flex-1 flex-col">
            <ManagedAccountHeader {...pickAuthProps(context,'accountVerified','authUser','cloudStatus','homeAlignedClose','isBusy','onClose','onVerificationConfirmed','pageLoading','switchView','view')}/>
            <div key={view} id="account-tab-panel" role={!onVerificationConfirmed?'tabpanel':undefined}
              aria-labelledby={!onVerificationConfirmed?`account-tab-${view}`:undefined} aria-busy={pageLoading} className="os-fade-in mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin]" data-account-scroll-panel>
              {view==='my-sites'&&<>{guestHandoffStatus}<MySitesPage user={authUser} projects={projects} onOpenProject={id=>{onClose();onOpenProject?.(id)}} onCreateNew={()=>{onClose();onCreateNew?.()}}/></>}
              <ProfileView {...pickAuthProps(context,'authUser','busyAction','handleSaveProfile','isBusy','name','setName','view')}/>
              <VerificationView {...pickAuthProps(context,'accountVerified','authUser','busyAction','handleCheckVerification','handleResendVerification','isBusy','verificationRequest','view')}/>
              <SecurityView {...pickAuthProps(context,'authUser','busyAction','confirmDelete','handleChangePassword','handleDeleteAccount','handleSignOut','isBusy','isPasswordUser','newPassword','passwordStrength','setConfirmDelete','setNewPassword','setShowPassword','showPassword','view')}/>
            {onOpenDepMapAccount&&<details className="mt-4 rounded-xl border border-white/[0.08] px-4 py-2"><summary className="cursor-pointer text-sm text-muted ">Account diagnostics</summary><button type="button" onClick={()=>{onClose();onOpenDepMapAccount()}} className="mt-2 min-h-10 text-xs text-white">View Account &amp; Auth in Dependency Map →</button></details>}
            </div>

            {error && (
              <div role="alert" className="mt-3 shrink-0 max-h-[min(100px,25dvh)] overflow-y-auto rounded-xl border border-red-400/25 bg-red-500/[0.08] px-3 py-2 text-[11.5px] leading-relaxed text-red-200">
                {error}
              </div>
            )}
            {info && (
              <div role="status" className="mt-3 shrink-0 max-h-[min(100px,25dvh)] overflow-y-auto rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-[11.5px] leading-relaxed text-white/90">
                {info}
              </div>
            )}

          </div>

  </>
}
