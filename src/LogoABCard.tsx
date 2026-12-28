import { useState } from 'react'
import { ABCardShell, ABMiniCardRow } from './ABCardShell'
import {
  downloadLogoPng,
  downloadLogoSvg,
  getLogoFont,
  getLogoPair,
  renderLogoMarkSvg,
  type CustomLogoSpec,
  type LogoPairRequest,
} from './logoStudio'

type LogoABCardProps = {
  request: LogoPairRequest
  batch: number
  selected?: 'A' | 'B'
  headerBg?: string
  onChoose: (choice: 'A' | 'B', spec: CustomLogoSpec) => void
  onNextPair: () => void
  onPreview?: (spec: CustomLogoSpec | null) => void
  onExportStatus?: (msg: string) => void
}

export function LogoABCard({
  request,
  batch,
  selected,
  headerBg,
  onChoose,
  onNextPair,
  onPreview,
  onExportStatus,
}: LogoABCardProps) {
  const [hovered, setHovered] = useState<'A' | 'B' | null>(null)
  const [optA, optB] = getLogoPair(request, batch)
  const chosenSpec = selected === 'A' ? optA : selected === 'B' ? optB : null
  const font = getLogoFont(request.font)

  function enter(choice: 'A' | 'B', spec: CustomLogoSpec) {
    setHovered(choice)
    onPreview?.(spec)
  }

  function leave() {
    setHovered(null)
    onPreview?.(null)
  }

  return (
    <ABCardShell
      title="Logo · A / B"
      ariaLabel="Compare logos"
      onLeavePreview={leave}
      footerActions={
        <>
          {chosenSpec && (
            <>
              <button
                type="button"
                onClick={() => {
                  downloadLogoSvg(chosenSpec)
                  onExportStatus?.(`Downloaded ${chosenSpec.name} SVG.`)
                }}
                className="rounded-md px-1.5 py-0.5 text-[10px] text-muted/75 transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                SVG
              </button>
              <button
                type="button"
                onClick={() => {
                  void downloadLogoPng(chosenSpec)
                    .then(() => onExportStatus?.(`Downloaded ${chosenSpec.name} PNG (3x).`))
                    .catch(() => onExportStatus?.('Could not export PNG. Try SVG instead.'))
                }}
                className="rounded-md px-1.5 py-0.5 text-[10px] text-muted/75 transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                PNG
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              leave()
              onNextPair()
            }}
            className="rounded-md px-1.5 py-0.5 text-[10px] text-muted/75 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            Next
          </button>
        </>
      }
    >
      {([
        { choice: 'A' as const, spec: optA },
        { choice: 'B' as const, spec: optB },
      ]).map(({ choice, spec }) => {
        const markSvg = renderLogoMarkSvg(spec, 16)
        const isDarkText =
          spec.textColor.toLowerCase() === '#09090b' || spec.textColor.toLowerCase() === '#000000'
        const tileBg = isDarkText ? '#f4f4f4' : headerBg || '#141414'

        return (
          <ABMiniCardRow
            key={choice}
            choice={choice}
            title={spec.name}
            active={selected === choice}
            previewing={hovered === choice}
            visual={
              <div
                className="flex h-8 w-full items-center justify-center px-1"
                style={{ backgroundColor: tileBg }}
              >
                <span
                  className="shrink-0 leading-none"
                  dangerouslySetInnerHTML={{ __html: markSvg }}
                />
                <span className="sr-only" style={{ fontFamily: font.family }}>
                  {spec.text}
                </span>
              </div>
            }
            onHoverStart={() => enter(choice, spec)}
            onHoverEnd={leave}
            onSelect={() => {
              leave()
              onChoose(choice, spec)
            }}
          />
        )
      })}
    </ABCardShell>
  )
}
