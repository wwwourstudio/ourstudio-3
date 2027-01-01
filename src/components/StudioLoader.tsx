import {useState,type CSSProperties} from 'react'
import {startInitialMark} from '../routeMarkClock'
import { BrandLogo } from './BrandLogo'
import { LoaderPointerLens } from './LoaderPointerLens'

/** No background wave while the app is loading: only the authentic SVG mark. */
export function StudioLoader({ brief = false }: { brief?: boolean }) {
  const [elapsed]=useState(()=>startInitialMark())
  return (
    <div role="status" aria-label="Loading OurStudio" className="relative isolate grid min-h-dvh place-items-center overflow-hidden bg-[#101012]">
      <LoaderPointerLens/>
      <div data-loader-mark="true" data-mark-elapsed={elapsed} style={{'--os-mark-elapsed':`${elapsed}ms`} as CSSProperties} className={`os-studio-loader os-page-mark os-route-mark relative z-10 ${brief ? "os-studio-loader-brief" : ""}`}>
        <BrandLogo size="lg" showWordmark={false} animated />
      </div>
      <span className="sr-only">Loading OurStudio</span>
    </div>
  )
}


export function LocalInventoryUnavailable(){
 return <main className="grid min-h-dvh place-items-center bg-shell px-4 text-sm text-ink"><div role="alert" className="space-y-3 text-center"><p>Your local website inventory could not be loaded. Existing drafts have not been changed.</p><button type="button" onClick={()=>window.location.reload()} className="rounded-lg border px-3 py-2">Reload to retry</button></div></main>
}
