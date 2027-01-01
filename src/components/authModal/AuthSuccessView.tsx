import type {AuthViewContext} from './viewContext'
import {BrandLogo} from '../BrandLogo'

type Props=Pick<AuthViewContext,'successLabel'>

export function AuthSuccessView({successLabel}:Props){
  return <>
<div role="status" className="flex flex-col items-center py-9 text-center">
            <BrandLogo size="lg" showWordmark={false} className="mb-5 opacity-95" />
            <div className="relative mb-5 grid size-16 place-items-center">
              <svg aria-hidden="true" viewBox="0 0 64 64" className="size-16">
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="rgba(255,255,255,0.06)"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="1.5"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeDasharray="112 64"
                  className="os-stop-arc-spin"
                  style={{ animationDuration: '1.1s' }}
                />
                <path
                  d="M21.5 32.5 28.5 39.5 43 25"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="os-auth-check-path"
                />
              </svg>
            </div>
            <h2 className="text-[20px] font-semibold tracking-tight text-white">{successLabel}</h2>
            <p className="mt-1.5 text-[12px] text-muted">Entering your studio workspace…</p>
          </div>
  </>
}
