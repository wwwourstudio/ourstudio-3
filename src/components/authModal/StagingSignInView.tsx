import type {AuthViewContext} from './viewContext'
import {BrandLogo} from '../BrandLogo'
import {isEmptyPlanningProject} from '../../projectStorage'
import {GoogleIcon} from './ProviderIcons'

type Props=Pick<AuthViewContext,'error'|'handleGoogle'|'info'|'isBusy'|'projects'>

export function StagingSignInView({error,handleGoogle,info,isBusy,projects}:Props){
  return <>
<div className="flex flex-col items-center text-center">
            <BrandLogo size="lg" />
            <h2 className="mt-5 text-lg font-semibold text-white">Sign in to OurStudio</h2>
            {projects.some(project => !isEmptyPlanningProject(project)) && (
              <p className="mt-2 text-xs text-muted">Your drafts stay on this device. You can copy a draft to your account after sign-in.</p>
            )}
            <button type="button" onClick={() => void handleGoogle()} disabled={isBusy}
              className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm font-medium text-white hover:bg-white/10 disabled:opacity-60">
              <GoogleIcon />{isBusy ? 'Signing in…' : 'Continue with Google'}
            </button>
            {error && <p role="alert" className="mt-3 text-xs text-red-200">{error}</p>}
            {info && <p role="status" className="mt-3 text-xs text-muted">{info}</p>}
          </div>
  </>
}
