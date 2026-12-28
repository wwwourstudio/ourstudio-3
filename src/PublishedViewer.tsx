import { useEffect, useState } from 'react'
import { ArrowLeft, Globe } from 'lucide-react'
import { StudioLoader } from './components/StudioLoader'
import { assets, documentFor } from './builderData'
import { loadPublishedSite, type PublishedSiteRecord } from './cloudProjects'

export function PublishedViewer({ slug }: { slug: string }) {
  const [record, setRecord] = useState<PublishedSiteRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [initialTransition, setInitialTransition] = useState(true)
  useEffect(() => {
    const timer = window.setTimeout(() => setInitialTransition(false), 380)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    void loadPublishedSite(slug)
      .then(data => {
        if (!active) return
        if (!data) {
          setError(`No published site was found at "${slug}".`)
        } else {
          setRecord(data)
        }
      })
      .catch(err => {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Unable to load published preview.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [slug])

  const imageUrls = assets.map(file => new URL(`${import.meta.env.BASE_URL}${file}`, window.location.href).href)

  if (loading || initialTransition) return <StudioLoader />

  if (error || !record) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-shell px-6 text-center">
        <Globe className="size-8 text-muted/60" />
        <div>
          <h1 className="text-base font-semibold text-white">Preview unavailable</h1>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">{error || 'This link may have been removed.'}</p>
        </div>
        <a
          href="/"
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-white px-4 text-xs font-semibold text-black hover:bg-white/90"
        >
          <ArrowLeft className="size-3.5" />
          <span>Open OurStudio Builder</span>
        </a>
      </div>
    )
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-shell">
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-line bg-panel px-3 text-[11px] text-muted">
        <div className="flex min-w-0 items-center gap-2">
          <Globe className="size-3.5 shrink-0 text-white" />
          <span className="truncate font-semibold text-white">{record.title}</span>
          <span className="rounded bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-ink">
            {record.versionLabel}
          </span>
        </div>
        <a
          href="/"
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-line bg-shell px-2.5 text-[11px] font-medium text-white hover:border-white/35"
        >
          <ArrowLeft className="size-3" />
          <span>Builder</span>
        </a>
      </div>
      <iframe
        title={`${record.title} published preview`}
        sandbox="allow-scripts"
        srcDoc={documentFor(record.site, imageUrls, { exportMultiPage: true })}
        className="min-h-0 flex-1 w-full bg-shell"
      />
    </div>
  )
}
