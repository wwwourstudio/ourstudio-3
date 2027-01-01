import './AdminWorkQueue.css'
import {OwnerSourceCandidateHistory} from './OwnerSourceCandidateHistory'
import {AdminTrainingLibrary} from './AdminTrainingLibrary'
import {OwnerGraphAudit} from './OwnerGraphAudit'
import {AdminQueueHeader} from './adminWorkQueue/AdminQueueHeader'
import {AdminQueueTaskDetails} from './adminWorkQueue/AdminQueueTaskDetails'
import {AdminQueueGraph} from './adminWorkQueue/AdminQueueGraph'
import {useAdminWorkQueue} from './adminWorkQueue/useAdminWorkQueue'
import type {AdminWorkQueueProps} from './adminWorkQueue/adminQueueTypes'
/** Shared queue composition; graph receipt and access operations are separate modules. */
export function AdminWorkQueue(props:AdminWorkQueueProps){
 const model=useAdminWorkQueue(props),{ownerGraphUser,allowTaskForm=true}=props
 const {graph,current,scope,request,error,history,historyRequest,historyRecoveryStatus,localCandidates,task,setTask,busy,add,state}=model
 return <section aria-label="Private dependency work queue" data-dependency-map="true" className="os-admin-queue w-full min-w-0 space-y-4 rounded-xl border border-line bg-shell p-3 sm:p-4">
  <AdminQueueHeader model={model} props={props}/>
  {(scope==='training'||scope==='research')&&<AdminTrainingLibrary authorizeTraining={async signal=>{try{await request(signal);return !signal.aborted}catch{return false}}}/>}
  {error&&<p role="alert" className="rounded border border-amber-500/40 p-2 text-xs text-amber-200">{error}</p>}
  {!graph&&!error&&<p role="status">Loading private task graph…</p>}
  {graph&&history&&<><OwnerSourceCandidateHistory receipts={localCandidates} user={ownerGraphUser}/>{historyRequest?.uid===ownerGraphUser?.uid&&historyRecoveryStatus&&<p role="status" className="text-xs text-muted">{historyRecoveryStatus}</p>}</>}
  {graph&&current&&<>{ownerGraphUser&&<OwnerGraphAudit user={ownerGraphUser} graph={graph} currentId={current.id}/>} {allowTaskForm&&<form className="os-admin-queue-form flex items-center gap-2" onSubmit={add}><input aria-label="New task" placeholder="Add a task…" maxLength={500} value={task} onChange={e=>setTask(e.target.value)} disabled={busy} className="min-w-0 flex-1 rounded-lg border border-white/20 bg-white/5 p-3 text-sm"/><button type="submit" disabled={busy||!task.trim()} className="shrink-0 rounded-lg bg-white px-4 py-3 text-xs font-medium text-black disabled:opacity-40">{busy?'Working…':'Add task'}</button></form>}
  <AdminQueueTaskDetails model={model}/>
  <AdminQueueGraph model={model}/>
  <p className="text-[11px] text-muted">{graph.nodes.filter(n=>state(n)!=='verified').length} unfinished · {graph.nodes.filter(n=>n.receipt||n.sourceReceipt).length} checked graph receipts{localCandidates.length?' · '+localCandidates.length+' verified source candidates (not live)':''} · Imported labels are history, not verified receipts. Added tasks use a deterministic draft planning scaffold.</p></>}
 </section>
}
