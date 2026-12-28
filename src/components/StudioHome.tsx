import { useState, type FormEvent, type ReactNode } from 'react'
import { WaveguideBackground } from '../WaveguideBackground'
import { BrandLogo } from './BrandLogo'
import { SendStopButton } from './SendStopButton'

export function StudioHome({ onStart, onResume, planning, onImport, importError }: {
  onStart: (prompt: string) => void
  onResume?: () => void
  planning?: ReactNode
  onImport?: (file: File) => void
  importError?: string
}) {
  const [value, setValue] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = value.trim()
    if (text) onStart(text)
  }
  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center overflow-x-clip bg-shell px-4 py-6 sm:px-5 sm:py-12 text-ink">
      <WaveguideBackground pulseKey={0} mode="ambient" interactive />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(20,20,20,0.18)_0%,rgba(10,10,12,0.74)_100%)]" aria-hidden="true" />
      <div className="relative z-10 flex w-full max-w-[640px] flex-col items-center gap-4 sm:gap-7">
        <BrandLogo size="lg" />
        {planning ?? <form onSubmit={submit} className="flex w-full items-end gap-2 rounded-2xl border border-white/15 bg-[#181818]/95 p-3 shadow-[0_20px_70px_#0007] transition-colors focus-within:border-white/40 sm:p-4">
          <label htmlFor="studio-first-prompt" className="sr-only">What would you like to build?</label>
          <textarea
            id="studio-first-prompt"
            autoFocus
            rows={2}
            value={value}
            onChange={event => setValue(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
                event.currentTarget.form?.requestSubmit()
              }
            }}
            placeholder="What would you like to build?"
            className="field-sizing-content min-h-16 max-h-48 min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-base leading-6 text-white outline-none placeholder:text-white/55"
          />
          <SendStopButton running={false} canSend={Boolean(value.trim())} onStop={() => {}} />
        </form>}
        {!planning && importError && <p role="alert" className="text-xs text-red-300">{importError}</p>}
        {!planning && onImport && <label className="cursor-pointer text-xs text-white/60 hover:text-white">Import private project into this account<input type="file" accept=".json,application/json" className="sr-only" onChange={e=>{const f=e.target.files?.[0]; if(f)onImport(f); e.target.value=''}} /></label>}
        {!planning && onResume && <button type="button" onClick={onResume} className="rounded-md px-3 py-2 text-xs text-white/60 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">Continue editing</button>}
      </div>
    </main>
  )
}
