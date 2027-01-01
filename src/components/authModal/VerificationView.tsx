import type {ManagedAuthViewContext} from './viewContext'
import {Check,RefreshCw} from 'lucide-react'

type Props=Pick<ManagedAuthViewContext,'accountVerified'|'authUser'|'busyAction'|'handleCheckVerification'|'handleResendVerification'|'isBusy'|'verificationRequest'|'view'>

export function VerificationView({accountVerified,authUser,busyAction,handleCheckVerification,handleResendVerification,isBusy,verificationRequest,view}:Props){
  return <>
              {view === 'verify' && (
                <div className="space-y-4"><h2 className="text-xl font-semibold tracking-tight text-white">Email verification</h2>
                  <div className="rounded-xl border border-white/[0.08] p-4 text-sm leading-relaxed text-muted [overflow-wrap:anywhere]">
                    {accountVerified ? (
                      <div className="flex items-start gap-2.5 text-emerald-200">
                        <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                        <span>
                          Your email <strong className="text-white">{authUser.email}</strong> is verified. Cloud save and publishing require their own connection checks.
                        </span>
                      </div>
                    ) : (
                      <span>
                        {authUser.emailVerified?'Your email is verified, but the refreshed session is not yet confirmed. Refresh status to continue.':<>Verify <strong className="text-white">{authUser.email}</strong> to use eligible account features. Connection checks still apply.</>}
                      </span>
                    )}
                  </div>
                  {!accountVerified&&verificationRequest!=='idle'&&<p role={verificationRequest==='failed'?'alert':'status'} className="rounded-lg bg-white/[0.04] p-3 text-xs text-muted">{verificationRequest==='pending'?'Requesting a verification email…':verificationRequest==='sent'?'Verification email requested successfully. Check your inbox, then refresh status.':'Verification email could not be requested. Try resending.'}</p>}
                  {!accountVerified && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        disabled={isBusy||verificationRequest==='pending'||Boolean(authUser.emailVerified)}
                        onClick={() => void handleResendVerification()}
                        className="flex h-10 items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.06] px-3 text-[12.5px] font-semibold text-white transition-colors hover:bg-white/[0.12] disabled:opacity-50"
                      >
                        {busyAction === 'verify-send' && (
                          <span className="size-3.5 animate-spin rounded-full border-2 border-white/25 border-t-white" />
                        )}
                        <span>{verificationRequest==='idle'?'Send verification email':'Resend email'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleCheckVerification()}
                        className="flex h-10 items-center justify-center gap-2 rounded-xl bg-white px-3 text-[12.5px] font-semibold text-black transition-colors hover:bg-white/90 disabled:opacity-50"
                      >
                        {busyAction === 'verify-check' ? (
                          <span className="size-3.5 animate-spin rounded-full border-2 border-black/25 border-t-black" />
                        ) : (
                          <RefreshCw className="size-3.5" />
                        )}
                        <span>Refresh status</span>
                      </button>
                    </div>
                  )}
                </div>
              )}


  </>
}
