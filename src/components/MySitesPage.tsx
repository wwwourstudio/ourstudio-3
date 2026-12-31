import {projectDisplayName} from '../projectDisplayName'
import { useEffect,useState,type ReactNode } from 'react'
import {SYSTEM_PREVIEW_HREF} from '../workspaceRoute'
import {SYSTEM_PROJECT_ID} from '../protectedSystemProject'
import { ChevronDown } from 'lucide-react'
import type { User } from 'firebase/auth'
import { isEmptyPlanningProject,type ProjectRecord } from '../projectStorage'
import { auth } from '../firebase'
import {checkOwnerAdminGraphAccess} from '../firebaseOwnerAdminAccess'
import { listPublishedSites,type PublishedSiteSummary } from '../releaseClient'
import { Icon } from './Icon'

type Releases = {owner:string;status:'loading'|'ready'|'error';rows:PublishedSiteSummary[]}
const dateLabel=(value:string)=>{if(!/^\d{4}-\d\d-\d\dT/.test(value))return '';const date=new Date(value);return Number.isNaN(date.getTime())?'':new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(date)}

/** The ordinary account workspace supplies only its own projects. A release is
 * never inferred from a draft flag or matched by a possibly non-unique name. */
export function MySitesPage({user,projects,onOpenProject,onCreateNew}:{user:User|null;projects:ProjectRecord[];onOpenProject:(id:string)=>void;onCreateNew:()=>void}){
  const [release,setRelease]=useState<Releases|null>(null)
  const [retry,setRetry]=useState(0)
  const [systemOwner,setSystemOwner]=useState<string|null>(null)
  useEffect(()=>{setSystemOwner(null);if(!user?.emailVerified||auth.currentUser!==user)return;let active=true;void checkOwnerAdminGraphAccess(user).then(ok=>{if(active&&ok&&auth.currentUser===user)setSystemOwner(user.uid)}).catch(()=>{});return()=>{active=false}},[user])
  useEffect(()=>{
    if(!user||!user.emailVerified||auth.currentUser?.uid!==user.uid){setRelease(null);return}
    let current=true
    const owner=user.uid
    setRelease({owner,status:'loading',rows:[]})
    void listPublishedSites(user).then(rows=>{if(current&&auth.currentUser?.uid===owner)setRelease({owner,status:'ready',rows})}).catch(()=>{if(current&&auth.currentUser?.uid===owner)setRelease({owner,status:'error',rows:[]})})
    return()=>{current=false}
  },[user,retry])
  // The UID check is synchronous during an account change; queued responses
  // cannot render another account's release list while effects settle.
  if(!user||auth.currentUser?.uid!==user.uid)return <p role="status" className="text-sm text-muted">Sign in to see your private sites.</p>
  if(!user.emailVerified)return <p role="status" className="text-sm text-muted">Verify your email to see your private sites.</p>
  const own=release?.owner===user.uid?release:null
  return <MySitesContent projects={projects} status={own?.status??'loading'} releases={own?.rows??[]} onOpenProject={onOpenProject} onCreateNew={onCreateNew} onRetry={()=>setRetry(x=>x+1)} protectedProject={systemOwner===user.uid?<a href={SYSTEM_PREVIEW_HREF} aria-label="Open OurStudio in Super Admin" className="flex min-h-14 w-full min-w-0 items-center gap-3 rounded-xl border border-white/[0.08] px-3 py-3 text-left hover:bg-white/[0.05]"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-muted"><Icon name="monitor" size={18}/></span><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-white">OurStudio</span><span className="block text-xs text-muted">Protected system site</span></span><span className="text-xs text-white/65">Edit</span><Icon name="diagonal" size={13}/></a>:null}/>
}

export function MySitesContent({projects,status,releases,onOpenProject,onCreateNew,onRetry,protectedProject}:{protectedProject?:ReactNode;projects:ProjectRecord[];status:'loading'|'ready'|'error';releases:PublishedSiteSummary[];onOpenProject:(id:string)=>void;onCreateNew:()=>void;onRetry:()=>void}){
  const working=projects.filter(project=>project.id!==SYSTEM_PROJECT_ID&&!isEmptyPlanningProject(project))
  const row='flex min-h-14 w-full min-w-0 items-center gap-3 px-3 py-3 text-left hover:bg-white/[0.05] '
  return <section aria-label="My sites" className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-xl font-semibold tracking-tight text-white">My sites</h2><p className="mt-1 text-xs text-muted">Your working projects and published releases.</p></div><button type="button" onClick={onCreateNew} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-black hover:bg-white/90"><Icon name="plus" size={13}/>New site</button></div>
    {protectedProject}
    <details open className="group rounded-xl border border-white/[0.08]"><summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 text-sm font-medium text-white [&::-webkit-details-marker]:hidden"><h3 className="flex-1">Working</h3><span className="text-xs text-muted">{working.length}</span><ChevronDown className="size-4 text-muted group-open:rotate-180"/></summary>
      {working.length?<ul className="divide-y divide-white/[0.07] border-t border-white/[0.07]">{working.map(project=><li key={project.id}><button type="button" onClick={()=>onOpenProject(project.id)} className={row}><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-muted"><Icon name="monitor" size={18}/></span><span className="min-w-0 flex-1"><span className="block [overflow-wrap:anywhere] text-sm font-medium leading-snug text-white">{projectDisplayName(project)}</span><span className="block text-xs text-muted">{project.versions[project.current]?.site.buildPhase==='awaiting-clarification'?'Planning':`Version ${project.current+1}`} · {project.cloudRevision?'Cloud project':'Cloud save not confirmed'}</span></span><span className="hidden shrink-0 text-xs text-white/65 sm:inline">Edit</span><Icon name="diagonal" size={13}/></button></li>)}</ul>:<p className="px-3 pb-4 text-xs text-muted">No working projects yet. Start a new site when you're ready.</p>}
    </details>
    <div className="rounded-xl border border-white/[0.08]">{status==='ready'?<details open className="group"><summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 text-sm font-medium text-white [&::-webkit-details-marker]:hidden"><h3 className="flex-1">Published</h3><span className="text-xs text-muted">{releases.length}</span><ChevronDown className="size-4 text-muted group-open:rotate-180"/></summary>
      {releases.length?<ul className="divide-y divide-white/[0.07] border-t border-white/[0.07]">{releases.map(item=><li key={item.slug}><a href={item.url} target="_blank" rel="noopener noreferrer" className={row}><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-muted"><Icon name="globe" size={18}/></span><span className="min-w-0 flex-1"><span className="block [overflow-wrap:anywhere] text-sm font-medium leading-snug text-white">{item.title}</span><span className="block [overflow-wrap:anywhere] text-xs text-muted">{item.versionLabel}{dateLabel(item.updatedAtLabel)?` · ${dateLabel(item.updatedAtLabel)}`:''}</span></span><span className="hidden shrink-0 text-xs text-white/65 sm:inline">Open</span><Icon name="diagonal" size={13}/></a></li>)}</ul>:<p className="px-3 pb-4 text-xs text-muted">No confirmed published releases.</p>}
    </details>:<div className="p-3"><h3 className="text-sm font-medium text-white">Published</h3>{status==='loading'?<p role="status" className="mt-2 text-xs text-muted">Checking your published releases…</p>:<div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p role="status" className="text-xs text-muted">Published releases could not be confirmed.</p><button type="button" onClick={onRetry} className="min-h-10 rounded-lg bg-white/10 px-3 text-xs">Retry</button></div>}</div>}</div>
  </section>
}
