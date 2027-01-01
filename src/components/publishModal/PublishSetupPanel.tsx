import {Check,ExternalLink,Globe} from 'lucide-react'
import {DomainChoicePanel} from '../DomainChoicePanel'
import type {PublishModalProps} from './publishModalTypes'
import type {PublishModalModel} from './usePublishModal'
export function PublishSetupPanel({model,props}:{model:Pick<PublishModalModel,'localLogo'|'displayName'|'newerDraft'|'publishedUrl'|'prior'|'slug'|'slugValid'|'setSlug'|'setError'|'needsExistingLink'|'authorityStatus'|'releaseBlock'>;props:Pick<PublishModalProps,'versionLabel'|'startInConnections'|'domainDraft'|'projectId'|'versionIndex'|'authUser'|'onDomainDraftChange'|'domainIntegration'>}){
 const {localLogo,displayName,newerDraft,publishedUrl,prior,slug,slugValid,setSlug,setError,needsExistingLink,authorityStatus,releaseBlock}=model
 const {versionLabel,startInConnections,domainDraft,projectId,versionIndex,authUser,onDomainDraftChange,domainIntegration}=props
 return (
            <section aria-label="Publish setup" className="space-y-3">
              <div className="flex min-w-0 items-center gap-3">{localLogo?<img src={localLogo} alt="Saved site logo" className="size-9 shrink-0 rounded-md object-contain grayscale"/>:<span className="grid size-9 shrink-0 place-items-center rounded-md bg-white/10 text-white/65" aria-label="Site icon preview unavailable"><Globe size={16}/></span>}<div className="min-w-0 flex-1"><h3 className="break-words text-sm font-semibold">{displayName}</h3><p className="mt-0.5 text-[11px] text-white/55">{newerDraft?'Unpublished changes':publishedUrl?'Published':versionLabel}</p></div></div>
              {newerDraft&&prior&&<a href={prior.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs text-white/75 underline underline-offset-2"><ExternalLink size={12}/>Visit previous release</a>}
              <div className="space-y-2">
                <label htmlFor="publish-slug" className="block text-xs text-white/65">Platform link name</label>
                <input id="publish-slug" type="text" value={slug} aria-invalid={!slugValid} onChange={e=>{setSlug(e.target.value);setError('')}} className="min-h-9 w-full min-w-0 rounded-md bg-white/[.07] px-2 text-xs text-white outline-none ring-1 ring-white/10"/>
                {!slugValid&&<p className="text-[10px] text-white/55">{needsExistingLink?'Choose an existing published link below, or enter a new name.':'Use 1–64 lowercase letters, numbers, hyphens or underscores.'}</p>}
                {prior?.url&&<a href={prior.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-1.5 text-[11px] text-white/75"><ExternalLink size={12} className="shrink-0"/><span className="break-all">{prior.url}</span></a>}
              </div>
              <details open={startInConnections||Boolean(domainDraft?.hostname)} className="border-y border-white/10 py-2"><summary className="cursor-pointer py-1 text-xs text-white/75">Domain (optional)</summary><div className="pt-2"><DomainChoicePanel key={projectId+':'+versionIndex+':'+(authUser?.uid??'guest')} draft={domainDraft} onDraftChange={onDomainDraftChange} integration={domainIntegration} authUser={authUser}/></div></details>
              <div className="flex min-w-0 items-center gap-2 border-t border-white/10 pt-3 text-xs text-white/65" role="status">
                {authorityStatus==='checking'?<span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-white/50"/>:authorityStatus==='available'?<Check className="size-3.5 shrink-0"/>:<span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-white/50"/>}
                {authorityStatus==='checking'?'Checking release connection…':authorityStatus==='available'?'Release authority available':'Release connection unavailable'}
              </div>
              {releaseBlock&&<p className="rounded-lg bg-white/[.055] px-3 py-2 text-xs leading-relaxed text-white/75">{releaseBlock}</p>}
            </section>

 )
}
