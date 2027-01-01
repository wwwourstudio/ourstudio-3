import type {NaturalGraphReviewCard} from '../naturalGraphPlanner'
import {ChatDisclosure} from './AdminDojoPresentation'
export function NaturalGraphPlanCard({plan,active,stale,busy,onApprove,onCancel,onClarify}:{plan:NaturalGraphReviewCard;active:boolean;stale:boolean;busy:boolean;onApprove:()=>void;onCancel:()=>void;onClarify:()=>void}){
 const blocked=!active||busy
 return <section aria-label="Graph plan review" className="mt-2 min-w-0 space-y-2 rounded-xl border border-line bg-raised p-3 text-xs">
  <div className="flex items-start justify-between gap-2"><h3 className="min-w-0 break-words text-sm font-semibold text-white">{plan.goal}</h3><span className="shrink-0 rounded-full bg-white/5 px-2 py-1 text-[10px] text-muted">{stale?'Stale':active?'Review':'Closed'}</span></div>
  <p className="break-words text-white/75">Parent: {plan.parent.path}</p>
  <p className="break-words text-white/75">{plan.reuse?'Reuses: '+plan.reuse.path:'New requirement · implementation pending'}</p>
  <ol className="list-decimal space-y-1 pl-4 text-muted"><li>Review the scoped requirement and its checks.</li><li>Neo verifies the exact graph record.</li><li>Save one planned record in your private draft.</li></ol>
  <p className="text-muted">{stale?'The graph revision changed. Prepare a new review.':active?'Nothing has been saved. No runtime or publication is authorized.':'This review is no longer active.'}</p>
  <div className="flex flex-wrap gap-2"><button type="button" disabled={blocked||stale} onClick={onApprove} className="min-h-9 flex-1 rounded-lg bg-white px-3 font-medium text-black disabled:opacity-40">Approve plan</button><button type="button" disabled={blocked} onClick={onClarify} className="min-h-9 rounded-lg border border-line px-3 text-white/75 disabled:opacity-40">Clarify</button><button type="button" disabled={blocked} onClick={onCancel} className="min-h-9 rounded-lg px-2 text-white/60 disabled:opacity-40">Cancel</button></div>
  <ChatDisclosure summary="Plan details"><dl className="mt-2 space-y-1 break-words"><dt>Exact parent</dt><dd>{plan.parent.id}</dd><dt>Exact dependency</dt><dd>{plan.reuse?.id??'None'}</dd><dt>Inputs</dt><dd>{plan.inputs.join('; ')}</dd><dt>Outputs</dt><dd>{plan.outputs.join('; ')}</dd><dt>Checks</dt><dd>{plan.checks.join('; ')}</dd><dt>Draft revision</dt><dd>{plan.revision}</dd><dt>Approval command</dt><dd className="break-all">Approve graph plan {plan.digest}</dd></dl></ChatDisclosure>
 </section>
}
