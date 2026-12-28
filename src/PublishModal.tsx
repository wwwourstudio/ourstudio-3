import { buildDependencyMap } from './dependencyMap'
import { validResponsiveEvidence, type ResponsiveEvidence } from './responsiveVerification'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { User } from 'firebase/auth'
import { Check, Copy, Download, ExternalLink, Globe, Loader2, RefreshCw, Trash2, X } from 'lucide-react'
import {
  listPublishedSites,
  publishSiteToCloud,
  sanitizeSlug,
  unpublishSiteFromCloud,
  type PublishedSiteSummary,
} from './cloudProjects'
import type { Site, Version } from './builderData'
import { formatBytes } from './imageCompression'

import {ReleaseProgressPanel} from './components/ReleaseProgressPanel'
import {checkReleaseAuthority} from './releaseClient'
import {canonicalJson} from './releaseProtocol'
import {startReview, reviewed, requested, received, readback, blocked, fraction, type ReleaseProgress} from './releaseProgress'
type PublishTab = 'publish' | 'published'

export function PublishModal({
  open,
  projectName,
  projectId,
  versionIndex,
  versionLabel,
  versionSnapshot,
  site,
  responsiveEvidence,
  capabilityBlockedReason,
  authUser,
  exporting,
  onClose,
  onSignIn,
  onDownloadHtml,
  onPublished,
  onProgress,
  onUnpublished,
}: {
  open: boolean
  projectName: string
  projectId: string
  versionIndex: number
  versionLabel: string
  versionSnapshot?:Version
  site: Site
  responsiveEvidence?: ResponsiveEvidence | null
  capabilityBlockedReason?: string
  authUser: User | null
  exporting: boolean
  onClose: () => void
  onSignIn: () => Promise<void>
  onDownloadHtml: () => Promise<void>
  onPublished: (slug: string, url: string) => void
  onProgress?: (phase: 'idle' | 'publishing' | 'confirmed', completion?:number) => void
  onUnpublished?: (slug: string) => void
}) {
  const defaultSlug = sanitizeSlug(`${projectName}-${versionLabel}`)
  const [tab, setTab] = useState<PublishTab>('publish')
  const [slug, setSlug] = useState(defaultSlug)
  const [publishing, setPublishing] = useState(false)
  const [workflow,setWorkflow]=useState<ReleaseProgress|null>(null)
  const dlg=useRef<HTMLDialogElement>(null)
  const attempt=useRef(0),working=useRef(false),chosen=useRef('')
  useEffect(()=>{
    if(!open)return
    const el=dlg.current,previous=document.activeElement as HTMLElement|null
    if(el&&!el.open)el.showModal()
    return ()=>{if(el?.open)el.close();if(previous?.isConnected)previous.focus({preventScroll:true})}
  },[open])
  useEffect(()=>{
    attempt.current++;working.current=false;setWorkflow(null);setPublishing(false)
    return ()=>{attempt.current++;working.current=false}
  },[open,projectId,versionIndex,authUser?.uid])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [publishedUrl, setPublishedUrl] = useState('')
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null)

  const listRequest=useRef(0)
  const [publishedList, setPublishedList] = useState<PublishedSiteSummary[]>([])
  const [listLoading, setListLoading] = useState(false)
  const [listError, setListError] = useState('')
  const [busySlug, setBusySlug] = useState<string | null>(null)

  const loadList = useCallback(async () => {
    const token=++listRequest.current
    if (!authUser) {
      setPublishedList([])
      setListError('')
      return
    }
    setListLoading(true)
    setListError('')
    try {
      const items = await listPublishedSites(authUser)
      if(token===listRequest.current)setPublishedList(items)
    } catch (err) {
      if(token===listRequest.current)setListError(err instanceof Error ? err.message : 'Could not load published sites.')
    } finally {
      if(token===listRequest.current)setListLoading(false)
    }
  }, [authUser])

  useEffect(()=>{listRequest.current++;setPublishedList([]);setListError('');setListLoading(false);return ()=>{listRequest.current++}},[open,authUser?.uid])

  useEffect(() => {
    if (open) {
      setSlug(defaultSlug)
      setError('')
      setNotice('')
      setCopiedSlug(null)
      setPublishedUrl('')
      if (authUser) {
        void loadList()
      }
    }
  }, [open, defaultSlug, authUser, loadList])

  useEffect(() => {
    if (open && tab === 'published' && authUser) {
      void loadList()
    }
  }, [open, tab, authUser, loadList])

  if (!open) return null
  // Local snapshot release gate: no static or responsive success is inferred from UI state.
  const responsiveVerified = validResponsiveEvidence(site, responsiveEvidence)
  const releaseCompiled = !capabilityBlockedReason && responsiveVerified && site.buildPhase==='compiled' && !!versionSnapshot && canonicalJson(versionSnapshot.site)===canonicalJson(site) && buildDependencyMap(site, undefined, responsiveEvidence).compiled
  const releaseBlock = capabilityBlockedReason || (!responsiveVerified ? 'Responsive layout must pass the rendered browser check for this exact version.' : site.buildPhase!=='compiled' ? 'The website plan must be completed before release.' : !versionSnapshot||canonicalJson(versionSnapshot.site)!==canonicalJson(site) ? 'The exact saved revision is unavailable.' : !releaseCompiled ? 'This version has unresolved dependency errors. Fix them before publishing.' : '')

  const checks={compiled:releaseCompiled,responsive:responsiveVerified,signedIn:Boolean(authUser),reason:releaseBlock}
  const close=()=>{if(!working.current)onClose()}
  function show(state:ReleaseProgress,phase?:'idle'|'publishing'|'confirmed'){setWorkflow(state);if(phase)onProgress?.(phase,fraction(state))}
  async function publishExact(review:ReleaseProgress,token:number) {
    if(!authUser||!releaseCompiled||review.phase!=='ready'||token!==attempt.current)return
    working.current=true;setPublishing(true);setBusySlug(chosen.current)
    let stage=requested(review);show(stage,'publishing')
    try{
      const result=await publishSiteToCloud(authUser,chosen.current,projectId,versionIndex,site,versionSnapshot,()=>{
        if(token!==attempt.current)return
        stage=received(stage);show(stage,'publishing')
      })
      if(token!==attempt.current)return
      stage=readback(stage,result.url,window.location.origin)
      if(stage.phase!=='confirmed')throw new Error('Exact public artifact not confirmed.')
      setSlug(result.slug);setPublishedUrl(result.url)
      onPublished(result.slug,result.url);show(stage,'confirmed');void loadList()
    }catch(err){if(token===attempt.current)show(blocked(stage,err instanceof Error?err.message:'Could not confirm release.'),'idle')}
    finally{if(token===attempt.current){working.current=false;setPublishing(false);setBusySlug(null)}}
  }
  async function review(targetSlug?:string,publishAfter=false){
    if(working.current)return
    const token=++attempt.current;working.current=true
    chosen.current=sanitizeSlug(targetSlug??slug)
    let stage=startReview(checks);show(stage)
    const result=await checkReleaseAuthority()
    if(token!==attempt.current)return
    stage=reviewed(stage,checks,result.configured,result.reason)
    working.current=false;show(stage)
    if(publishAfter&&stage.phase==='ready')await publishExact(stage,token)
  }
  const handlePublish=(targetSlug?:string)=>review(targetSlug,true)

  const handleUnpublish = async (targetSlug: string) => {
    if (!authUser) return
    setBusySlug(targetSlug)
    setListError('')
    setNotice('')
    try {
      await unpublishSiteFromCloud(authUser, targetSlug)
      setPublishedList(prev => prev.filter(item => item.slug !== targetSlug))
      if (publishedUrl.includes(`preview=${encodeURIComponent(targetSlug)}`)) {
        setPublishedUrl('')
      }
      setNotice(`Unpublished /?preview=${targetSlug}.`)
      onUnpublished?.(targetSlug)
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Could not unpublish this link.')
    } finally {
      setBusySlug(null)
    }
  }

  const handleCopy = async (url: string, key: string) => {
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setCopiedSlug(key)
      window.setTimeout(() => setCopiedSlug(prev => (prev === key ? null : prev)), 1800)
    } catch {
      const msg = 'Could not copy automatically — select the URL directly.'
      if (tab === 'published') setListError(msg)
      else setError(msg)
    }
  }

  return (
    <dialog ref={dlg} aria-label="Publish site" onCancel={event=>{event.preventDefault();close()}} onClick={event=>{if(event.target===event.currentTarget)close()}} className={workflow?'os-release-slide fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-full max-w-sm rounded-none border-l border-white/10 bg-[#191919] text-white backdrop:bg-black/65 open:flex open:flex-col':'fixed m-auto max-w-[calc(100%-24px)] w-full max-h-[calc(100dvh-24px)] overflow-y-auto rounded-2xl bg-[#1a1a1c] text-white shadow-2xl backdrop:bg-black/65 sm:max-w-md'}>
      <div className="flex min-h-0 w-full flex-1 flex-col">
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <div className="flex items-center gap-2">
            <Globe className="size-4 text-white" />
            <h2 className="text-sm font-semibold text-white">Publish {versionLabel}</h2>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={working.current}
            aria-label="Close publish dialog"
            className="inline-flex size-7 items-center justify-center rounded-lg text-white/55 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>

        {workflow?<ReleaseProgressPanel state={workflow} onBack={()=>setWorkflow(null)} onPublish={()=>void publishExact(workflow,attempt.current)} onRetry={()=>void review(chosen.current)}/>:<>
        <div className="px-5 pb-3">
          <div role="tablist" aria-label="Publish options" className="flex rounded-lg bg-white/[0.05] p-0.5 text-[11px]">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'publish'}
              onClick={() => {
                setTab('publish')
                setError('')
                setListError('')
              }}
              className={`flex-1 rounded-md px-3 py-1.5 font-medium transition-colors ${
                tab === 'publish' ? 'bg-white text-black' : 'text-white/65 hover:text-white'
              }`}
            >
              Publish
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'published'}
              onClick={() => {
                setTab('published')
                setError('')
                setListError('')
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
                tab === 'published' ? 'bg-white text-black' : 'text-white/65 hover:text-white'
              }`}
            >
              <span>Published</span>
              {publishedList.length > 0 && (
                <span className={`tabular-nums text-[10px] ${tab === 'published' ? 'text-black/70' : 'text-white/45'}`}>
                  {publishedList.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {tab === 'publish' ? (
          <div className="space-y-3 px-5 pb-5 text-xs">
            <div className="rounded-xl bg-white/[0.045] p-3.5">
              <div className="font-semibold text-white">Live shareable link</div>
              <p className="mt-1 text-[11px] leading-relaxed text-white/55">
                Publish only the exact saved revision after server qualification. HTML download is available separately.
              </p>

              <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
                <p className="text-[11px] text-white/65">Hosting, database, repository and domain must be verified by the owner’s release authority. No provider connection is inferred from sign-in.</p>
                <button onClick={()=>void review()} className="min-h-9 rounded-md border border-white/15 px-2.5 text-xs">Review release readiness</button>
              </div>
              {releaseBlock && <p role="status" className="mt-2 rounded-lg border border-amber-300/20 bg-amber-300/5 p-2 text-[11px] text-amber-200">{releaseBlock}</p>}
              {authUser ? (
                <div className="mt-3 space-y-2.5">
                  <div>
                    <label htmlFor="publish-slug" className="mb-1 block text-[10px] font-semibold tracking-wider text-white/45 uppercase">
                      Preview slug
                    </label>
                    <div className="flex items-center rounded-lg bg-black/30 px-2.5 ring-1 ring-white/[0.06] focus-within:ring-white/25">
                      <span className="shrink-0 text-[11px] text-white/40">/?preview=</span>
                      <input
                        id="publish-slug"
                        type="text"
                        value={slug}
                        onChange={e => setSlug(e.target.value)}
                        placeholder="my-site-v1"
                        className="h-8 min-w-0 flex-1 bg-transparent text-[11px] text-white outline-none placeholder:text-white/30"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={publishing || !slug.trim() || !releaseCompiled}
                    onClick={() => void handlePublish()}
                    aria-busy={publishing}
                    className="relative isolate flex h-9 w-full items-center justify-center gap-2 overflow-hidden rounded-lg bg-white text-xs font-semibold text-black transition-colors hover:bg-white/90 disabled:opacity-70"
                  >
                    {publishing && <span aria-hidden="true" className="pointer-events-none absolute inset-0 animate-pulse bg-black/[0.05]" />}
                    {publishing ? <Loader2 className="size-3.5 animate-spin" /> : publishedUrl ? <Check className="size-3.5" /> : <Globe className="size-3.5" />}
                    <span>{publishing ? 'Publishing…' : !releaseCompiled ? 'Compile required' : publishedUrl ? 'Update live link' : 'Publish live link'}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {onClose();void onSignIn()}}
                  className="mt-3 flex h-8 w-full items-center justify-center rounded-lg bg-white text-[11px] font-semibold text-black transition-colors hover:bg-white/90"
                >
                  Sign in to publish link
                </button>
              )}

              {publishedUrl && (
                <div className="mt-3 space-y-2 rounded-lg bg-white/[0.07] p-2.5 ring-1 ring-white/[0.1]">
                  <div className="text-[10px] font-semibold tracking-wide text-white/85 uppercase">
                    Live link ready
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value={publishedUrl}
                      aria-label="Published preview URL"
                      className="h-7 min-w-0 flex-1 rounded-md bg-black/35 px-2 font-mono text-[10px] text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCopy(publishedUrl, 'active')}
                      aria-label="Copy link"
                      className="inline-flex h-7 items-center gap-1 rounded-md bg-white/[0.12] px-2 text-[10px] font-semibold text-white transition-colors hover:bg-white/[0.2]"
                    >
                      {copiedSlug === 'active' ? <Check className="size-3" /> : <Copy className="size-3" />}
                      <span>{copiedSlug === 'active' ? 'Copied' : 'Copy'}</span>
                    </button>
                    <a
                      href={publishedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-7 items-center justify-center rounded-md bg-white/[0.12] px-2 text-white transition-colors hover:bg-white/[0.2]"
                      title="Open published preview"
                      aria-label="Open published preview"
                    >
                      <ExternalLink className="size-3" />
                    </a>
                  </div>
                </div>
              )}

              {notice && !error && (
                <p className="mt-2 rounded-lg bg-white/[0.06] px-2.5 py-1.5 text-[11px] text-white/75">
                  {notice}
                </p>
              )}

              {error && (
                <div role="alert" className="mt-2 flex items-start justify-between gap-2 rounded-lg bg-red-500/10 px-2.5 py-2 text-[11px] text-red-200 ring-1 ring-red-400/25">
                  <span className="min-w-0 leading-relaxed">{error}</span>
                  {authUser && (
                    <button
                      type="button"
                      disabled={publishing || !releaseCompiled}
                      onClick={() => void handlePublish()}
                      className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md bg-white px-2 text-[10px] font-semibold text-black hover:bg-white/90 disabled:opacity-50"
                    >
                      <RefreshCw className="size-2.5" />
                      <span>Retry</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.045] px-3.5 py-3">
              <div className="min-w-0">
                <div className="font-semibold text-white">Download HTML</div>
                <div className="truncate text-[11px] text-white/50">Single multi-page file with assets</div>
              </div>
              <button
                type="button"
                disabled={exporting}
                onClick={() => void onDownloadHtml()}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-white/[0.09] px-3 text-[11px] font-semibold text-white transition-colors hover:bg-white/[0.16] disabled:opacity-50"
              >
                <Download className="size-3.5" />
                <span>{exporting ? 'Preparing…' : 'Download'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3 px-5 pb-5 text-xs">
            {!authUser ? (
              <div className="rounded-xl bg-white/[0.045] p-4 text-center">
                <p className="text-[11px] leading-relaxed text-white/60">
                  Sign in to view, update, or unpublish your live links.
                </p>
                <button
                  type="button"
                  onClick={() => {onClose();void onSignIn()}}
                  className="mt-3 inline-flex h-8 items-center justify-center rounded-lg bg-white px-3.5 text-[11px] font-semibold text-black transition-colors hover:bg-white/90"
                >
                  Sign in
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-white/55">
                    Update replaces a live link with {versionLabel}.
                  </span>
                  <button
                    type="button"
                    disabled={listLoading}
                    onClick={() => void loadList()}
                    className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-[10px] font-medium text-white/65 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-45"
                  >
                    <RefreshCw className={`size-3 ${listLoading ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>

                {notice && !listError && (
                  <p className="rounded-lg bg-white/[0.06] px-2.5 py-1.5 text-[11px] text-white/75">
                    {notice}
                  </p>
                )}

                {listError && (
                  <div role="alert" className="flex items-start justify-between gap-2 rounded-lg bg-red-500/10 px-2.5 py-2 text-[11px] text-red-200 ring-1 ring-red-400/25">
                    <span className="min-w-0 leading-relaxed">{listError}</span>
                    <button
                      type="button"
                      disabled={listLoading}
                      onClick={() => void loadList()}
                      className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md bg-white px-2 text-[10px] font-semibold text-black hover:bg-white/90 disabled:opacity-50"
                    >
                      <RefreshCw className="size-2.5" />
                      <span>Retry</span>
                    </button>
                  </div>
                )}

                {listLoading && publishedList.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 rounded-xl bg-white/[0.04] py-8 text-[11px] text-white/55">
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Loading published sites…</span>
                  </div>
                ) : publishedList.length === 0 ? (
                  <div className="rounded-xl bg-white/[0.04] px-4 py-8 text-center text-[11px] text-white/55">
                    No published sites yet. Publish a live link from the Publish tab.
                  </div>
                ) : (
                  <div className="max-h-72 space-y-2 overflow-y-auto pr-0.5">
                    {publishedList.map(item => {
                      const isBusy = busySlug === item.slug
                      return (
                        <div
                          key={item.slug}
                          className="rounded-xl bg-white/[0.045] p-3 ring-1 ring-white/[0.06]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="truncate text-[12px] font-semibold text-white">{item.title}</div>
                              <div className="mt-0.5 truncate font-mono text-[10px] text-white/50">
                                /?preview={item.slug}
                              </div>
                            </div>
                            <span className="shrink-0 text-[10px] text-white/45 tabular-nums">
                              {item.versionLabel} · {item.updatedAtLabel}
                            </span>
                          </div>
                          <div className="mt-2.5 flex items-center gap-1.5">
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-7 items-center gap-1 rounded-md bg-white/[0.09] px-2 text-[10px] font-medium text-white transition-colors hover:bg-white/[0.16]"
                            >
                              <ExternalLink className="size-3" />
                              <span>Open</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => void handleCopy(item.url, item.slug)}
                              className="inline-flex h-7 items-center gap-1 rounded-md bg-white/[0.09] px-2 text-[10px] font-medium text-white transition-colors hover:bg-white/[0.16]"
                            >
                              {copiedSlug === item.slug ? <Check className="size-3" /> : <Copy className="size-3" />}
                              <span>{copiedSlug === item.slug ? 'Copied' : 'Copy'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || publishing || !releaseCompiled}
                              onClick={() => void handlePublish(item.slug)}
                              className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2.5 text-[10px] font-semibold text-black transition-colors hover:bg-white/90 disabled:opacity-50"
                            >
                              {isBusy && publishing ? <Loader2 className="size-3 animate-spin" /> : <RefreshCw className="size-3" />}
                              <span>Update</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleUnpublish(item.slug)}
                              aria-label={`Unpublish ${item.slug}`}
                              title="Unpublish live link"
                              className="ml-auto inline-flex h-7 items-center gap-1 rounded-md px-2 text-[10px] font-medium text-white/55 transition-colors hover:bg-red-500/15 hover:text-red-300 disabled:opacity-45"
                            >
                              <Trash2 className="size-3" />
                              <span>Unpublish</span>
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}
        </>}
      </div>
    </dialog>
  )
}
