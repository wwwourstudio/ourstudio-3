import {useEffect,useRef,useState,type ReactNode} from 'react'
import {AlertTriangle,CheckCircle2,ChevronRight,Circle,LoaderCircle,Wrench,XCircle} from 'lucide-react'
import {MindMapConnectors} from './MindMapConnectors'
import type {DepNode,DepStatus} from '../dependencyMap'
import type {LeafAction} from '../mapLeafAction'
import type {QueueExecutionState} from '../queueExecutionStatus'
// Shared actual website dependency-map canvas. Protected platform data supplies
// only graph nodes and authorized callbacks; normal draft actions remain separate.
export function statusTone(status: DepStatus) {
  if (status === 'error') {
    return {
      border: 'border-white/15',
      bg: 'bg-panel',
      text: 'text-white/75',
      dot: 'bg-white/45',
      stroke: '#999999',
      label: 'Error',
    }
  }
  if (status === 'warning') {
    return {
      border: 'border-white/15',
      bg: 'bg-panel',
      text: 'text-white/70',
      dot: 'bg-white/45',
      stroke: '#999999',
      label: 'Warning',
    }
  }
  return {
    border: 'border-white/15',
    bg: 'bg-panel',
    text: 'text-white/80',
    dot: 'bg-white/65',
    stroke: '#aaaaaa',
    label: 'Static checks clear',
  }
}

export function StatusIcon({ status, className = 'size-3.5' }: { status: DepStatus; className?: string }) {
  if (status === 'error') return <XCircle className={`${className} text-red-400 shrink-0`} />
  if (status === 'warning') return <AlertTriangle className={`${className} text-amber-400 shrink-0`} />
  return <CheckCircle2 className={`${className} text-white/65 shrink-0`} />
}

function ExecutionIcon({state,className='size-3.5'}:{state:QueueExecutionState;className?:string}){
 const cls=className+' shrink-0';return state==='verified'?<CheckCircle2 aria-label="Verified complete" className={cls+' text-emerald-400'}/>:state==='error'?<XCircle aria-label="Error" className={cls+' text-red-400'}/>:state==='working'?<LoaderCircle aria-label="Working" className={cls+' text-sky-400'}/>:state==='blocked'?<AlertTriangle aria-label="Blocked" className={cls+' text-amber-400'}/>:<Circle aria-label="Incomplete" className={cls+' text-white/40'}/>
}

/** Compact display only: keep stored node labels, identity and search untouched. */
export function graphLabelTitle(label:string,maxChars=64):string {
 const chars=Array.from(label)
 if(chars.length<=maxChars&&!/[\r\n]/.test(label))return label
 const first=label.trim().split(/\r?\n/)[0]?.trim()??''
 if(first&&first!==label.trim()&&Array.from(first).length<=maxChars)return first
 const clean=label.trim().replace(/\s+/g,' ')
 if(Array.from(clean).length<=maxChars)return clean
 const head=Array.from(clean).slice(0,maxChars-1).join('')
 const sentence=head.match(/^(.{5,}?)[.!?](?=\s|$)/)?.[0]
 if(sentence)return sentence
 const split=head.lastIndexOf(' ')
 return (split>=Math.floor(maxChars/2)?head.slice(0,split):head).trimEnd()+'…'
}
export function GraphLabelDetails({label,className=''}:{label:string;className?:string}){
 const title=graphLabelTitle(label)
 if(title===label)return null
 const clean=label.trim().replace(/\s+/g,' '),prefix=title.endsWith('…')?title.slice(0,-1):title
 const excerpt=(clean.startsWith(prefix)?clean.slice(prefix.length).trimStart():clean)||clean
 return <div className={'min-w-0 text-left '+className} data-graph-label-details="true"><p className="line-clamp-2 text-[11px] leading-relaxed text-muted break-words [overflow-wrap:anywhere]">{excerpt}</p><details className="group mt-1 min-w-0"><summary className="w-fit cursor-pointer rounded text-[11px] font-medium text-white/75 hover:text-white focus-visible:outline focus-visible:outline-white" title={'Full description of '+title}><span className="group-open:hidden">Read more</span><span className="hidden group-open:inline">Read less</span></summary><p className="mt-2 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-muted [overflow-wrap:anywhere]" data-graph-label-full="true">{label}</p></details></div>
}
function GraphRootCard({label,compact,status,selected,className,onInspect,children}:{label:string;compact:boolean;status:string;selected:boolean;className:string;onInspect:(opener:HTMLElement)=>void;children:ReactNode}){
 const attrs={'data-map-root':'true','data-map-status':status,'data-map-highlight':selected?'true':undefined} as const
 return compact&&graphLabelTitle(label)!==label?<div {...attrs} className={className}><button type="button" aria-current={selected?'true':undefined} className="flex w-full min-w-0 flex-col items-center text-center" onClick={e=>onInspect(e.currentTarget)}>{children}</button><GraphLabelDetails label={label} className="mt-2 w-full"/></div>:<button {...attrs} type="button" aria-current={selected?'true':undefined} className={className} onClick={e=>onInspect(e.currentTarget)}>{children}</button>
}

