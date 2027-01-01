import {useEffect,useId,useMemo,useRef,useState,type FormEvent} from 'react'
import type {SourceModuleGraph} from '../sourceModuleGraph'
import {blankComponentModelDraft,blankComponentModelRow,componentModelDraftReview,componentModelImporters,confirmComponentModelReview,type ComponentModelReview,type ComponentModelReviewBinding,type ComponentModelRunRequest,type ComponentModelRowDraft} from '../componentModelReview'
import {TextField,RowFields,ReviewDetails,fieldClass,secondary,primary} from './ComponentModelReviewFields'

type Props={request:string;scopeKey:string;graph:SourceModuleGraph|null;active:boolean;busy:boolean;current:()=>boolean;onConfirm:(request:ComponentModelRunRequest,binding:ComponentModelReviewBinding)=>boolean;onCancel:()=>void;onAudit?:()=>void}
/** No source ports, worker code or persistence. Only an explicit, current,
 * complete confirmation can emit the existing typed graph-operation request. */
export function ComponentModelReviewCard({request,scopeKey,graph,active,busy,current,onConfirm,onCancel,onAudit}:Props){
 const [draft,setDraft]=useState(blankComponentModelDraft),[review,setReview]=useState<ComponentModelReview|null>(null),[status,setStatus]=useState<'editing'|'submitted'|'cancelled'|'uncertain'>('editing'),[problem,setProblem]=useState('')
 const key=useRef(1),initialScope=useRef(scopeKey),sent=useRef(false),validationId=useId(),reviewFocus=useRef<HTMLDivElement>(null)
 const inventory=useMemo(()=>componentModelImporters(graph),[graph]),validation=useMemo(()=>componentModelDraftReview(draft,inventory,scopeKey),[draft,inventory,scopeKey])
 const stale=scopeKey!==initialScope.current||Boolean(review&&(!inventory||review.binding.sourceRevision!==inventory.revision||review.binding.sourceTree!==inventory.tree))
 const disabled=!active||busy||stale||status!=='editing'
 useEffect(()=>{if(review&&!stale)reviewFocus.current?.focus({preventScroll:true})},[review,stale])
 function change(patch:Partial<typeof draft>){setDraft(old=>({...old,...patch}));setProblem('')}
 function updateRow(rowKey:number,patch:Partial<ComponentModelRowDraft>){setDraft(old=>({...old,rows:old.rows.map(row=>row.key===rowKey?{...row,...patch}:row)}));setProblem('')}
 function prepare(event:FormEvent){event.preventDefault();if(disabled||sent.current)return;if(!current()){setProblem('The protected workspace is unavailable. No operation was requested.');return}const exact=componentModelDraftReview(draft,componentModelImporters(graph),scopeKey).review;if(!exact){setProblem('Complete the required details and select a current importer.');return}setReview(exact);setProblem('')}
 function confirm(){
  if(disabled||sent.current||!review)return
  if(!current()){setProblem('The protected workspace is unavailable. No operation was requested.');return}
  const exact=confirmComponentModelReview(review,draft,graph,scopeKey)
  if(!exact){setProblem('The source graph or reviewed details changed. Prepare a new review.');return}
  sent.current=true
  try{if(!onConfirm(exact.request,exact.binding)){sent.current=false;setProblem('The current protected workspace could not accept this request. No candidate was adopted.');return}setStatus('submitted')}
  catch{setStatus('uncertain');setProblem('Request acceptance could not be confirmed. Check Dojo before starting another request.')}
 }
 function cancel(){if(status!=='editing'||sent.current)return;setStatus('cancelled');setReview(null);setDraft(blankComponentModelDraft());onCancel()}
 return <section onPointerDown={event=>{if(event.target instanceof Element&&event.target.closest('button')&&document.activeElement instanceof HTMLTextAreaElement)event.preventDefault()}} aria-label="Component view model review" className="mt-2 min-w-0 space-y-3 rounded-xl border border-line bg-raised p-3 text-xs">
  <div className="flex items-start justify-between gap-2"><h3 className="min-w-0 break-words text-sm font-semibold text-white">Prepare component data</h3><span className="shrink-0 rounded-full bg-white/5 px-2 py-1 text-[10px] text-muted">{status==='submitted'?'Requested':status==='cancelled'?'Cancelled':status==='uncertain'?'Unconfirmed':stale?'Stale':review?'Review':'Details'}</span></div>
  <p className="break-words text-muted">{request}</p><p className="text-white/75">Dojo can prepare a typed TypeScript view model for this request. This creates a candidate, not a complete visual component, compilation or publication.</p>
  {status==='submitted'?<p role="status" className="text-muted">Candidate verification requested. Check Dojo for the actual result.</p>:status==='cancelled'?<p role="status" className="text-muted">Review cancelled. No operation was requested.</p>:status==='uncertain'?<p role="status" className="text-muted">Operation admission is unconfirmed.</p>:stale?<><p role="status" className="text-muted">The protected owner or source graph changed. Start a new review.</p><button type="button" onClick={cancel} className={secondary}>Cancel</button></>:review?<><ReviewDetails review={review} focusRef={reviewFocus}/><p className="text-muted">Confirming requests candidate verification only. Nothing has been published.</p><div className="flex flex-wrap gap-2"><button type="button" disabled={disabled} onClick={confirm} className={primary}>Confirm and prepare candidate</button><button type="button" disabled={disabled} onClick={()=>{setReview(null);setProblem('')}} className={secondary}>Edit details</button><button type="button" disabled={busy} onClick={cancel} className={secondary}>Cancel</button></div></>:<form onSubmit={prepare} className="min-w-0 space-y-3">
   <fieldset disabled={disabled} className="min-w-0 space-y-2">
    <TextField label="New component name" value={draft.name} maxLength={40} onChange={name=>change({name})}/><TextField label="Heading" value={draft.heading} maxLength={160} onChange={heading=>change({heading})}/>
    <label className="block min-w-0 text-xs text-muted">Importing component<select value={draft.importerId} onChange={e=>change({importerId:e.target.value})} className={fieldClass}><option value="">Select an existing component</option>{inventory?.options.map(option=><option key={option.id} value={option.id}>{option.path}</option>)}</select></label>
    {!inventory&&onAudit&&<button type="button" className={secondary} onClick={onAudit}>Audit source code</button>}
    <p className="text-muted">Choose the component that will re-export this model. Its exact first source range is independently checked before any candidate is adopted.</p>
    {draft.rows.map((row,index)=><RowFields key={row.key} row={row} index={index} update={patch=>updateRow(row.key,patch)} canRemove={draft.rows.length>1} onRemove={()=>change({rows:draft.rows.filter(item=>item.key!==row.key)})}/>)}
    <button type="button" className={secondary} disabled={draft.rows.length>=16} onClick={()=>change({rows:[...draft.rows,blankComponentModelRow(key.current++)]})}>Add row</button>
   </fieldset>
   {!validation.review&&<details id={validationId} className="rounded-lg border border-line p-2 text-muted"><summary className="cursor-pointer text-white/75">Required details ({validation.errors.length})</summary><ul className="mt-2 list-disc space-y-1 pl-4">{validation.errors.map((error,i)=><li key={i}>{error}</li>)}</ul></details>}
   <div className="flex flex-wrap gap-2"><button type="submit" disabled={disabled||!validation.review} aria-describedby={!validation.review?validationId:undefined} className={primary}>Review candidate</button><button type="button" disabled={busy} onClick={cancel} className={secondary}>Cancel</button></div>
  </form>}
  {problem&&<p role="alert" className="text-amber-300">{problem}</p>}
 </section>
}
