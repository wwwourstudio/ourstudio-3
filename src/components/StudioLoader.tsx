import { BrandLogo } from './BrandLogo'
import { WaveguideBackground } from '../WaveguideBackground'

/** Displays only while the app's actual JavaScript bundle is loading. */
export function StudioLoader() {
  return (
    <div role="status" aria-label="Loading OurStudio" className="relative isolate grid min-h-dvh place-items-center overflow-hidden bg-panel">
      <WaveguideBackground pulseKey={1} mode="active" interactive={false} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(20,20,20,0.18)_0%,rgba(10,10,12,0.74)_100%)]" aria-hidden="true" />
      <div className="os-studio-loader relative z-10">
        <BrandLogo size="lg" showWordmark={false} />
      </div>
      <span className="sr-only">Loading OurStudio</span>
    </div>
  )
}
