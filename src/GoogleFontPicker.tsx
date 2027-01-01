import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, RotateCcw, Search, Sparkles } from 'lucide-react'
import {
  ensureGoogleFontLoaded,
  extractFontFamilyName,
  formatGoogleFontStack,
  getSuggestedGoogleFonts,
  GOOGLE_FONTS_CATALOG,
  normalizeGoogleFontQuery,
  type FontCategory,
  type GoogleFontEntry,
} from './googleFonts'

type CategoryTab = 'suggested' | 'all' | FontCategory

const CATEGORY_TABS: Array<{ id: CategoryTab; label: string }> = [
  { id: 'suggested', label: 'Suggested' },
  { id: 'all', label: 'All' },
  { id: 'sans', label: 'Sans' },
  { id: 'serif', label: 'Serif' },
  { id: 'display', label: 'Display' },
  { id: 'mono', label: 'Mono' },
  { id: 'script', label: 'Script' },
]

function FontPreviewRow({
  entry,
  active,
  sampleText,
  onHover,
  onSelect,
}: {
  entry: GoogleFontEntry
  active: boolean
  sampleText: string
  onHover?: (family: string | null) => void
  onSelect: (entry: GoogleFontEntry) => void
}) {
  const rowRef = useRef<HTMLButtonElement>(null)
  const [sampleReady,setSampleReady]=useState(false)
  useEffect(()=>{
    if(!document.fonts)return
    let alive=true
    const check=()=>{if(alive)setSampleReady(Array.from(document.fonts).some(face=>extractFontFamilyName(face.family).toLowerCase()===entry.family.toLowerCase()&&face.status==='loaded'))}
    check();document.fonts.addEventListener('loadingdone',check);document.fonts.addEventListener('loadingerror',check);void document.fonts.ready.then(check)
    return()=>{alive=false;document.fonts.removeEventListener('loadingdone',check);document.fonts.removeEventListener('loadingerror',check)}
  },[entry.family])

  useEffect(() => {
    const el = rowRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      ensureGoogleFontLoaded(entry.family, true)
      return
    }
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(e => e.isIntersecting)) {
          ensureGoogleFontLoaded(entry.family, true)
          observer.disconnect()
        }
      },
      { rootMargin: '120px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [entry.family])

  const stack = formatGoogleFontStack(entry.family, entry.category)

  return (
    <button
      ref={rowRef}
      type="button"
      onMouseEnter={() => {
        ensureGoogleFontLoaded(entry.family, false)
        onHover?.(entry.family)
      }}
      onFocus={() => {
        ensureGoogleFontLoaded(entry.family, false)
        onHover?.(entry.family)
      }}
      onBlur={() => onHover?.(null)}
      onClick={() => {
        ensureGoogleFontLoaded(entry.family, false)
        onSelect(entry)
      }}
      aria-pressed={active}
      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition-colors duration-150 ${
        active
          ? 'bg-white/[0.12] text-white'
          : 'text-white/85 hover:bg-white/[0.06] hover:text-white'
      }`}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden="true"
          className="w-12 shrink-0 text-center text-[25px] leading-none text-white/90"
          style={{ fontFamily: stack }}
        >
          {sampleText}
        </span>
        <span className="min-w-0">
          <span
            className="block truncate text-[14px] leading-tight text-white"
            style={{ fontFamily: stack }}
          >
            {entry.family}
          </span>
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <span className="text-[9.5px] uppercase tracking-wider text-muted/50">
          {entry.category}
        </span>
        {!sampleReady&&<span className="text-[9px] text-white/50" title="Requested face is not confirmed loaded; this sample may be using a fallback.">Fallback</span>}
        {active && <Check className="size-3 text-white" />}
      </div>
    </button>
  )
}

type GoogleFontPickerProps = {
  label?: string
  value?: string
  defaultFamily?: string
  suggestKind?: 'display' | 'body'
  sampleText?: string
  defaultOpen?: boolean
  disabled?: boolean
  onPreviewFont?: (cssStack: string | null, family: string | null) => void
  onCommitFont: (cssStack: string, family: string) => void
  onResetFont?: () => void
}

export function GoogleFontPicker({
  label = 'Font',
  value,
  defaultFamily = 'Manrope',
  suggestKind = 'body',
  sampleText = 'Aa',
  defaultOpen = false,
  disabled = false,
  onPreviewFont,
  onCommitFont,
  onResetFont,
}: GoogleFontPickerProps) {
  const [open, setOpen] = useState(defaultOpen)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryTab>('suggested')

  const activeName = extractFontFamilyName(value)
  const displayName = activeName || defaultFamily
  const activeStack = formatGoogleFontStack(displayName)

  useEffect(() => {
    if (!disabled&&displayName) ensureGoogleFontLoaded(displayName, false)
  }, [displayName,disabled])

  const suggestedEntries = useMemo(
    () => getSuggestedGoogleFonts(suggestKind),
    [suggestKind],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const source =
      q.length > 0
        ? GOOGLE_FONTS_CATALOG
        : category === 'suggested'
          ? suggestedEntries
          : category === 'all'
            ? GOOGLE_FONTS_CATALOG
            : GOOGLE_FONTS_CATALOG.filter(entry => entry.category === category)

    if (!q) return source
    return source.filter(
      entry =>
        entry.family.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q),
    )
  }, [category, query, suggestedEntries])

  const normalizedCustom = useMemo(() => normalizeGoogleFontQuery(query), [query])
  const hasExactMatch = useMemo(() => {
    if (!normalizedCustom) return true
    return GOOGLE_FONTS_CATALOG.some(
      entry => entry.family.toLowerCase() === normalizedCustom.toLowerCase(),
    )
  }, [normalizedCustom])

  const handleSelect = (family: string, cat?: FontCategory) => {
    ensureGoogleFontLoaded(family, false)
    const stack = formatGoogleFontStack(family, cat)
    onPreviewFont?.(null, null)
    onCommitFont(stack, family)
    if (!defaultOpen) setOpen(false)
  }

  return (
    <div
      className="space-y-1.5"
      onMouseLeave={() => onPreviewFont?.(null, null)}
    >
      {!defaultOpen && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled}
            onClick={() => setOpen(v => !v)}
            aria-expanded={open}
            className="flex h-9 min-w-0 flex-1 items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-2.5 text-left transition-colors duration-150 hover:bg-white/[0.08]"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-white/[0.06] text-[12px] text-white"
                style={{ fontFamily: activeStack }}
              >
                Aa
              </span>
              <div className="min-w-0">
                <div className="text-[10px] leading-none text-muted/70">{label}</div>
                <div
                  className="mt-0.5 truncate text-[12.5px] font-medium leading-tight text-white"
                  style={{ fontFamily: activeStack }}
                >
                  {displayName}
                </div>
              </div>
            </div>
            <ChevronDown
              className={`size-3.5 shrink-0 text-muted/75 transition-transform duration-150 ${
                open ? 'rotate-180' : ''
              }`}
            />
          </button>
          {activeName && onResetFont && (
            <button
              type="button"
              onClick={() => {
                onPreviewFont?.(null, null)
                onResetFont()
              }}
              title="Reset font"
              aria-label="Reset font"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.04] text-muted/75 transition-colors hover:bg-white/[0.09] hover:text-white"
            >
              <RotateCcw className="size-3.5" />
            </button>
          )}
        </div>
      )}

      {open && (
        <div className="overflow-hidden rounded-xl bg-white/[0.03] ring-1 ring-white/[0.07]">
          <div className="flex items-center gap-1.5 border-b border-white/[0.06] px-2 py-1.5">
            <Search className="size-3 shrink-0 text-muted/60" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && normalizedCustom) {
                  e.preventDefault()
                  const match = filtered[0]
                  if (match && query.trim().length > 0 && hasExactMatch) {
                    handleSelect(match.family, match.category)
                  } else {
                    handleSelect(normalizedCustom)
                  }
                }
              }}
              placeholder="Search or type any Google Font…"
              aria-label="Search Google Fonts"
              className="h-6 min-w-0 flex-1 bg-transparent text-[11px] text-white outline-none placeholder:text-muted/45"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="shrink-0 text-[10px] text-muted/65 hover:text-white"
              >
                Clear
              </button>
            )}
          </div>

          {query.trim().length === 0 && (
            <div className="flex items-center gap-1 overflow-x-auto border-b border-white/[0.06] px-2 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {CATEGORY_TABS.map(tab => {
                const active = category === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(tab.id)}
                    className={`shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors duration-150 ${
                      active
                        ? 'bg-white text-black'
                        : 'bg-white/[0.04] text-muted/80 hover:bg-white/[0.09] hover:text-white'
                    }`}
                  >
                    {tab.id === 'suggested' ? (
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="size-2.5" />
                        <span>{tab.label}</span>
                      </span>
                    ) : (
                      tab.label
                    )}
                  </button>
                )
              })}
            </div>
          )}

          <div className="max-h-[188px] space-y-0.5 overflow-y-auto p-1.5">
            {filtered.map(entry => (
              <FontPreviewRow
                key={entry.family}
                entry={entry}
                active={displayName.toLowerCase() === entry.family.toLowerCase()}
                sampleText={sampleText}
                onHover={fam =>
                  onPreviewFont?.(
                    fam ? formatGoogleFontStack(fam, entry.category) : null,
                    fam,
                  )
                }
                onSelect={picked => handleSelect(picked.family, picked.category)}
              />
            ))}

            {normalizedCustom && !hasExactMatch && (
              <button
                type="button"
                onClick={() => handleSelect(normalizedCustom)}
                onMouseEnter={() => {
                  ensureGoogleFontLoaded(normalizedCustom, false)
                  onPreviewFont?.(formatGoogleFontStack(normalizedCustom), normalizedCustom)
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg bg-white/[0.06] px-2.5 py-2 text-left text-[11px] font-medium text-white transition-colors hover:bg-white/[0.12]"
              >
                <span className="truncate">
                  Load &ldquo;{normalizedCustom}&rdquo; from Google Fonts
                </span>
                <span className="shrink-0 text-[9.5px] uppercase tracking-wider text-muted/70">
                  Apply
                </span>
              </button>
            )}

            {filtered.length === 0 && hasExactMatch && (
              <div className="py-4 text-center text-[11px] text-muted/65">
                No matching fonts
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
