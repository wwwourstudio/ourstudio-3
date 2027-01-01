import {input} from './protectedSourceStyles'
import {ProtectedSourceFileEditor} from './ProtectedSourceFileEditor'
import {ProtectedSourceReleasePanel} from './ProtectedSourceReleasePanel'
import type {ProtectedSourceModel} from './useProtectedSourceWorkspace'
export function ProtectedSourceWorkspaceView({model}:{model:ProtectedSourceModel}){
 const {project,open,filter,setFilter,selected,loadSource}=model
 if(!open||!project)return null
 return (
  <div className="min-w-0 space-y-3 border-t border-white/10 p-3"><h3 className="text-sm font-medium text-white">Dojo · Source workspace</h3><details className="rounded-lg border border-line p-3 text-xs text-muted"><summary className="cursor-pointer">Source provenance</summary><p className="mt-2 break-all">{project.repository}<br/>Commit {project.revision}<br/>Tree {project.tree}</p></details>{project.mode==='fixture'&&<p role="note" className="text-xs text-amber-200">Local fixture only; not live access.</p>}<p className="text-xs text-muted">Source proposals never change the live release before approval.</p><label className="block text-xs text-white/75">Filter source files<input value={filter} onChange={e=>setFilter(e.target.value)} className={input}/></label><label className="block text-xs text-white/75">Source file<select aria-label="Source file" className={input} value={selected} onChange={e=>void loadSource(e.target.value)}><option value="">Choose source…</option>{project.files.filter(f=>f.path===selected||f.path.toLowerCase().includes(filter.toLowerCase())).map(f=><option key={f.path} value={f.path}>{f.path}</option>)}</select></label>
 <ProtectedSourceFileEditor model={model}/>
 <ProtectedSourceReleasePanel model={model}/>
 </div>
 )
}
