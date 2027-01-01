import {AdminWorkQueue} from './AdminWorkQueue'
import {Icon} from './Icon'
import {btn} from './protectedSystemProject/protectedSourceStyles'
import {useProtectedSourceWorkspace} from './protectedSystemProject/useProtectedSourceWorkspace'
import {ProtectedSourceWorkspaceView} from './protectedSystemProject/ProtectedSourceWorkspaceView'
import type {ProtectedSystemProjectProps} from './protectedSystemProject/protectedSourceTypes'

/** Only an authenticated, device-authorized owner may compose this system project. */
export function ProtectedSystemProject(props:ProtectedSystemProjectProps){
 const model=useProtectedSourceWorkspace(props),{showUnavailable=false}=props
 const {isCurrent,queueAvailable,visible,owner,sourceLoad,setSourceRetry,open,toggleOpen,project,queueOpen,setQueueOpen,queueToken,queueUnavailable}=model
 if(!isCurrent())return null
 if(!queueAvailable&&(!visible||visible.owner!==owner))return showUnavailable?<section className="rounded-xl border border-line bg-panel p-4" aria-label="Protected source status"><p className="text-sm font-semibold">{sourceLoad==='checking'?'Checking source access…':'Source locked or unavailable'}</p>{sourceLoad!=='checking'&&<div className="mt-2 flex flex-wrap items-center gap-3"><p className="min-w-0 flex-1 text-xs text-muted">Authorize Touch ID in Dojo, then retry.</p><button type="button" className="min-h-9 rounded-lg border border-line px-3 text-xs" onClick={()=>setSourceRetry(n=>n+1)}>Retry</button></div>}</section>:null

 return <section aria-label="Protected system project" className="min-w-0 rounded-xl border border-white/15 bg-white/[0.025]">
  <button type="button" aria-expanded={open} onClick={toggleOpen} className="flex min-h-16 w-full min-w-0 items-center gap-3 px-3 py-3 text-left hover:bg-white/[0.05]"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.07] text-white"><Icon name="monitor" size={18}/></span><span className="min-w-0 flex-1"><span className="block font-semibold text-white">OurStudio <span className="ml-1 text-[10px] font-normal text-white/60">Protected</span></span><span className="block break-words text-xs text-muted">System project · {project?project.revision.slice(0,12):'Source connection pending'} · Cannot be deleted from My Sites</span></span><span className="shrink-0 text-xs text-white/75">{open?'Close':'Open'}</span></button>
  {queueAvailable&&<div className="min-w-0 border-t border-white/10 p-3"><button type="button" onClick={()=>setQueueOpen(v=>!v)} className={btn}>{queueOpen?'Close Improvements':'OurStudio Improvements · Dependency graph'}</button>{queueOpen&&<div className="mt-3"><AdminWorkQueue getToken={queueToken} onUnavailable={queueUnavailable}/></div>}</div>}
 <ProtectedSourceWorkspaceView model={model}/>
 </section>
}