export function DependencyGraphCanvas({focusNode,selectedNodeId,inspectorOpen=false,inspectorMode='properties',traceIds=[],traceStatus,inspectNode,drillInto,actionFor=()=>null,handleFixLeaf,shortAction=a=>a.label,customStatus,executionStatus,executionChildStates,renderNodeStatus}:{focusNode:DepNode;selectedNodeId:string;inspectorOpen?:boolean;inspectorMode?:'todo'|'properties';traceIds?:string[];traceStatus?:'error'|'warning';inspectNode:(node:DepNode,opener?:HTMLElement)=>void;drillInto:(node:DepNode)=>void;actionFor?:(node:DepNode)=>LeafAction|null|undefined;handleFixLeaf?:(node:DepNode)=>void;shortAction?:(a:LeafAction)=>string;customStatus?:(node:DepNode)=>string;executionStatus?:(node:DepNode)=>QueueExecutionState;executionChildStates?:QueueExecutionState[];renderNodeStatus?:(id:string)=>ReactNode}){
 const rootTone=statusTone(focusNode.status),visibleChildren=focusNode.children,mapLayoutRef=useRef<HTMLDivElement>(null),childStates=executionChildStates??(executionStatus?visibleChildren.map(executionStatus):[])
 const [flow,setFlow]=useState<{focus:string;ids:string[]}>({focus:'',ids:[]})
 const fired=useRef<{focus:string;keys:Set<string>}>({focus:'',keys:new Set()})
 const signal=visibleChildren.map(c=>c.id+':'+c.status+':'+(executionStatus?.(c)??'')).join('|')
 useEffect(()=>{const layout=mapLayoutRef.current,viewport=layout?.closest('[data-map-main-view]');if(!layout||!viewport)return;if(fired.current.focus!==focusNode.id){fired.current={focus:focusNode.id,keys:new Set()};setFlow({focus:focusNode.id,ids:[]})};const seen=fired.current.keys;const motion=window.matchMedia('(prefers-reduced-motion: reduce)');if(motion.matches)return
  const cards=Array.from(layout.querySelectorAll<HTMLElement>('[data-map-highlight="true"][data-map-status]'))
  const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting||entry.intersectionRatio<.15)continue;const el=entry.target as HTMLElement,id=el.dataset.mapChild??'root',status=el.dataset.mapStatus??'',key=id+':'+status;if(seen.has(key)){observer.unobserve(el);continue}seen.add(key);el.dataset.mapRimActive='true';if(id!=='root'&&(status==='warning'||status==='error'||status==='blocked'))setFlow(v=>({focus:focusNode.id,ids:[...new Set([...(v.focus===focusNode.id?v.ids:[]),id])]}));observer.unobserve(el)}},{root:viewport,threshold:.15})
  const end=(event:AnimationEvent)=>{if(event.animationName==='os-map-rim'&&event.target instanceof HTMLElement)delete event.target.dataset.mapRimActive};layout.addEventListener('animationend',end);for(const card of cards)observer.observe(card);return()=>{observer.disconnect();layout.removeEventListener('animationend',end)}
 },[focusNode.id,selectedNodeId,signal])

 return (          <div ref={mapLayoutRef} className="relative isolate mx-auto flex w-full max-w-4xl flex-col items-center">
            <MindMapConnectors container={mapLayoutRef} layoutId={focusNode.id + ':' + visibleChildren.map(child=>child.id).join('|')} traceIds={traceIds} traceStatus={traceStatus} flowIds={fired.current.focus===focusNode.id&&flow.focus===focusNode.id?flow.ids.filter(id=>visibleChildren.some(c=>c.id===id&&(c.errorCount>0||c.warningCount>0||['error','blocked'].includes(executionStatus?.(c)??'')))):[]}/>
            <GraphRootCard label={focusNode.label} compact={Boolean(customStatus)}
              status={executionStatus?.(focusNode)??(customStatus?.(focusNode).startsWith("Planned")?"planned":focusNode.status)} selected={selectedNodeId===focusNode.id}
              onInspect={opener=>inspectNode(focusNode,opener)}
              className={`group relative z-10 flex w-full min-w-0 max-w-[280px] flex-col items-center rounded-xl border px-3 py-2 text-center transition-all ${rootTone.border} ${rootTone.bg} ${
                selectedNodeId === focusNode.id ? 'brightness-125' : 'hover:border-white/50'
              }`}
            >
              <div className="flex items-center gap-2">
                {executionStatus?<ExecutionIcon state={executionStatus(focusNode)} className="size-4"/>:customStatus?.(focusNode).startsWith("Planned")?<Circle aria-label="Planned" className="size-4 shrink-0 text-white/40"/>:<StatusIcon status={focusNode.status} className="size-4" />}
                <span className="text-[10px] font-bold tracking-wider text-muted uppercase">
                  {focusNode.kind} map
                </span>
              </div>
              <div className="mt-1 min-w-0 max-w-full break-words text-sm font-bold text-white [overflow-wrap:anywhere]">{customStatus?graphLabelTitle(focusNode.label):focusNode.label}</div>{renderNodeStatus?.(focusNode.id)}
              <div className="mt-0.5 text-[11px] text-muted/80">{focusNode.sublabel}</div>
              <div className="mt-2 flex items-center gap-2 text-[10px]">
                <span className="rounded-full bg-black/35 px-2 py-0.5 text-white/75 tabular-nums">
                  {executionStatus?childStates.filter(s=>s==='verified').length:visibleChildren.filter(c=>c.status==='ok'&&(!customStatus||customStatus(c)==='Static checks clear')).length} {executionStatus?'Complete':customStatus?'Static clear':'ok'}
                </span>
                {customStatus&&visibleChildren.some(c=>customStatus(c).startsWith('Planned'))&&<span className="rounded-full bg-white/5 px-2 py-0.5 text-muted">{visibleChildren.filter(c=>customStatus(c).startsWith('Planned')).length} Planned</span>}
                {focusNode.errorCount > 0 && (
                  <span className="rounded-full bg-white/5 px-2 py-0.5 text-white/75 tabular-nums">
                    {focusNode.errorCount} err
                  </span>
                )}
                {executionStatus&&childStates.includes('working')&&<span className="rounded-full bg-white/5 px-2 py-0.5 text-white/75 tabular-nums">{childStates.filter(s=>s==='working').length} Working</span>}
                {executionStatus&&childStates.some(s=>s==='planned'||s==='blocked')&&<span className="rounded-full bg-white/5 px-2 py-0.5 text-white/75 tabular-nums">{childStates.filter(s=>s==='planned'||s==='blocked').length} Incomplete</span>}
                {!executionStatus&&focusNode.warningCount > 0 && (
                  <span className="rounded-full bg-white/5 px-2 py-0.5 text-white/70 tabular-nums">
                    {focusNode.warningCount} warn
                  </span>
                )}
              </div>
            </GraphRootCard>

            {/* A measured trunk and branches join parent and cards behind the interactive content. */}
            {visibleChildren.length > 0 && (
              <>
                <div className="relative z-10 mt-8 w-full max-w-4xl">
                  <div data-map-children="true" className="grid items-start grid-cols-1 gap-y-5 pl-6 @[580px]:grid-cols-2 @[580px]:gap-x-5 @[580px]:gap-y-7 @[580px]:pl-0">
                    {visibleChildren.map(child => {
                      const tone = statusTone(child.status)
                      const isSelected = selectedNodeId === child.id
                      const cardAction=actionFor(child)
                      const hasSubMap = child.children.length > 0
                      return (
                        <article key={child.id} data-dep-card={child.id} data-map-child={child.id} data-map-status={executionStatus?.(child)??(customStatus?.(child).startsWith("Planned")?"planned":child.status)} data-map-highlight={isSelected||!hasSubMap||child.errorCount>0||child.warningCount>0?"true":undefined}
                          className={`os-map-card relative flex min-w-0 flex-col rounded-lg border ${tone.border} ${isSelected?'bg-white/[0.06]':'bg-panel/90'} os-map-card-enter`}>
                          <button type="button" data-map-inspect={child.id} aria-expanded={isSelected&&inspectorOpen&&inspectorMode==='properties'}
                            onClick={event => inspectNode(child,event.currentTarget)} onDoubleClick={() => drillInto(child)}
                            className="block min-w-0 rounded-t-lg px-2.5 pb-1 pt-2.5 text-left hover:bg-white/[0.035] ">
                            <div className="flex items-start justify-between gap-1.5">
                              <div className="flex min-w-0 items-center gap-1.5">
                                {executionStatus?<ExecutionIcon state={executionStatus(child)}/>:customStatus?.(child).startsWith("Planned")?<Circle aria-label="Planned" className="size-3.5 shrink-0 text-white/40"/>:<StatusIcon status={child.status} />}
                                <span className="min-w-0 break-words text-xs font-semibold text-white [overflow-wrap:anywhere]">{customStatus?graphLabelTitle(child.label):child.label}</span>
                              </div>
                              <span className="shrink-0 rounded bg-white/[0.05] px-1 py-0.5 text-[9px] font-medium uppercase tracking-wide text-muted">{child.kind}</span>
                            </div>
                            {child.id.startsWith('leaf-dojo-')&&child.issues.length>0&&<span className="mt-1 inline-block rounded bg-white/[0.07] px-1.5 py-0.5 text-[10px] text-white/75">{child.issues[0].code==='DOJO_OWNER_INPUT'?'Owner input needed':child.issues[0].code==='DOJO_DECLARED'?'Declared · not built':child.issues[0].code==='DOJO_RELEASE_BLOCKED'?'Release blocked':'Not yet qualified'}</span>}
                            {(child.id.startsWith('leaf-hook-') || child.id.startsWith('leaf-view-')) && <span className="mt-1 inline-block rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-white/70">Demo · not connected</span>}

                          </button>
                          {customStatus&&<GraphLabelDetails label={child.label} className="px-2.5 pb-1.5"/>}
                          <div className="px-2.5 pb-1.5 text-[10px]">
                            {renderNodeStatus?.(child.id)}{customStatus&&<p className="break-all text-muted">{child.sublabel}</p>}{hasSubMap&&<p className="mb-1 text-muted">{child.children.length} dependencies</p>}
                            {customStatus?<p className={tone.text}>{customStatus(child)}</p>:child.status!=='ok'?<p className={`font-medium ${tone.text}`}>{[child.errorCount?`${child.errorCount} ${child.errorCount===1?'error':'errors'}`:null,child.warningCount?`${child.warningCount} ${child.warningCount===1?'warning':'warnings'}`:null].filter(Boolean).join(' · ')||tone.label}</p>:!hasSubMap&&<p className={tone.text}>Static checks clear</p>}
                          </div>
                          <div data-map-card-actions="true" className="flex min-w-0 flex-wrap items-center justify-end gap-1 border-t border-white/[0.06] px-2 py-1">
                            {hasSubMap && <button type="button" onClick={() => drillInto(child)} className="os-map-action inline-flex min-h-8 items-center gap-1 whitespace-nowrap rounded-md px-1.5 text-[10px] font-medium text-white/75 hover:bg-white/10 hover:text-white">Open sub-map <ChevronRight className="size-3"/></button>}
                            {cardAction && <button type="button" onClick={() => handleFixLeaf?.(child)} className="os-map-action inline-flex min-h-8 items-center gap-1 whitespace-nowrap rounded-md bg-white/[0.08] px-2 text-[10px] font-medium text-white hover:bg-white/[0.14]"><Wrench className="size-3"/>{shortAction(cardAction)}</button>}
                            <button type="button" aria-expanded={isSelected&&inspectorOpen&&inspectorMode==='properties'} data-map-card-inspect={child.id} onClick={event => inspectNode(child,event.currentTarget)} className="os-map-action inline-flex min-h-8 items-center whitespace-nowrap rounded-md px-2 text-[10px] font-medium text-muted hover:bg-white/10 hover:text-white">View properties</button>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
)
}
