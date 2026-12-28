import type { CSSProperties } from 'react'

/** One monochrome profile shape and two topology-compatible Bézier strokes for
 * the close glyph. No idle motion, hand, orbit, external image or animation library. */
const profileHead='M12 4.15 C9.55 4.15 7.65 6.08 7.65 8.48 C7.65 10.88 9.55 12.8 12 12.8 C14.45 12.8 16.35 10.88 16.35 8.48 C16.35 6.08 14.45 4.15 12 4.15'
const profileShoulders='M4.7 19.85 C5.2 17.9 6.4 16.35 8.05 15.5 C9.25 14.86 10.6 14.55 12 14.55 C13.4 14.55 14.75 14.86 15.95 15.5 C17.6 16.35 18.8 17.9 19.3 19.85'
const closeHead='M7 7 C7.85 7.85 8.67 8.67 9.5 9.5 C10.33 10.33 11.17 11.17 12 12 C12.83 12.83 13.67 13.67 14.5 14.5 C15.33 15.33 16.17 16.17 17 17'
const closeShoulders='M7 17 C7.85 16.15 8.67 15.33 9.5 14.5 C10.33 13.67 11.17 12.83 12 12 C12.83 11.17 13.67 10.33 14.5 9.5 C15.33 8.67 16.17 7.83 17 7'
const paths={
  '--os-account-profile-head':`path("${profileHead}")`,
  '--os-account-profile-shoulders':`path("${profileShoulders}")`,
  '--os-account-close-head':`path("${closeHead}")`,
  '--os-account-close-shoulders':`path("${closeShoulders}")`,
} as CSSProperties

/** Exact shared visual geometry for the account trigger and the dialog-owned close control. */
export const accountActionClass='os-account-trigger inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.025] text-white/70 transition-colors hover:border-white/25 hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40'

export function AccountGlyph({close=false,enter=false,size=20}:{close?:boolean;enter?:boolean;size?:number}){
  return <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"
    data-account-glyph={close?'close':'profile'} data-account-enter={enter?'true':'false'}
    className="os-account-glyph shrink-0" style={paths}>
    <path className="os-account-glyph-head" pathLength="1" d={close?closeHead:profileHead}/>
    <path className="os-account-glyph-shoulders" pathLength="1" d={close?closeShoulders:profileShoulders}/>
  </svg>
}
