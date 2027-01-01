import type {RefObject} from 'react'
import type {ComponentModelReview,ComponentModelRowDraft} from '../componentModelReview'

export const fieldClass='mt-1 block min-w-0 w-full rounded-md border border-line bg-shell px-2.5 py-2 text-sm text-white placeholder:text-muted focus-visible:outline focus-visible:outline-white disabled:opacity-50'
export const secondary='min-h-9 rounded-lg border border-line px-3 text-xs font-medium text-white/75 hover:bg-white/10 disabled:opacity-40'
export const primary='min-h-9 flex-1 rounded-lg bg-white px-3 text-xs font-semibold text-black disabled:opacity-40'
export function TextField({label,value,onChange,maxLength,placeholder}:{label:string;value:string;onChange:(value:string)=>void;maxLength:number;placeholder?:string}){
 return <label className="block min-w-0 text-xs text-muted">{label}<input value={value} onChange={e=>onChange(e.target.value)} maxLength={maxLength} placeholder={placeholder} className={fieldClass}/></label>
}
export function RowFields({row,index,update,onRemove,canRemove}:{row:ComponentModelRowDraft;index:number;update:(patch:Partial<ComponentModelRowDraft>)=>void;onRemove:()=>void;canRemove:boolean}){
 return <fieldset className="min-w-0 space-y-2 rounded-lg border border-line p-2.5">
  <legend className="px-1 text-xs font-medium text-white">Row {index+1}</legend>
  <div className="flex items-end gap-2"><label className="min-w-0 flex-1 text-xs text-muted">Row type<select value={row.kind} onChange={e=>update({kind:e.target.value as ComponentModelRowDraft['kind'],fallback:'',whenTrue:'',whenFalse:''})} className={fieldClass}><option value="text">Text</option><option value="count">Count</option><option value="state">True / false status</option></select></label><button type="button" onClick={onRemove} disabled={!canRemove} aria-label={'Remove row '+(index+1)} className={secondary}>Remove</button></div>
  <TextField label="Display label" value={row.label} maxLength={100} onChange={label=>update({label})}/>
  <div className="grid min-w-0 gap-2 sm:grid-cols-2"><TextField label="Unique row ID" value={row.id} maxLength={40} onChange={id=>update({id})}/><TextField label="Data field name" value={row.field} maxLength={40} onChange={field=>update({field})}/></div>
  {row.kind==='state'?<div className="grid min-w-0 gap-2 sm:grid-cols-2"><TextField label="When true" value={row.whenTrue} maxLength={160} onChange={whenTrue=>update({whenTrue})}/><TextField label="When false" value={row.whenFalse} maxLength={160} onChange={whenFalse=>update({whenFalse})}/></div>:<TextField label={row.kind==='count'?'Invalid count fallback':'Empty text fallback'} value={row.fallback} maxLength={160} onChange={fallback=>update({fallback})}/>}
 </fieldset>
}
export function ReviewDetails({review,focusRef}:{review:ComponentModelReview;focusRef:RefObject<HTMLDivElement|null>}){
 return <div ref={focusRef} tabIndex={-1} aria-label="Exact candidate review" className="min-w-0 space-y-3 text-xs text-white/75">
  <dl className="space-y-1 break-words"><dt className="font-medium text-white">Heading</dt><dd>{review.goal.heading}</dd><dt className="font-medium text-white">New module</dt><dd className="break-all font-mono text-[11px]">{review.creationPath}</dd><dt className="font-medium text-white">Importing component</dt><dd className="break-all">{review.importer.path}</dd></dl>
  <ol className="min-w-0 space-y-2">{review.goal.rows.map(row=><li key={row.id} className="min-w-0 break-words rounded-lg border border-line p-2"><strong className="font-medium text-white">{row.label}</strong><p>{row.kind==='state'?'True / false':row.kind==='count'?'Count':'Text'} · field {row.field} · ID {row.id}</p>{row.kind==='state'?<p>True: {row.whenTrue} · False: {row.whenFalse}</p>:<p>Fallback: {row.fallback}</p>}</li>)}</ol>
  <details className="rounded-lg border border-line p-2 text-muted"><summary className="cursor-pointer text-white/75">Exact source details</summary><dl className="mt-2 space-y-1 break-all"><dt>Importer range</dt><dd>{review.importer.id}</dd><dt>Source revision</dt><dd>{review.binding.sourceRevision}</dd><dt>Source tree</dt><dd>{review.binding.sourceTree}</dd><dt>Graph operation</dt><dd>{review.request.leaf}</dd></dl></details>
 </div>
}
