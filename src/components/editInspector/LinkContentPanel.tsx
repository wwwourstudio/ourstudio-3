import type {InspectorPanelContext} from './useInspectorModel'

type Props=Pick<InspectorPanelContext,'activeLinkOverride'|'defaultLinkFor'|'draftUrl'|'effectiveLink'|'isLink'|'linkMode'|'onCommitLink'|'onNavigatePage'|'parseLinkMode'|'parsePageTarget'|'selected'|'setDraftUrl'|'setLinkMode'|'site'|'sitePages'|'tab'>

export function LinkContentPanel({activeLinkOverride,defaultLinkFor,draftUrl,effectiveLink,isLink,linkMode,onCommitLink,onNavigatePage,parseLinkMode,parsePageTarget,selected,setDraftUrl,setLinkMode,site,sitePages,tab}:Props){
  return <>
        {tab === 'content' && isLink && onCommitLink && (
          <div className="space-y-2 rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold tracking-wider text-muted/80 uppercase">Link destination</span>
              {activeLinkOverride && (
                <button
                  type="button"
                  onClick={() => {
                    onCommitLink(selected.id, undefined)
                    const fallback = defaultLinkFor(selected.id)
                    const nextMode = parseLinkMode(fallback)
                    setLinkMode(nextMode)
                    setDraftUrl(nextMode === 'url' ? fallback : '')
                  }}
                  className="text-[10px] text-muted/70 transition-colors hover:text-amber-300"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-white/[0.04] p-0.5">
              {([
                { id: 'page', label: 'Page' },
                { id: 'section', label: 'Section' },
                { id: 'url', label: 'URL' },
              ] as const).map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={linkMode === opt.id}
                  onClick={() => {
                    setLinkMode(opt.id)
                    if (opt.id === 'page') {
                      const targetId = parsePageTarget(effectiveLink)
                      onCommitLink(selected.id, `page:${targetId}`)
                    } else if (opt.id === 'section') {
                      const anchor = effectiveLink.startsWith('#') && !effectiveLink.startsWith('#page-') ? effectiveLink : '#contact'
                      onCommitLink(selected.id, anchor)
                    }
                  }}
                  className={`rounded-md py-1 text-[10px] font-medium transition-colors ${
                    linkMode === opt.id ? 'bg-white text-black' : 'text-muted/75 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {linkMode === 'page' && (
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Choose site page"
                  value={parsePageTarget(effectiveLink)}
                  onChange={e => onCommitLink(selected.id, `page:${e.target.value}`)}
                  className="h-8 min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-shell px-2 text-[11px] text-white outline-none "
                >
                  {sitePages.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (/{p.slug})
                    </option>
                  ))}
                </select>
                {onNavigatePage && (
                  <button
                    type="button"
                    onClick={() => onNavigatePage(parsePageTarget(effectiveLink))}
                    title="Open this page in preview"
                    className="h-8 shrink-0 rounded-lg bg-white/[0.08] px-2.5 text-[10.5px] font-medium text-white transition-colors hover:bg-white/[0.15]"
                  >
                    Go →
                  </button>
                )}
              </div>
            )}

            {linkMode === 'section' && (
              <select
                aria-label="Choose section anchor"
                value={effectiveLink.startsWith('#') && !effectiveLink.startsWith('#page-') ? effectiveLink : '#contact'}
                onChange={e => onCommitLink(selected.id, e.target.value)}
                className="h-8 w-full rounded-lg border border-white/[0.08] bg-shell px-2 text-[11px] text-white outline-none "
              >
                <option value="#top">Top of page (#top)</option>
                <option value="#journeys">Journeys (#journeys)</option>
                <option value="#trip-list">Trip cards (#trip-list)</option>
                <option value="#pricing">Pricing (#pricing)</option>
                <option value="#about">Our story (#about)</option>
                <option value="#testimonials">Testimonials (#testimonials)</option>
                <option value="#faq">FAQ (#faq)</option>
                <option value="#contact">Footer / Contact (#contact)</option>
              </select>
            )}

            {linkMode === 'url' && (
              <form
                onSubmit={e => {
                  e.preventDefault()
                  const trimmed = draftUrl.trim()
                  if (trimmed) onCommitLink(selected.id, trimmed)
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  aria-label="Custom URL"
                  value={draftUrl}
                  onChange={e => setDraftUrl(e.target.value)}
                  onBlur={() => {
                    const trimmed = draftUrl.trim()
                    if (trimmed && trimmed !== (activeLinkOverride ?? '')) {
                      onCommitLink(selected.id, trimmed)
                    }
                  }}
                  placeholder="https://example.com or mailto:..."
                  className="h-8 min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-shell px-2.5 text-[11px] text-white outline-none placeholder:text-muted/45 "
                />
                <button
                  type="submit"
                  className="h-8 shrink-0 rounded-lg bg-white px-2.5 text-[10.5px] font-semibold text-black transition-colors hover:bg-white/90"
                >
                  Apply
                </button>
              </form>
            )}
          </div>
        )}
  </>
}
