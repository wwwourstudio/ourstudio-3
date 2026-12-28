import { buildDependencyMap } from './dependencyMap'
import { validResponsiveEvidence, type ResponsiveEvidence } from './responsiveVerification'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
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

import {DomainChoicePanel,type DomainFormDraft,type DomainConnectionUI} from './components/DomainChoicePanel'
import {ReleaseProgressPanel} from './components/ReleaseProgressPanel'
import {checkReleaseAuthority} from './releaseClient'
import {canonicalJson} from './releaseProtocol'
import {startReview, reviewed, requested, received, readback, blocked, fraction, type ReleaseProgress} from './releaseProgress'

export function PublishModal({
  open,
  startInConnections=false,
  returnFocus,
  projectName,
  projectId,
  versionIndex,
  versionLabel,
  versionSnapshot,
  site,
  responsiveEvidence,
  capabilityBlockedReason,
  domainDraft,
  onDomainDraftChange,
  domainIntegration,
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
  startInConnections?:boolean
  returnFocus?:()=>HTMLElement|null
  projectName: string
  projectId: string
  versionIndex: number
  versionLabel: string
  versionSnapshot?:Version
  site: Site
  responsiveEvidence?: ResponsiveEvidence | null
  capabilityBlockedReason?: string
  domainDraft?:DomainFormDraft
  onDomainDraftChange?:(draft:DomainFormDraft)=>void
  domainIntegration?:DomainConnectionUI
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
  const [slug, setSlug] = useState(defaultSlug)
  const [publishing, setPublishing] = useState(false)
  const [authorityStatus,setAuthorityStatus]=useState<'checking'|'available'|'unavailable'>('checking')
  const [workflow,setWorkflow]=useState<ReleaseProgress|null>(null)
  const dlg=useRef<HTMLDialogElement>(null)
  const connectionsDetails=useRef<HTMLDetailsElement>(null)
  const attempt=useRef(0),working=useRef(false),chosen=useRef('')
  useEffect(()=>{
    if(!open)return
    const el=dlg.current,previous=document.activeElement as HTMLElement|null
    if(el&&!el.open)el.showModal()
    return ()=>{
      if(el?.open)el.close()
      // Site connections opens from a menu that closes/inerts its original gear.
      // Restoring that hidden node silently leaves focus on body. Prefer a
      // connected visible opener, otherwise restore the project switcher.
      if(previous?.isConnected&&previous!==document.body&&!previous.closest('[inert],[aria-hidden="true"]')&&previous.getClientRects().length){
        previous.focus({preventScroll:true})
        if(document.activeElement===previous)return
      }
      returnFocus?.()?.focus({preventScroll:true})
    }
  },[open])
  useEffect(()=>{
    attempt.current++;working.current=false;setWorkflow(null);setPublishing(false)
    return ()=>{attempt.current++;working.current=false}
  },[open,projectId,versionIndex,authUser?.uid])
  useEffect(()=>{
    if(!open)return
    let active=true;setAuthorityStatus('checking')
    void checkReleaseAuthority().then(result=>{if(active)setAuthorityStatus(result.configured?'available':'unavailable')}).catch(()=>{if(active)setAuthorityStatus('unavailable')})
    return ()=>{active=false}
  },[open,projectId,versionIndex,authUser?.uid])
  function keepFocus(event:KeyboardEvent<HTMLDialogElement>){
    if(event.key!=='Tab')return
    const controls=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),summary,[tabindex="0"]')).filter(el=>el.getClientRects().length>0&&el.getAttribute('aria-hidden')!=='true')
    const first=controls[0],last=controls.at(-1),active=document.activeElement
    if(!first||!last)return
    if(!event.currentTarget.contains(active)||(event.shiftKey&&active===first)||(!event.shiftKey&&active===last)){
      event.preventDefault();(event.shiftKey?last:first).focus()
    }
  }
  useEffect(()=>{if(open&&!exporting&&dlg.current?.open&&!dlg.current.contains(document.activeElement))dlg.current.querySelector<HTMLElement>('button:not(:disabled)')?.focus()},[open,exporting])
  useEffect(()=>{if(open&&connectionsDetails.current)connectionsDetails.current.open=startInConnections},[open,startInConnections])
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
    }
  }, [open, defaultSlug, authUser?.uid])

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
    stage=reviewed(stage,checks,result.configured,result.reason);setAuthorityStatus(result.configured?'available':'unavailable')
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
      setError(msg)
    }
  }

  return (
    <dialog ref={dlg} aria-label={startInConnections?'Site connections':'Publish site'} onKeyDown={keepFocus} onCancel={event=>{event.preventDefault();close()}} onClick={event=>{if(event.target===event.currentTarget)close()}} className="os-release-slide fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-full max-w-sm rounded-none border-l border-white/10 bg-[#191919] text-white backdrop:bg-black/65 open:flex open:flex-col">
      <div className="flex min-h-0 w-full flex-1 flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2"><Globe className="size-4 text-white"/><h2 className="text-sm font-semibold">{startInConnections?'Site connections':'Publish '+versionLabel}</h2></div>
          <button type="button" onClick={close} disabled={working.current} aria-label="Close publish dialog" className="inline-flex size-8 items-center justify-center rounded-lg text-white/55 hover:bg-white/[.08] hover:text-white"><X className="size-4"/></button>
        </header>
        {workflow?<ReleaseProgressPanel state={workflow} onBack={()=>setWorkflow(null)} onPublish={()=>void publishExact(workflow,attempt.current)} onRetry={()=>void review(chosen.current,true)}/>:<>
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-x-hidden overflow-y-auto p-5">
            <section aria-label="Publish setup" className="space-y-4">
              <div><h3 className="text-sm font-semibold">Your site, live.</h3><p className="mt-1 text-xs text-white/55">Publish the verified version of {projectName}.</p></div>
              <DomainChoicePanel key={projectId+':'+versionIndex+':'+(authUser?.uid??'guest')} draft={domainDraft} onDraftChange={onDomainDraftChange} integration={domainIntegration}/>
              <p role="status" className="flex items-center gap-2 text-xs text-white/65">
                {authorityStatus==='checking'?<Loader2 className="size-3.5 animate-spin"/>:authorityStatus==='available'?<Check className="size-3.5"/>:<span aria-hidden="true" className="size-2 rounded-full bg-amber-300"/>}
                {authorityStatus==='checking'?'Checking release connection…':authorityStatus==='available'?'Release authority available':'Release connection unavailable'}
              </p>
              {releaseBlock&&<p className="text-xs leading-relaxed text-amber-200">{releaseBlock}</p>}
            </section>
            <details ref={connectionsDetails} className="border-y border-white/10 py-2">
              <summary className="cursor-pointer py-2 text-xs text-white/75">Connections & checks</summary>
              <div className="space-y-3 pb-2 text-[11px] text-white/60">
                <p>Connections apply only to {projectName}. Sign-in alone does not verify a provider.</p>
                <dl className="grid grid-cols-[1fr_auto] gap-y-2 border-b border-white/10 pb-3"><dt>Hosting</dt><dd>Unverified</dd><dt>Domain</dt><dd>Optional · unverified</dd><dt>GitHub</dt><dd>Unverified</dd><dt>Database</dt><dd>Unverified</dd><dt>Other connections</dt><dd>Unverified</dd></dl>
                <dl className="grid grid-cols-[1fr_auto] gap-y-2"><dt>Dependencies</dt><dd>{releaseCompiled?'Checked':'Pending'}</dd><dt>Responsive evidence</dt><dd>{responsiveVerified?'Checked':'Pending'}</dd><dt>Owner</dt><dd>{authUser?'Signed in':'Sign in required'}</dd><dt>Release authority</dt><dd>{authorityStatus==='available'?'Available':authorityStatus==='checking'?'Checking':'Unavailable'}</dd></dl>
                {authUser&&<label className="block">Preview slug<input id="publish-slug" type="text" value={slug} onChange={e=>setSlug(e.target.value)} className="mt-1 min-h-9 w-full rounded-md bg-black/25 px-2 text-xs text-white ring-1 ring-white/10"/></label>}
                <button type="button" disabled={exporting} onClick={()=>void onDownloadHtml()} className="flex min-h-9 items-center gap-2 rounded-lg px-2 text-xs text-white/70 hover:bg-white/[.08]"><Download className="size-3.5"/>{exporting?'Preparing…':'Download'}</button>
                <p className="text-[10px] text-white/50">Download HTML locally, without publishing.</p>
              </div>
            </details>
            {authUser&&<details className="border-b border-white/10 pb-2" onToggle={e=>{if(e.currentTarget.open)void loadList()}}>
              <summary className="cursor-pointer py-2 text-xs text-white/75">Published links</summary>
              {listLoading&&<p className="py-2 text-xs text-white/55">Loading…</p>}
              {listError&&<p role="alert" className="break-words py-2 text-xs text-amber-200">{listError}</p>}
              {!listLoading&&!listError&&!publishedList.length&&<p className="py-2 text-xs text-white/55">No confirmed published links.</p>}
              {publishedList.map(item=><div key={item.slug} className="space-y-2 border-t border-white/10 py-3"><p className="truncate text-xs text-white">{item.title}</p><p className="truncate text-[10px] text-white/55">/?preview={item.slug}</p><div className="flex flex-wrap gap-1.5">
                <a href={item.url} target="_blank" rel="noreferrer" className="rounded-md bg-white/[.08] px-2.5 py-2 text-[11px]"><ExternalLink className="mr-1 inline size-3"/>Open</a>
                <button type="button" onClick={()=>void handleCopy(item.url,item.slug)} className="rounded-md bg-white/[.08] px-2.5 py-2 text-[11px]"><Copy className="mr-1 inline size-3"/>{copiedSlug===item.slug?'Copied':'Copy'}</button>
                <button type="button" disabled={publishing||busySlug===item.slug||!releaseCompiled} onClick={()=>void handlePublish(item.slug)} className="rounded-md bg-white/[.08] px-2.5 py-2 text-[11px] disabled:opacity-40">Update</button>
                <button type="button" disabled={busySlug===item.slug} onClick={()=>void handleUnpublish(item.slug)} aria-label={'Unpublish '+item.slug} className="rounded-md px-2.5 py-2 text-[11px] text-white/60"><Trash2 className="mr-1 inline size-3"/>Unpublish</button>
              </div></div>)}
            </details>}
            {notice&&!error&&<p className="text-xs text-white/65">{notice}</p>}
            {error&&<p role="alert" className="text-xs text-amber-200">{error}</p>}
          </div>
          <footer className="shrink-0 border-t border-white/10 p-5">
            {authUser?<button type="button" onClick={()=>void handlePublish()} disabled={publishing||!slug.trim()} aria-busy={publishing} className="flex min-h-11 w-full items-center justify-center rounded-lg bg-white text-sm font-semibold text-black disabled:opacity-40">{publishedUrl?'Update live link':'Publish'}</button>:<button type="button" onClick={()=>{onClose();void onSignIn()}} className="flex min-h-11 w-full items-center justify-center rounded-lg bg-white text-sm font-semibold text-black">Sign in to publish link</button>}
          </footer>
        </>}
      </div>
    </dialog>
  )
}
