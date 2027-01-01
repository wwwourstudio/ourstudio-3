import type {ManagedAuthViewContext} from './viewContext'
import {ChevronDown,Eye,EyeOff,LogOut,Trash2} from 'lucide-react'

type Props=Pick<ManagedAuthViewContext,'authUser'|'busyAction'|'confirmDelete'|'handleChangePassword'|'handleDeleteAccount'|'handleSignOut'|'isBusy'|'isPasswordUser'|'newPassword'|'passwordStrength'|'setConfirmDelete'|'setNewPassword'|'setShowPassword'|'showPassword'|'view'>

export function SecurityView({authUser,busyAction,confirmDelete,handleChangePassword,handleDeleteAccount,handleSignOut,isBusy,isPasswordUser,newPassword,passwordStrength,setConfirmDelete,setNewPassword,setShowPassword,showPassword,view}:Props){
  return <>
              {view === 'security' && (
                <div className="space-y-4"><h2 className="text-xl font-semibold tracking-tight text-white">Security</h2>
                  <div className="rounded-xl bg-white/[0.04] p-3.5">
                    <div className="text-[11px] font-semibold tracking-wider text-muted/75 uppercase">
                      Linked sign-in methods
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {authUser.providerData.map(p => (
                        <span
                          key={p.providerId}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-white"
                        >
                          {p.providerId === 'github.com'
                            ? 'GitHub'
                            : p.providerId === 'password'
                              ? 'Email & Password'
                              : 'Google'}
                        </span>
                      ))}
                    </div>
                  </div>

                  {isPasswordUser && (
                    <details className="group rounded-xl border border-white/[0.08] px-4" onToggle={e=>{if(!e.currentTarget.open&&!isBusy){setNewPassword('');setShowPassword(false)}}}>
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-white [&::-webkit-details-marker]:hidden">Change password <ChevronDown className="size-4 shrink-0 text-muted group-open:rotate-180"/></summary>
                    <form onSubmit={e => void handleChangePassword(e)} className="space-y-3 border-t border-white/[0.08] pb-4 pt-3">
                      <label htmlFor="acct-new-password" className="block text-[11px] font-medium text-muted">
                        Change password
                      </label>
                      <div className="relative">
                        <input
                          id="acct-new-password" name="new-password" autoComplete="new-password"
                          type={showPassword ? 'text' : 'password'}
                          minLength={6}
                          disabled={isBusy}
                          value={newPassword}
                          onChange={e => setNewPassword(e.target.value)}
                          placeholder="New password (6+ chars)"
                          className="h-10 w-full rounded-xl border border-white/[0.1] bg-black/35 pr-10 pl-3 text-[13px] text-white placeholder:text-muted/45 disabled:opacity-50"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(s => !s)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted hover:text-white"
                        >
                          {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                      </div>
                      {newPassword && (
                        <div className="flex items-center gap-2">
                          <div className="grid flex-1 grid-cols-4 gap-1">
                            {[1, 2, 3, 4].map(level => (
                              <span
                                key={level}
                                className={`h-1 rounded-full transition-colors ${
                                  level <= passwordStrength.score ? 'bg-white' : 'bg-white/12'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-[10px] text-muted">{passwordStrength.label}</span>
                        </div>
                      )}
                      <button
                        type="submit"
                        disabled={isBusy || newPassword.length < 6}
                        className="flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-white/[0.12] text-[12px] font-semibold text-white transition-colors hover:bg-white/[0.2] disabled:opacity-45"
                      >
                        {busyAction === 'change-password' && (
                          <span className="size-3.5 animate-spin rounded-full border-2 border-white/25 border-t-white" />
                        )}
                        <span>Update password</span>
                      </button>
                    </form></details>
                  )}

                  <div className="rounded-xl border border-red-200/15 p-4"><h3 className="mb-1 text-sm font-medium text-white">Account access</h3><p className="mb-3 text-xs leading-relaxed text-muted">Deleting your sign-in credential does not delete cloud projects, private history, or published releases. You may lose access to them. Export your work first. No project or release is automatically deleted.</p><div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleSignOut()}
                      className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] text-[12px] font-medium text-white transition-colors hover:bg-white/[0.1] disabled:opacity-50"
                    >
                      <LogOut className="size-3.5" />
                      <span>Sign out</span>
                    </button>
                    {!confirmDelete ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDelete(true)}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-red-500/[0.08] px-3 text-[12px] font-medium text-red-200 transition-colors hover:bg-red-500/20 disabled:opacity-50"
                      >
                        <Trash2 className="size-3.5" />
                        <span>Delete sign-in</span>
                      </button>
                    ) : (<>
                      <button type="button" disabled={isBusy} onClick={()=>setConfirmDelete(false)} className="min-h-10 rounded-lg border border-white/10 px-3 text-sm">Cancel</button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDeleteAccount()}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-red-500 px-3 text-[12px] font-semibold text-white transition-colors hover:bg-red-400 disabled:opacity-50"
                      >
                        <span>Confirm sign-in deletion</span>
                      </button></>
                    )}
                  </div></div>
                </div>
              )}

  </>
}
