import {useEffect,useRef,useState,type RefObject} from 'react'
import {describePlannedGraph,type LocalBuildPlan,type PlanningGraphNode,type GraphNodeProgress} from '../graphSiteCompiler'
import type {GraphTimelineSnapshot} from '../dependencyTimeline'
import {getSharedRafScheduler} from '../rafScheduler'

const labels:Record<PlanningGraphNode['id'],string>={brand:'Brand',identity:'Identity',offer:'Offering',contact:'Contact',header:'Header',content:'Content',footer:'Footer',site:'Website structure'}
const stages=['Scope','Required inputs','Plan','Build'] as const
const stateLabels={pending:'Not started',working:'Checking',complete:'Checked',waiting:'Needs input',unavailable:'Unavailable'} as const
function PlanningEdges({root,nodes}:{root:RefObject<HTMLDivElement|null>;nodes:PlanningGraphNode[]}){
 const [edges,setEdges]=useState<{width:number;height:number;paths:{id:string;d:string}[]}|null>(null)
 useEffect(()=>{
  const el=root.current;if(!el)return
  let cancel:(()=>void)|null=null
  const measure=()=>{
   const width=el.clientWidth,height=el.clientHeight,r=el.getBoundingClientRect()
   if(width<560){setEdges(null);return}
   const cards=new Map(Array.from(el.querySelectorAll<HTMLElement>('[data-planning-node]')).map(card=>[card.dataset.planningNode!,card.getBoundingClientRect()]))
   const paths=nodes.flatMap(node=>node.deps.flatMap(dep=>{
    const a=cards.get(dep),b=cards.get(node.id)
    if(!a||!b||b.top<=a.bottom)return []
    const x=a.left+a.width/2-r.left,y=a.bottom-r.top,tx=b.left+b.width/2-r.left,ty=b.top-r.top,mid=(y+ty)/2
    return [{id:dep+'-'+node.id,d:`M ${x} ${y} V ${mid} H ${tx} V ${ty}`}]
   }))
   setEdges(old=>JSON.stringify(old)===JSON.stringify({width,height,paths})?old:{width,height,paths})
  }
  const update=()=>{cancel?.();cancel=getSharedRafScheduler().scheduleOnce('measure',measure,{respectReducedMotion:false})}
  const observer=new ResizeObserver(update);observer.observe(el);el.querySelectorAll('[data-planning-node]').forEach(card=>observer.observe(card));update()
  return()=>{observer.disconnect();cancel?.()}
 },[root,nodes])
 return edges?<svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${edges.width} ${edges.height}`} fill="none" stroke="#858585" strokeOpacity=".6" strokeWidth="1.2" strokeLinecap="round">{edges.paths.map(p=><path key={p.id} data-planning-edge={p.id} d={p.d}/>)}</svg>:null
}
export function PlanningWorkingMap({projectId,revision,plan,timeline,busy,error,progress}:{
 projectId:string;revision:number;plan?:LocalBuildPlan;timeline?:GraphTimelineSnapshot|null;busy:boolean;error:string;
 progress?:{projectId:string;revision:number;seal:string;nodes:GraphNodeProgress[]}|null
}){
 const graphRoot=useRef<HTMLDivElement>(null)
 const [projection,setProjection]=useState<{source:LocalBuildPlan;seal:string;projectId:string;revision:number;nodes:PlanningGraphNode[]}|null>(null)
 useEffect(()=>{
  let active=true;setProjection(null)
  if(plan)void describePlannedGraph(plan,projectId,revision).then(nodes=>{if(active)setProjection({source:plan,seal:plan.seal,projectId,revision,nodes})}).catch(()=>{})
  return()=>{active=false}
 },[plan,projectId,revision])
 const nodes=projection?.source===plan&&projection?.seal===plan?.seal&&projection?.projectId===projectId&&projection?.revision===revision?projection.nodes:undefined
 const scopedProgress=progress?.projectId===projectId&&progress?.revision===revision&&progress?.seal===plan?.seal?progress:undefined
 const activeProgress=scopedProgress?.nodes??[]
 const scopedError=scopedProgress?error:''
 const scopedBusy=Boolean(busy&&scopedProgress)
 const resultFor=(id:PlanningGraphNode['id'])=>activeProgress?.find(n=>n.id===id)?.phase
 const tone=(state:string)=>state==='waiting'?'border-amber-400/40 text-amber-200':state==='unavailable'?'border-red-500/40 text-red-300':'border-white/15 text-white/75'
 const title=scopedError?'Build blocked':scopedBusy?'Checking approved graph':nodes?'Dependency graph · awaiting approval':timeline?.state==='waiting'?'Waiting for required answers':timeline?.state==='working'?'Checking the request':timeline?.state==='blocked'?'Planning blocked':timeline?.state==='plan-ready'?'Advisory plan ready':timeline?.state==='stopped'?'Planning interrupted':timeline?'Plan not verified':'Waiting for a dependency plan'
 return <section aria-label="Planning dependency map" className="relative z-10 flex min-h-0 w-full min-w-0 flex-col overflow-auto rounded-xl border border-white/10 bg-shell/95 p-3 sm:p-5">
  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs"><span className="font-semibold text-white">Dependency map</span><span role="status" className={scopedError?'text-red-300':timeline?.state==='waiting'?'text-amber-200':'text-muted'}>{title}</span></div>
  {scopedError&&<p role="alert" className="mb-3 break-words rounded-md border border-red-500/30 p-2 text-xs text-red-200">{scopedError}</p>}
  {nodes?<div ref={graphRoot} className="relative isolate mx-auto grid w-full max-w-[700px] grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-4" data-planned-graph="true">
    <PlanningEdges root={graphRoot} nodes={nodes}/>
    {nodes.map(node=>{
      const phase=resultFor(node.id),status=phase==='checking'?'Checking':phase==='checked'?'Checked':node.deps.length?'Pending compile':'Input recorded'
      return <article key={node.id} data-planning-node={node.id} data-actual-phase={phase??'pending'} className={`os-map-card-enter relative z-10 min-w-0 rounded-lg border bg-panel p-2.5 ${phase==='checking'?'border-white/70':'border-white/15'} ${node.id==='site'?'sm:col-span-4 col-span-2':''}`}>
        <p className="break-words text-xs font-semibold text-white">{labels[node.id]}</p><p className="mt-1 text-[10px] text-muted">{status}</p>
        {node.deps.length>0&&<p className="mt-1 break-words text-[10px] text-white/50">Depends on {node.deps.map(d=>labels[d]).join(', ')}</p>}
      </article>
    })}
  </div>:timeline?<ol className="mx-auto grid w-full max-w-[620px] grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Observed planning stages">
    {stages.map((label,i)=>{const state=timeline.steps[i]??'pending';return <li key={label} data-observed-stage={state} className={`os-map-card-enter relative z-10 min-w-0 rounded-lg border bg-panel p-2.5 ${tone(state)}`}><p className="text-xs font-semibold">{label}</p><p className="mt-1 text-[10px]">{stateLabels[state]}</p></li>})}
  </ol>:<p className="text-xs text-muted">No dependency plan has been verified yet.</p>}
  {scopedBusy&&!activeProgress.length&&<p className="mt-3 text-xs text-muted">Waiting for the actual approved graph execution and independent checks.</p>}
 </section>
}
