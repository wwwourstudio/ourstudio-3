import {
  downloadLogoPng,
  downloadLogoSvg,
  getLogoFont,
  getLogoPair,
  renderLogoMarkSvg,
  TOTAL_LOGO_PAIRS,
  type CustomLogoSpec,
  type LogoPairRequest,
} from './logoStudio'

type LogoABCardProps = {
  request: LogoPairRequest
  batch: number
  selected?: 'A' | 'B'
  onChoose: (choice: 'A' | 'B', spec: CustomLogoSpec) => void
  onNextPair: () => void
  onPreview?: (spec: CustomLogoSpec | null) => void
  onExportStatus?: (msg: string) => void
}

export function LogoABCard({
  request,
  batch,
  selected,
  onChoose,
  onNextPair,
  onPreview,
  onExportStatus,
}: LogoABCardProps) {
  const [optA, optB] = getLogoPair(request, batch)
  const chosenSpec = selected === 'A' ? optA : selected === 'B' ? optB : null
  const displayPair = (batch % TOTAL_LOGO_PAIRS) + 1
  const font = getLogoFont(request.font)

  const renderTile = (choice: 'A' | 'B', spec: CustomLogoSpec) => {
    const isChosen = selected === choice
    const markSvg = renderLogoMarkSvg(spec, 26)
    const isDarkText = spec.textColor.toLowerCase() === '#09090b' || spec.textColor.toLowerCase() === '#000000'
    const canvasBg = isDarkText ? 'bg-[#f3f3eb]' : 'bg-[#151a16]'

    return (
      <div
        key={choice}
        className={`flex min-w-0 flex-col overflow-hidden rounded-xl border transition-colors ${
          isChosen
            ? 'border-white/55 bg-white/[0.08]'
            : 'border-white/[0.08] bg-shell/90 hover:border-white/25'
        }`}
      >
        <button
          type="button"
          onClick={() => onChoose(choice, spec)}
          className="group flex flex-1 flex-col text-left"
          aria-label={`Choose logo option ${choice}: ${spec.name}`}
        >
          <div className={`relative flex h-20 w-full items-center justify-center overflow-hidden px-3 ${canvasBg}`}>
            <span
              className={`absolute top-1.5 left-1.5 inline-flex size-5 items-center justify-center rounded-md text-[10px] font-bold ${
                isChosen ? 'bg-white text-black' : 'bg-black/45 text-white/90'
              }`}
            >
              {choice}
            </span>
            <div
              className={`inline-flex max-w-full items-center gap-2 transition-transform duration-150 group-hover:scale-[1.03] ${
                spec.layout === 'badge'
                  ? 'rounded-full bg-white/[0.07] px-2.5 py-1.5'
                  : spec.layout === 'underline'
                    ? 'border-b-2 pb-1'
                    : ''
              }`}
              style={
                spec.layout === 'badge'
                  ? { border: `1px solid ${spec.accent}66` }
                  : spec.layout === 'underline'
                    ? { borderColor: spec.accent }
                    : undefined
              }
            >
              <span
                className="shrink-0 leading-none"
                dangerouslySetInnerHTML={{ __html: markSvg }}
              />
              <span
                className="truncate leading-none"
                style={{
                  fontFamily: font.family,
                  fontWeight: font.weight,
                  letterSpacing: font.letterSpacing,
                  color: spec.textColor,
                  fontSize: spec.text.length > 12 ? 12 : 14,
                }}
              >
                {spec.text}
              </span>
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
            <div className="min-w-0">
              <div className="truncate text-[11px] font-semibold text-white">{spec.name}</div>
              <div className="mt-0.5 truncate text-[10px] text-muted/70">{spec.subtitle}</div>
            </div>
            <span
              className={`inline-flex h-7 w-full items-center justify-center rounded-lg text-[11px] font-semibold transition-colors ${
                isChosen
                  ? 'bg-white text-black'
                  : 'bg-white/[0.08] text-white group-hover:bg-white group-hover:text-black'
              }`}
            >
              {isChosen ? `Selected ${choice}` : `Use ${choice}`}
            </span>
          </div>
        </button>
      </div>
    )
  }

  return (
    <div className="mt-2.5 space-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-2.5">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {renderTile('A', optA)}
        {renderTile('B', optB)}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 pt-0.5">
        <span className="text-[10px] tabular-nums text-muted/65">
          Pair {displayPair} of {TOTAL_LOGO_PAIRS} · {font.label}
        </span>
        <div className="inline-flex items-center gap-1">
          {chosenSpec && (
            <>
              <button
                type="button"
                onClick={() => {
                  downloadLogoSvg(chosenSpec)
                  onExportStatus?.(`Downloaded ${chosenSpec.name} SVG.`)
                }}
                className="inline-flex h-7 items-center rounded-lg bg-white/[0.06] px-2 text-[10px] font-semibold text-white transition-colors hover:bg-white/[0.14]"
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
                className="inline-flex h-7 items-center rounded-lg bg-white/[0.06] px-2 text-[10px] font-semibold text-white transition-colors hover:bg-white/[0.14]"
              >
                PNG
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              onPreview?.(null)
              onNextPair()
            }}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-white/[0.07] px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.14]"
          >
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 7a9 9 0 1 0 1 8m-1-12v5h-5" />
            </svg>
            Next 2
          </button>
        </div>
      </div>
    </div>
  )
}
