import './components/PublishPresentation.css'
import { buildDependencyMap } from './dependencyMap'
import { validResponsiveEvidence, type ResponsiveEvidence } from './responsiveVerification'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { User } from 'firebase/auth'
import { Check, Copy, Download, ExternalLink, Globe, Loader2, Trash2, X, Wrench } from 'lucide-react'
import {
  listPublishedSites,
  publishSiteToCloud,
  unpublishSiteFromCloud,
  type PublishedSiteSummary,
} from './cloudProjects'
import type { Site, Version } from './builderData'

import {DomainChoicePanel,type DomainFormDraft,type DomainConnectionUI} from './components/DomainChoicePanel'
import {ReleaseProgressPanel} from './components/ReleaseProgressPanel'
import {checkReleaseAuthority} from './releaseClient'
import {canonicalJson,releaseVersionSnapshot} from './releaseProtocol'
import {BrandLogo} from './components/BrandLogo'
export function proposedPlatformLink(name:string):string {
  return name.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64).replace(/-+$/g,'')
}
export type PublishLocalFix='plan'|'responsive'|'dependencies'|'revision'
import {startReview, reviewed, requested, received, readback, blocked, fraction, type ReleaseProgress} from './releaseProgress'

export function PublishModal({
  open,
  startInConnections=false,
  returnFocus,
  projectName,
  projectId,
  hasPublishedRevision=false,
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
  onFixLocal,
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
  hasPublishedRevision?:boolean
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
  onFixLocal?: (kind:PublishLocalFix)=>void
  onDownloadHtml: () => Promise<void>
  onPublished: (slug: string, url: string) => void
  onProgress?: (phase: 'idle' | 'publishing' | 'confirmed', completion?:number) => void
  onUnpublished?: (slug: string) => void
}) {
  // This is a proposal, not an available/reserved URL. A project category or
  // version label is never public identity. Unknown names remain editable blanks.
  const actualName=(value:string|undefined)=>{const name=value?.trim().replace(/\s+/g,' ')??'';return name&&!/^untitled project$/i.test(name)&&!/\(suggested\)$/i.test(name)?name:''}
  const releaseName=actualName(site.textOverrides.brand)||actualName(site.logo?.kind==='custom'?site.logo.text:undefined)||actualName(projectName)||actualName(site.title)
  const displayName=releaseName||'Site name needed'
  const defaultSlug=proposedPlatformLink(releaseName)
  const scope=JSON.stringify([authUser?.uid??null,projectId])
  const [linkDrafts,setLinkDrafts]=useState<Record<string,string>>({})
  const confirmedLinks=useRef(new Map<string,{project:string;owner:string;index:number;identity:string;url:string;slug:string}>())
  const prior=confirmedLinks.current.get(scope)
  const needsExistingLink=hasPublishedRevision&&!prior&&linkDrafts[scope]===undefined
  const slug=linkDrafts[scope]??prior?.slug??(hasPublishedRevision?'':defaultSlug)
  const setSlug=(next:string)=>setLinkDrafts(prev=>({...prev,[scope]:next}))
  const [publishing, setPublishing] = useState(false)
  const [authorityStatus,setAuthorityStatus]=useState<'checking'|'available'|'unavailable'>('checking')
  const [workflow,setWorkflow]=useState<ReleaseProgress|null>(null)
  const dlg=useRef<HTMLDialogElement>(null)
  const connectionsDetails=useRef<HTMLDetailsElement>(null),publishedDetails=useRef<HTMLDetailsElement>(null)
  const currentGate=useRef(''),reviewGate=useRef('');
  const attempt=useRef(0),working=useRef(false),chosen=useRef(''),operation=useRef<AbortController|null>(null)
  const [failedAttempt,setFailedAttempt]=useState(false),[reviewOnly,setReviewOnly]=useState(false)
  const snapshotIdentity=canonicalJson([site,versionSnapshot?releaseVersionSnapshot(versionSnapshot):null])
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
    attempt.current++;operation.current?.abort();working.current=false;setWorkflow(null);setPublishing(false);setFailedAttempt(false);setReviewOnly(false)
    return ()=>{attempt.current++;operation.current?.abort();working.current=false}
  },[open,projectId,versionIndex,authUser?.uid,snapshotIdentity])
  useEffect(()=>{
    if(!open)return
    let active=true;const controller=new AbortController();setAuthorityStatus('checking')
    void checkReleaseAuthority(controller.signal).then(result=>{if(active)setAuthorityStatus(result.configured?'available':'unavailable')}).catch(()=>{if(active)setAuthorityStatus('unavailable')})
    return ()=>{active=false;controller.abort()}
  },[open,projectId,versionIndex,authUser?.uid])
  function focusableControls(root:HTMLDialogElement){
    return Array.from(root.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]')).filter(el=>{
      if(el.tabIndex<0||!el.getClientRects().length||el.closest('[inert],[aria-hidden="true"]'))return false
      const closed=el.closest('details:not([open])')
      if(closed&&!closed.querySelector(':scope > summary')?.contains(el))return false
      const css=getComputedStyle(el)
      return css.visibility!=='hidden'&&css.display!=='none'
    })
  }
  function keepFocus(event:KeyboardEvent<HTMLDialogElement>){
    if(event.key!=='Tab')return
    const controls=focusableControls(event.currentTarget)
    const first=controls[0],last=controls.at(-1),active=document.activeElement
    if(!first||!last){event.preventDefault();return}
    if(!controls.includes(active as HTMLElement)||(event.shiftKey&&active===first)||(!event.shiftKey&&active===last)){
      event.preventDefault();(event.shiftKey?last:first).focus()
    }
  }
  useEffect(()=>{
    const element=dlg.current
    if(open&&!exporting&&element?.open&&!element.contains(document.activeElement))focusableControls(element)[0]?.focus()
  },[open,exporting,workflow?.phase])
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
      setError('')
      setNotice('')
      setCopiedSlug(null)
      setPublishedUrl('')
    }
  }, [open, defaultSlug, projectId, versionIndex, authUser?.uid])

  useEffect(()=>{if(open&&reviewOnly&&!workflow&&publishedDetails.current)publishedDetails.current.open=true},[open,reviewOnly,workflow])
  if (!open) return null
  // Local snapshot release gate: no static or responsive success is inferred from UI state.
  const responsiveVerified = validResponsiveEvidence(site, responsiveEvidence)
  const releaseCompiled = !capabilityBlockedReason && responsiveVerified && site.buildPhase==='compiled' && !!versionSnapshot && canonicalJson(versionSnapshot.site)===canonicalJson(site) && buildDependencyMap(site, undefined, responsiveEvidence).compiled
  const releaseBlock = site.buildPhase!=='compiled' ? 'The website plan must be completed before release.' : capabilityBlockedReason || (!responsiveVerified ? 'Responsive layout must pass the rendered browser check for this exact version.' : !versionSnapshot||canonicalJson(versionSnapshot.site)!==canonicalJson(site) ? 'The exact saved revision is unavailable.' : !releaseCompiled ? 'This version has unresolved dependency errors. Fix them before publishing.' : '')

  const localLogo=site.logo?.kind==='upload'&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(site.logo.src)?site.logo.src:null
  const siteWordmark=site.logo?.kind==='custom'?site.logo.text:site.textOverrides.brand
  const slugValid=/^[a-z0-9][a-z0-9_-]{0,63}$/.test(slug)
  const checks={compiled:releaseCompiled,responsive:responsiveVerified,signedIn:Boolean(authUser),reason:releaseBlock}
  const gateKey=canonicalJson([checks,snapshotIdentity,authUser?.uid??'guest']);currentGate.current=gateKey
  const newerDraft=Boolean(prior&&prior.project===projectId&&prior.owner===authUser?.uid&&versionIndex>prior.index&&snapshotIdentity!==prior.identity)
  const localFix:PublishLocalFix|undefined=site.buildPhase!=='compiled'?'plan':capabilityBlockedReason?'dependencies':!responsiveVerified?'responsive':!versionSnapshot||canonicalJson(versionSnapshot.site)!==canonicalJson(site)?'revision':!releaseCompiled?'dependencies':undefined
  const fixDescription=failedAttempt?'Review existing links before making another release request. No retry is automatic.':localFix?'Resolve the exact blocked dependency or owner question before publishing.':!authUser?'Sign in to verify ownership.':'Recheck the release connection only. A new publish requires your approval.'
  function fix(){
    if(working.current)return
    if(failedAttempt){setWorkflow(null);setReviewOnly(true);return}
    if(localFix&&onFixLocal){onClose();onFixLocal(localFix);return}
    if(!authUser){onClose();void onSignIn();return}
    void review(chosen.current,false)
  }
  const close=()=>{if(!working.current)onClose()}
  function show(state:ReleaseProgress,phase?:'idle'|'publishing'|'confirmed'){setWorkflow(state);if(phase)onProgress?.(phase,fraction(state))}
  async function publishExact(review:ReleaseProgress,token:number) {
    if(review.phase!=='ready'||token!==attempt.current)return
    if(!authUser||!releaseCompiled){show(blocked(review,'Release inputs changed. Review the current revision again.'),'idle');return}
    if(reviewGate.current!==currentGate.current){show(blocked(review,'Release inputs changed. Review the current revision again.'),'idle');return}
    working.current=true;setPublishing(true);setBusySlug(chosen.current);setFailedAttempt(false)
    operation.current?.abort();const controller=new AbortController();operation.current=controller
    let stage=requested(review);show(stage,'publishing')
    try{
      const result=await publishSiteToCloud(authUser,chosen.current,projectId,versionIndex,site,versionSnapshot,()=>{
        if(token!==attempt.current)return
        stage=received(stage);show(stage,'publishing')
      },controller.signal)
      if(token!==attempt.current)return
      if(reviewGate.current!==currentGate.current){setFailedAttempt(true);setReviewOnly(true);show(blocked(stage,'Release inputs changed before confirmation. Review existing links.'),'idle');return}
      stage=readback(stage,result.url,window.location.origin)
      if(stage.phase!=='confirmed')throw new Error('Exact public artifact not confirmed.')
      setSlug(result.slug);setPublishedUrl(result.url);confirmedLinks.current.set(scope,{project:projectId,owner:authUser.uid,index:versionIndex,identity:snapshotIdentity,url:result.url,slug:result.slug})
      onPublished(result.slug,result.url);show(stage,'confirmed');void loadList()
    }catch(err){if(token===attempt.current){setFailedAttempt(true);setReviewOnly(true);show(blocked(stage,err instanceof Error&&['TimeoutError','AbortError'].includes(err.name)?'Release confirmation timed out. The outcome is not verified.':'The exact release or public artifact could not be confirmed.'),'idle')}}
    finally{if(token===attempt.current){working.current=false;setPublishing(false);setBusySlug(null)}}
  }
  async function review(targetSlug?:string,publishAfter=false){
    if(working.current)return
    const selected=targetSlug??slug
    if(!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(selected)){setError('Choose a valid platform link name first.');setWorkflow(null);return}
    const token=++attempt.current;working.current=true;reviewGate.current=gateKey;setFailedAttempt(false)
    chosen.current=selected
    let stage=startReview(checks);show(stage)
    operation.current?.abort();const controller=new AbortController();operation.current=controller
    const result=await checkReleaseAuthority(controller.signal)
    if(token!==attempt.current)return
    if(reviewGate.current!==currentGate.current){working.current=false;show(blocked(stage,'Release inputs changed. Review the current revision again.'),'idle');return}
    stage=reviewed(stage,checks,result.configured,result.reason);setAuthorityStatus(result.configured?'available':'unavailable')
    working.current=false;show(stage)
    if(publishAfter&&stage.phase==='ready')await publishExact(stage,token)
  }
  const handlePublish=(targetSlug?:string)=>review(targetSlug,!reviewOnly&&!newerDraft)

  const handleUnpublish = async (targetSlug: string) => {
    if (!authUser) return
    setBusySlug(targetSlug)
    setListError('')
    setNotice('')
    try {
      await unpublishSiteFromCloud(authUser, targetSlug)
      setPublishedList(prev => prev.filter(item => item.slug !== targetSlug))
      if(confirmedLinks.current.get(scope)?.slug===targetSlug)confirmedLinks.current.delete(scope)
      if (publishedUrl===publishedList.find(item=>item.slug===targetSlug)?.url) {
        setPublishedUrl('')
      }
      setNotice(`Unpublished verified release ${targetSlug}.`)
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
    <dialog ref={dlg} aria-label={startInConnections?'Site connections':'Publish site'} onKeyDown={keepFocus} onCancel={event=>{event.preventDefault();close()}} onClick={event=>{if(event.target===event.currentTarget)close()}} className="os-publish-drawer os-release-slide fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-full max-w-sm rounded-none border-l border-white/10 bg-[#111111] text-white backdrop:bg-black/65 open:flex open:flex-col">
      <div className="flex min-h-0 w-full flex-1 flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2"><BrandLogo size="sm" showWordmark={false}/><h2 className="text-sm font-semibold">{startInConnections?'Site connections':'Publish '+versionLabel}</h2></div>
          <button type="button" onClick={close} disabled={working.current} aria-label="Close publish dialog" className="inline-flex size-8 items-center justify-center rounded-lg text-white/55 hover:bg-white/[.08] hover:text-white"><X className="size-4"/></button>
        </header>
        {workflow?<ReleaseProgressPanel state={workflow} onBack={()=>setWorkflow(null)} onPublish={()=>void publishExact(workflow,attempt.current)} onRetry={fix} failed={failedAttempt} fixDescription={fixDescription} projectName={displayName} versionLabel={versionLabel} publishedAt={publishedList.find(item=>item.slug===slug&&item.versionLabel===versionSnapshot?.label)?.updatedAtLabel} onRepublish={()=>void review(chosen.current,false)}/>:<>
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto px-4 py-3">
            <section aria-label="Publish setup" className="space-y-3">
              <div><h3 className="break-words text-base font-semibold">{displayName}</h3><p className="mt-1 text-xs text-white/55">Release {versionLabel} to the web.</p></div>
              {newerDraft&&prior&&<div className="space-y-1 rounded-lg bg-white/[.055] p-3 text-xs"><p className="font-semibold">Unpublished changes</p><p className="text-white/65">This newer revision has not been published. Review it before updating the previous release.</p><a href={prior.url} target="_blank" rel="noopener noreferrer" className="underline text-white/80">Visit previous release</a></div>}
              <div className="space-y-2"><p className="flex items-center gap-2 text-xs font-semibold"><span className="grid size-5 place-items-center rounded-full bg-white/10 text-[10px]">1</span>Domain and URL</p><DomainChoicePanel key={projectId+':'+versionIndex+':'+(authUser?.uid??'guest')} draft={domainDraft} onDraftChange={onDomainDraftChange} integration={domainIntegration}/>
              {(domainDraft?.mode??'platform')==='platform'&&<div className="space-y-1.5"><label htmlFor="publish-slug" className="text-xs text-white/65">Platform link name</label><input id="publish-slug" type="text" value={slug} aria-invalid={!slugValid} onChange={e=>{setSlug(e.target.value);setError('')}} className="min-h-9 w-full min-w-0 rounded-md bg-white/[.07] px-2 text-xs text-white outline-none"/><p className="break-all text-[10px] leading-relaxed text-white/50">{slugValid?'Proposed link name · '+slug+' · verified HTTPS address after release.':needsExistingLink?'Choose an existing published link below, or explicitly enter a new link name.':'Enter 1–64 lowercase letters, numbers, hyphens or underscores.'}</p></div>}</div>
              <div className="space-y-2 border-t border-white/10 pt-3"><p className="flex items-center gap-2 text-xs font-semibold"><span className="grid size-5 place-items-center rounded-full bg-white/10 text-[10px]">2</span>Final touches</p><div className="flex min-w-0 items-start gap-3 rounded-lg bg-white/[.045] p-3">{localLogo?<img src={localLogo} alt="Saved site logo" className="size-10 shrink-0 rounded-md object-contain grayscale"/>:<span className="grid size-10 shrink-0 place-items-center rounded-md bg-white/10 text-white/65" aria-label="Site icon preview unavailable"><Globe size={18}/></span>}<div className="min-w-0"><p className="break-words text-xs font-semibold">{site.title||siteWordmark||displayName}</p>{site.subtitle&&<p className="mt-1 line-clamp-2 break-words text-[11px] text-white/60">{site.subtitle}</p>}<p className="mt-1 text-[10px] text-white/45">Saved site summary · {versionLabel}</p></div></div></div>
              <p role="status" className="flex items-center gap-2 text-xs text-white/65">
                {authorityStatus==='checking'?<Loader2 className="size-3.5 animate-spin"/>:authorityStatus==='available'?<Check className="size-3.5"/>:<span aria-hidden="true" className="size-2 rounded-full bg-white/50"/>}
                {authorityStatus==='checking'?'Checking release connection…':authorityStatus==='available'?'Release authority available':'Release connection unavailable'}
              </p>
              {releaseBlock&&<div className="space-y-2 rounded-lg bg-white/[.055] p-3"><p className="text-xs font-semibold">Blocked</p><p className="text-xs leading-relaxed text-white/75">{releaseBlock}</p>{onFixLocal&&<button type="button" onClick={fix} className="flex min-h-9 items-center gap-1.5 rounded-md px-2 text-xs text-white hover:bg-white/10"><Wrench size={13}/>Fix</button>}</div>}
              <div className="os-publish-primary-dock">{authUser?<button type="button" onClick={()=>void handlePublish()} disabled={publishing||!slugValid} aria-busy={publishing} className="os-publish-primary flex min-h-11 w-full items-center justify-center rounded-lg bg-white text-sm font-semibold text-black disabled:opacity-40">{reviewOnly?'Review readiness':newerDraft?(slug===prior?.slug?'Review republish':'Review new release'):publishedUrl?'Update live link':'Publish'}</button>:<button type="button" onClick={()=>{onClose();void onSignIn()}} className="os-publish-primary flex min-h-11 w-full items-center justify-center rounded-lg bg-white text-sm font-semibold text-black">Sign in to publish link</button>}</div>
            </section>
            <details ref={connectionsDetails} className="border-y border-white/10 py-2">
              <summary className="cursor-pointer py-2 text-xs text-white/75">Connections & checks</summary>
              <div className="space-y-3 pb-2 text-[11px] text-white/60">
                <p>Connections apply only to this site. Sign-in alone does not verify a provider.</p>
                <dl className="grid grid-cols-[1fr_auto] gap-y-2 border-b border-white/10 pb-3"><dt>Hosting</dt><dd>Unverified</dd><dt>Domain</dt><dd>Optional · unverified</dd><dt>GitHub</dt><dd>Unverified</dd><dt>Database</dt><dd>Unverified</dd><dt>Other connections</dt><dd>Unverified</dd></dl>
                <dl className="grid grid-cols-[1fr_auto] gap-y-2"><dt>Dependencies</dt><dd>{releaseCompiled?'Checked':'Pending'}</dd><dt>Responsive evidence</dt><dd>{responsiveVerified?'Checked':'Pending'}</dd><dt>Owner</dt><dd>{authUser?'Signed in':'Sign in required'}</dd><dt>Release authority</dt><dd>{authorityStatus==='available'?'Available':authorityStatus==='checking'?'Checking':'Unavailable'}</dd></dl>
                <button type="button" disabled={exporting} onClick={()=>void onDownloadHtml()} className="flex min-h-9 items-center gap-2 rounded-lg px-2 text-xs text-white/70 hover:bg-white/[.08]"><Download className="size-3.5"/>{exporting?'Preparing…':'Download'}</button>
                <p className="text-[10px] text-white/50">Download HTML locally, without publishing.</p>
              </div>
            </details>
            {authUser&&<details ref={publishedDetails} className="border-b border-white/10 pb-2" onToggle={e=>{if(e.currentTarget.open)void loadList()}}>
              <summary className="cursor-pointer py-2 text-xs text-white/75">Published links</summary>
              {listLoading&&<p className="py-2 text-xs text-white/55">Loading…</p>}
              {listError&&<p role="alert" className="break-words py-2 text-xs text-white/75">{listError}</p>}
              {!listLoading&&!listError&&!publishedList.length&&<p className="py-2 text-xs text-white/55">No confirmed published links.</p>}
              {publishedList.map(item=><div key={item.slug} className="space-y-2 border-t border-white/10 py-3"><p className="truncate text-xs text-white">{item.title}</p><p className="truncate text-[10px] text-white/55">/?preview={item.slug}</p><div className="flex flex-wrap gap-1.5">
                <a href={item.url} target="_blank" rel="noreferrer" className="rounded-md bg-white/[.08] px-2.5 py-2 text-[11px]"><ExternalLink className="mr-1 inline size-3"/>Open</a>
                <button type="button" onClick={()=>void handleCopy(item.url,item.slug)} className="rounded-md bg-white/[.08] px-2.5 py-2 text-[11px]"><Copy className="mr-1 inline size-3"/>{copiedSlug===item.slug?'Copied':'Copy'}</button>
                <button type="button" disabled={publishing||busySlug===item.slug||!releaseCompiled} onClick={()=>void handlePublish(item.slug)} className="rounded-md bg-white/[.08] px-2.5 py-2 text-[11px] disabled:opacity-40">Update</button>
                <button type="button" disabled={busySlug===item.slug} onClick={()=>void handleUnpublish(item.slug)} aria-label={'Unpublish '+item.slug} className="rounded-md px-2.5 py-2 text-[11px] text-white/60"><Trash2 className="mr-1 inline size-3"/>Unpublish</button>
              </div></div>)}
            </details>}
            {notice&&!error&&<p className="text-xs text-white/65">{notice}</p>}
            {error&&<p role="alert" className="text-xs text-white/75">{error}</p>}
          </div>

        </>}
      </div>
    </dialog>
  )
}
