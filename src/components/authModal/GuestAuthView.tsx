import type {AuthViewContext} from './viewContext'
import {ArrowLeft,Eye,EyeOff} from 'lucide-react'
import {BrandLogo} from '../BrandLogo'
import {isEmptyPlanningProject} from '../../projectStorage'
import {GoogleIcon,GithubIcon} from './ProviderIcons'

type Props=Pick<AuthViewContext,'authUser'|'busyAction'|'email'|'error'|'handleAuthSubmit'|'handleGithub'|'handleGoogle'|'info'|'isBusy'|'name'|'onClose'|'onOpenDepMapAccount'|'password'|'passwordStrength'|'projects'|'resetSent'|'setEmail'|'setName'|'setPassword'|'setShowPassword'|'showPassword'|'switchView'|'view'>

export function GuestAuthView({authUser,busyAction,email,error,handleAuthSubmit,handleGithub,handleGoogle,info,isBusy,name,onClose,onOpenDepMapAccount,password,passwordStrength,projects,resetSent,setEmail,setName,setPassword,setShowPassword,showPassword,switchView,view}:Props){
  return <>
<div key={view} className="os-fade-in">
            {/* Shared BrandLogo matching the header */}
            <div className="flex flex-col items-center text-center">
              <BrandLogo size="lg" />
              <h2 className="mt-5 text-[19px] font-semibold tracking-tight text-white">
                {view === 'signup'
                  ? 'Create your studio account'
                  : view === 'reset'
                    ? 'Reset your password'
                    : 'Sign in to your workspace'}
              </h2>
              {!authUser&&projects.some(project=>!isEmptyPlanningProject(project))&&<p className="mt-2 text-[11px] leading-relaxed text-muted">Your current guest editor draft is saved to your verified account when you sign in with Google. The original stays on this device. Other drafts stay on this device.</p>}
              <p className="mt-1 text-[12px] leading-relaxed text-muted">
                {view === 'reset'
                  ? 'We will email you a link to reset your password.'
                  : 'Back up your sites, versions, and published links.'}
              </p>
            </div>

            {view !== 'reset' && (
              <>
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleGoogle()}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.06] px-3 text-[12.5px] font-semibold text-white transition-all hover:border-white/25 hover:bg-white/[0.12] active:scale-[0.985] disabled:opacity-50"
                  >
                    {busyAction === 'google' ? (
                      <span className="size-4 animate-spin rounded-full border-2 border-white/25 border-t-white" />
                    ) : (
                      <GoogleIcon />
                    )}
                    <span>Google</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleGithub()}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.06] px-3 text-[12.5px] font-semibold text-white transition-all hover:border-white/25 hover:bg-white/[0.12] active:scale-[0.985] disabled:opacity-50"
                  >
                    {busyAction === 'github' ? (
                      <span className="size-4 animate-spin rounded-full border-2 border-white/25 border-t-white" />
                    ) : (
                      <GithubIcon />
                    )}
                    <span>GitHub</span>
                  </button>
                </div>

                <div className="my-4 flex items-center gap-3">
                  <span className="h-px flex-1 bg-white/[0.08]" />
                  <span className="text-[10.5px] font-medium tracking-wider text-muted/65 uppercase">
                    or with email
                  </span>
                  <span className="h-px flex-1 bg-white/[0.08]" />
                </div>
              </>
            )}

            <form onSubmit={e => void handleAuthSubmit(e)} className={`${view === 'reset' ? 'mt-5' : ''} space-y-3`}>
              {view === 'signup' && (
                <div>
                  <label htmlFor="auth-name" className="mb-1 block text-[11px] font-medium text-muted">
                    Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    disabled={isBusy}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="h-10 w-full rounded-xl border border-white/[0.1] bg-black/35 px-3 text-[13px] text-white placeholder:text-muted/45 disabled:opacity-50"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1 block text-[11px] font-medium text-muted">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  name="email" autoComplete={view==='signin'?'username':'email'}
                  required
                  disabled={isBusy}
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@studio.com"
                  className="h-10 w-full rounded-xl border border-white/[0.1] bg-black/35 px-3 text-[13px] text-white placeholder:text-muted/45 disabled:opacity-50"
                />
              </div>

              {view !== 'reset' && (
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="auth-password" className="text-[11px] font-medium text-muted">
                      Password
                    </label>
                    {view === 'signin' && (
                      <button
                        type="button"
                        onClick={() => switchView('reset')}
                        className="text-[10.5px] font-medium text-muted/75 transition-colors hover:text-white"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={view === 'signup' ? 'new-password' : 'current-password'}
                      required
                      minLength={6}
                      disabled={isBusy}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-10 w-full rounded-xl border border-white/[0.1] bg-black/35 pr-10 pl-3 text-[13px] text-white placeholder:text-muted/45 disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(s => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted transition-colors hover:text-white"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>

                  {view === 'signup' && password && (
                    <div className="mt-2 flex items-center gap-2">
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
                      <span className="text-[10px] font-medium text-muted">{passwordStrength.label}</span>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-400/25 bg-red-500/[0.08] px-3 py-2 text-[11.5px] leading-relaxed text-red-200"
                >
                  {error}
                </div>
              )}

              {info && (
                <div
                  role="status"
                  className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-[11.5px] leading-relaxed text-white/90"
                >
                  {info}
                </div>
              )}

              <button
                type="submit"
                disabled={isBusy}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-[13px] font-semibold text-black transition-all hover:bg-white/90 active:scale-[0.985] disabled:opacity-50"
              >
                {(busyAction === 'email' || busyAction === 'reset') && (
                  <span className="size-4 animate-spin rounded-full border-2 border-black/25 border-t-black" />
                )}
                <span>
                  {view === 'signup'
                    ? 'Create account'
                    : view === 'reset'
                      ? resetSent
                        ? 'Resend reset link'
                        : 'Send reset link'
                      : 'Sign in'}
                </span>
              </button>
            </form>

            <div className="mt-4 flex flex-col items-center gap-2 text-center text-[11.5px] text-muted">
              {view === 'signin' ? (
                <span>
                  New to OurStudio?{' '}
                  <button
                    type="button"
                    onClick={() => switchView('signup')}
                    className="font-semibold text-white transition-opacity hover:opacity-85"
                  >
                    Create account
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => switchView('signin')}
                  className="inline-flex items-center gap-1 font-semibold text-white transition-opacity hover:opacity-85"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>Back to sign in</span>
                </button>
              )}

              {onOpenDepMapAccount && (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onOpenDepMapAccount()
                  }}
                  className="text-[10.5px] text-muted/65 transition-colors hover:text-white"
                >
                  Inspect auth leaves in Dependency Map
                </button>
              )}
            </div>
          </div>
  </>
}
