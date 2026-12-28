import { graphStages, type GraphStageStatus, type GraphTimelineSnapshot } from '../dependencyTimeline'

const labels = ['Scope', 'Inputs', 'Plan', 'Build'] as const
const summaries: Record<GraphTimelineSnapshot['state'], string> = {
  working: 'Checking the request',
  waiting: 'Waiting for your answers',
  'plan-ready': 'Advisory plan ready · site generation unavailable',
  'draft-ready': 'Dependency graph built · Success!',
  blocked: 'Planning blocked',
  stopped: 'Planning interrupted',
  unverified: 'Plan progress not verified',
}
const statusLabels: Record<GraphStageStatus, string> = {
  pending: 'Not started',
  working: 'Checking',
  complete: 'Checked',
  waiting: 'Needs your answer',
  unavailable: 'Unavailable',
}
const palette: Record<GraphStageStatus, string> = {
  pending: '#424242',
  working: '#f2f2f2',
  complete: '#f2f2f2',
  waiting: '#e4bb83',
  unavailable: '#e69090',
}

/** Small, deliberately abstract SVG: only real stage states; no graph internals. */
export function DependencyGraphTimeline({ snapshot,localBuildReady=false }: { snapshot: GraphTimelineSnapshot;localBuildReady?:boolean }) {
  const centers = [24, 104, 184, 264]
  const capability=snapshot.context==='capability-preview'
  const localApproval=localBuildReady&&!capability&&snapshot.state==='plan-ready'
  const stageLabels=capability?['Scope','Inputs','Graph','Connect']:localApproval?['Scope','Inputs','Plan','Draft']:labels
  // Separate presentation of a receipt-bound local approval from the retained
  // advisory evidence (general generation remains unavailable). Never mutate it.
  const displayedStatus=(i:number):GraphStageStatus=>localApproval&&i===3?'waiting':snapshot.steps[i]??'pending'
  const displayedLabel=(i:number)=>localApproval&&i===3?'Approval required':statusLabels[displayedStatus(i)]
  const working = snapshot.state === 'working'
  return (
    <div data-dependency-state={snapshot.state} className="rounded-xl border border-white/[0.09] bg-white/[0.025] px-3 py-2.5">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-white/80">{capability?'Capability graph':'Dependency plan'}</span>
        <span role="status" aria-live="polite" className="text-right text-[10px] leading-snug text-white/65">{capability&&snapshot.state==='plan-ready'?'Local graph ready · service connection unavailable':localApproval?'Plan ready · awaiting approval':summaries[snapshot.state]}</span>
      </div>
      <svg aria-hidden="true" viewBox="0 0 288 48" fill="none" className="mx-auto block h-auto w-full max-w-[360px]">
        {centers.slice(0, -1).map((x, i) => {
          const connected = snapshot.steps[i] === 'complete' && snapshot.steps[i + 1] === 'complete'
          // This is just the connector for the current checked stage, not progress speed.
          return <path key={x} d={`M${x+11} 24 H${centers[i+1]-11}`} stroke={connected ? '#e3e3e3' : '#424242'} strokeWidth="1.5" strokeLinecap="round" strokeDasharray={connected ? undefined : '3 5'} />
        })}
        {centers.map((x, i) => {
          const status = displayedStatus(i)
          const color = palette[status]
          return <g key={x} data-stage={graphStages[i]} data-status={snapshot.steps[i]??'pending'} data-display-status={status}>
            {working && status === 'working' && <circle cx={x} cy="24" r="15" stroke={color} strokeOpacity=".32" className="motion-safe:animate-pulse" />}
            <circle cx={x} cy="24" r="10.5" stroke={color} strokeWidth="1.6" fill={status === 'complete' ? color : '#181818'} />
            {status === 'complete' && <path d={`m${x - 4.2} 24 2.8 2.8 5.6-5.6`} stroke="#161616" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />}
            {status === 'waiting' && <path d={`M${x} 19.5v5 M${x} 28.2v.3`} stroke={color} strokeWidth="1.7" strokeLinecap="round" />}
            {status === 'unavailable' && <path d={`M${x-3.4} 20.6l6.8 6.8m0-6.8-6.8 6.8`} stroke={color} strokeWidth="1.5" strokeLinecap="round" />}
            {status === 'working' && <circle cx={x} cy="24" r="3" fill={color} className="motion-safe:animate-pulse" />}
          </g>
        })}
      </svg>
      <ol className="mx-auto grid w-full max-w-[360px] grid-cols-4 gap-1 text-center" aria-label="Dependency plan stages">
        {stageLabels.map((label, i) => <li key={label} className="min-w-0 text-[10px] leading-tight" aria-label={`${label}: ${displayedLabel(i)}`}>
          <span className="text-white/75">{label}</span>
          <span className="sr-only">: {displayedLabel(i)}</span>
        </li>)}
      </ol>
    </div>
  )
}
