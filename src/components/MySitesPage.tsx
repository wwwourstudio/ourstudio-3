import { useEffect,useState } from 'react'
import type { User } from 'firebase/auth'
import { isEmptyPlanningProject,type ProjectRecord } from '../projectStorage'
import { auth } from '../firebase'
import { listPublishedSites,type PublishedSiteSummary } from '../releaseClient'
import { Icon } from './Icon'

type Releases = {owner:string;status:'loading'|'ready'|'error';rows:PublishedSiteSummary[]}
const dateLabel=(value:string)=>{if(!/^\d{4}-\d\d-\d\dT/.test(value))return '';const date=new Date(value);return Number.isNaN(date.getTime())?'':new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(date)}

/** The ordinary account workspace supplies only its own projects. A release is
 * never inferred from a draft flag or matched by a possibly non-unique name. */
export function MySitesPage({user,projects,onOpenProject,onCreateNew}:{user:User|null;projects:ProjectRecord[];onOpenProject:(id:string)=>void;onCreateNew:()=>void}){
  const [release,setRelease]=useState<Releases|null>(null)
  const [retry,setRetry]=useState(0)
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
  return <MySitesContent projects={projects} status={own?.status??'loading'} releases={own?.rows??[]} onOpenProject={onOpenProject} onCreateNew={onCreateNew} onRetry={()=>setRetry(x=>x+1)}/>
}

export function MySitesContent({projects,status,releases,onOpenProject,onCreateNew,onRetry}:{projects:ProjectRecord[];status:'loading'|'ready'|'error';releases:PublishedSiteSummary[];onOpenProject:(id:string)=>void;onCreateNew:()=>void;onRetry:()=>void}){
  const working=projects.filter(project=>!isEmptyPlanningProject(project))
  const row='flex min-h-14 w-full min-w-0 items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 text-left hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-white'
  return <section aria-label="My sites" className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-xl font-semibold tracking-tight text-white">My sites</h2><p className="mt-1 text-xs text-muted">Your working projects and published releases.</p></div><button type="button" onClick={onCreateNew} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-black hover:bg-white/90"><Icon name="plus" size={13}/>New site</button></div>
    <div><div className="mb-2 flex items-center justify-between text-[11px] font-medium text-muted"><h3>Working</h3><span>{working.length}</span></div>
      {working.length?<ul className="space-y-1.5">{working.map(project=><li key={project.id}><button type="button" onClick={()=>onOpenProject(project.id)} className={row}><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-muted"><Icon name="monitor" size={18}/></span><span className="min-w-0 flex-1"><span className="block [overflow-wrap:anywhere] text-sm font-medium leading-snug text-white">{project.name}</span><span className="block text-xs text-muted">{project.versions[project.current]?.site.buildPhase==='awaiting-clarification'?'Planning':`Version ${project.current+1}`} · {project.cloudRevision?'Cloud project':'Cloud save not confirmed'}</span></span><span className="hidden shrink-0 text-xs text-white/65 sm:inline">Edit</span><Icon name="diagonal" size={13}/></button></li>)}</ul>:<p className="rounded-xl border border-dashed border-white/10 p-4 text-xs text-muted">No working projects yet. Start a new site when you're ready.</p>}
    </div>
    <div><div className="mb-2 flex items-center justify-between text-[11px] font-medium text-muted"><h3>Published</h3>{status==='ready'&&<span>{releases.length}</span>}</div>
      {status==='loading'?<p role="status" className="py-3 text-xs text-muted">Checking your published releases…</p>:status==='error'?<div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 p-3"><p role="status" className="text-xs text-muted">Published releases could not be confirmed.</p><button type="button" onClick={onRetry} className="rounded-lg bg-white/10 px-3 py-2 text-xs">Retry</button></div>:releases.length?<ul className="space-y-1.5">{releases.map(item=><li key={item.slug}><a href={item.url} target="_blank" rel="noopener noreferrer" className={row}><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-muted"><Icon name="globe" size={18}/></span><span className="min-w-0 flex-1"><span className="block [overflow-wrap:anywhere] text-sm font-medium leading-snug text-white">{item.title}</span><span className="block [overflow-wrap:anywhere] text-xs text-muted">{item.versionLabel}{dateLabel(item.updatedAtLabel)?` · ${dateLabel(item.updatedAtLabel)}`:''}</span></span><span className="hidden shrink-0 text-xs text-white/65 sm:inline">Open</span><Icon name="diagonal" size={13}/></a></li>)}</ul>:<p className="rounded-xl border border-dashed border-white/10 p-4 text-xs text-muted">No confirmed published releases.</p>}
    </div>
  </section>
}
