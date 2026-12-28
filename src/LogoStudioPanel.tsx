import { useRef, useState } from 'react'
import {
  downloadLogoPng,
  downloadLogoSvg,
  LOGO_COLORS,
  LOGO_FONTS,
  type LogoFontId,
  type LogoPairRequest,
  type SiteLogo,
} from './logoStudio'

type LogoStudioPanelProps = {
  currentLogo?: SiteLogo | null
  defaultText: string
  defaultAccent: string
  onGeneratePair: (request: LogoPairRequest) => void
  onUploadLogo: (file: File) => void
  onResetLogo: () => void
  onExportStatus?: (msg: string) => void
  onClose: () => void
}

export function LogoStudioPanel({
  currentLogo,
  defaultText,
  defaultAccent,
  onGeneratePair,
  onUploadLogo,
  onResetLogo,
  onExportStatus,
  onClose,
}: LogoStudioPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(
    currentLogo?.kind === 'custom' ? currentLogo.text : defaultText || 'NORTHLINE',
  )
  const [font, setFont] = useState<LogoFontId>(
    currentLogo?.kind === 'custom' ? currentLogo.font : 'manrope',
  )
  const [accent, setAccent] = useState(
    currentLogo?.kind === 'custom' ? currentLogo.accent : defaultAccent || '#e6f66a',
  )
  const [textColor, setTextColor] = useState(
    currentLogo?.kind === 'custom' ? currentLogo.textColor : '#ffffff',
  )

  return (
    <div className="mb-2.5 overflow-hidden rounded-2xl bg-white/[0.04]">
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[12px] font-semibold text-white">Brand Kit</span>
          {currentLogo && (
            <span className="shrink-0 rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-white/80">
              {currentLogo.kind === 'upload' ? 'Uploaded' : currentLogo.name}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {currentLogo && (
            <button
              type="button"
              onClick={onResetLogo}
              title="Reset to default brand mark"
              className="rounded-md px-1.5 py-1 text-[10px] font-medium text-muted/80 transition-colors hover:bg-white/[0.08] hover:text-amber-300"
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Brand Kit"
            className="inline-flex size-7 items-center justify-center rounded-lg text-muted/80 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      </div>

      <div className="space-y-3 p-3 text-[11px]">
        {/* Upload custom logo */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/[0.07] px-3 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.12]"
          >
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 16V4m-5 5 5-5 5 5M4 20h16" />
            </svg>
            Upload custom logo
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,.svg"
            aria-label="Upload custom logo"
            className="hidden"
            onChange={e => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) onUploadLogo(file)
            }}
          />
        </div>

        <div className="flex items-center gap-2 text-[10px] text-muted/50">
          <span className="h-px flex-1 bg-white/[0.06]" />
          <span>or create A/B concepts</span>
          <span className="h-px flex-1 bg-white/[0.06]" />
        </div>

        {/* Custom brand text */}
        <label className="block space-y-1">
          <span className="text-[11px] text-muted/80">Brand text</span>
          <input
            type="text"
            value={text}
            maxLength={24}
            onChange={e => setText(e.target.value)}
            placeholder="NORTHLINE"
            aria-label="Logo brand text"
            className="h-8 w-full rounded-lg bg-white/[0.05] px-2.5 text-[12px] font-medium tracking-wide text-white outline-none transition-colors placeholder:text-muted/45 focus-visible:bg-white/[0.08] focus-visible:ring-1 focus-visible:ring-white/30"
          />
        </label>

        {/* Font picker */}
        <div className="space-y-1.5">
          <span className="text-[11px] text-muted/80">Font</span>
          <div className="grid grid-cols-3 gap-1">
            {LOGO_FONTS.map(opt => {
              const active = font === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFont(opt.id)}
                  style={{ fontFamily: opt.family }}
                  className={`h-7 truncate rounded-lg px-2 text-[11px] font-semibold transition-colors ${
                    active ? 'bg-white/[0.14] text-white ring-1 ring-white/25' : 'bg-white/[0.05] text-muted/85 hover:bg-white/[0.1] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Colors */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-muted/80">Mark color</span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-muted hover:bg-white/[0.1]">
              <input
                type="color"
                value={accent}
                onChange={e => setAccent(e.target.value)}
                aria-label="Logo mark color"
                className="size-3.5 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              <span className="font-mono uppercase">{accent}</span>
            </label>
          </div>
          <div className="flex items-center gap-1.5">
            {LOGO_COLORS.map(swatch => {
              const active = accent.toLowerCase() === swatch.toLowerCase()
              return (
                <button
                  key={swatch}
                  type="button"
                  aria-label={`Set logo mark color ${swatch}`}
                  onClick={() => setAccent(swatch)}
                  className={`size-5 rounded-full transition-transform hover:scale-110 ${
                    active ? 'ring-2 ring-white ring-offset-2 ring-offset-panel' : 'ring-1 ring-white/15'
                  }`}
                  style={{ backgroundColor: swatch }}
                />
              )
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-muted/80">Text color</span>
          <div className="inline-flex items-center gap-1 rounded-lg bg-white/[0.04] p-0.5">
            {(['#ffffff', '#e6f66a', '#dbc5ff', '#09090b'] as const).map(col => (
              <button
                key={col}
                type="button"
                aria-label={`Set logo text color ${col}`}
                aria-pressed={textColor.toLowerCase() === col}
                onClick={() => setTextColor(col)}
                className={`size-5 rounded-md transition-transform hover:scale-105 ${
                  textColor.toLowerCase() === col ? 'ring-2 ring-white' : 'ring-1 ring-white/20'
                }`}
                style={{ backgroundColor: col }}
              />
            ))}
            <label className="inline-flex cursor-pointer items-center justify-center rounded-md px-1 text-[10px] font-mono text-muted hover:text-white" title="Custom text color">
              <input
                type="color"
                value={textColor}
                onChange={e => setTextColor(e.target.value)}
                aria-label="Custom logo text color"
                className="size-4 cursor-pointer rounded border-0 bg-transparent p-0"
              />
            </label>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onGeneratePair({ text: text.trim() || 'NORTHLINE', font, accent, textColor })}
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-white/[0.14] text-[11px] font-medium text-white ring-1 ring-white/25 transition-colors hover:bg-white/[0.2]"
        >
          Show 2 A/B logos in chat
        </button>

        {currentLogo && (
          <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
            <span className="text-[10px] text-muted/75">Export current logo</span>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  downloadLogoSvg(currentLogo)
                  onExportStatus?.('Downloaded logo SVG.')
                }}
                className="inline-flex h-6 items-center gap-1 rounded-md bg-white/[0.07] px-2 text-[10px] font-semibold text-white transition-colors hover:bg-white/[0.14]"
              >
                SVG
              </button>
              <button
                type="button"
                onClick={() => {
                  void downloadLogoPng(currentLogo)
                    .then(() => onExportStatus?.('Downloaded logo PNG (3x).'))
                    .catch(() => onExportStatus?.('Could not export PNG. Try SVG instead.'))
                }}
                className="inline-flex h-6 items-center gap-1 rounded-md bg-white/[0.07] px-2 text-[10px] font-semibold text-white transition-colors hover:bg-white/[0.14]"
              >
                PNG
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
