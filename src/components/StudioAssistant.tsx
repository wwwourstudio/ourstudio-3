import {useEffect,useState,type ReactNode} from 'react'
import {Image,LayoutTemplate,Workflow,CodeXml,FileCheck2,CloudUpload,ShieldCheck,FileText,Search,Globe,GitBranch,BookOpen,Plug} from 'lucide-react'
import type {Message} from '../builderData'
import type {TodoRunState} from '../ThinkingTodo'
import type {GraphTimelineSnapshot} from '../dependencyTimeline'
import {readSavedTimeline} from '../dependencyTimeline'
import type {SourceLeafEvent} from '../runDojoSourceLeafPlan'
import type {OwnerSourceDiagnostics} from '../ownerSourceDiagnostics'
import type {GithubAuditReceipt} from '../neoGithubAudit'
import type {OwnerSourceJobState} from '../useOwnerSourceJob'

export type AssistantOperation='chat'|'image'|'layout'|'graph'|'code'|'compile'|'publish'|'security'|'content'|'search'|'domain'|'github'|'research'|'integration'
export type AssistantState='active'|'recorded'|'planned'|'review'|'verified'|'blocked'|'failed'|'stopped'
export type AssistantPresentation={operation:AssistantOperation;state?:AssistantState;phase?:string;elapsedMs?:number;startedAt?:number;elapsedLabel?:'Measured processing time'|'Observed execution interval';detail?:string}
const operationLabels:Record<AssistantOperation,string>={chat:'Conversation',image:'Image',layout:'Layout',graph:'Dependency graph',code:'Source code',compile:'Compile',publish:'Publish',security:'Security',content:'Content',search:'Search',domain:'Domain',github:'GitHub',research:'Research',integration:'Integration'}
const taskIcons={image:Image,layout:LayoutTemplate,graph:Workflow,code:CodeXml,compile:FileCheck2,publish:CloudUpload,security:ShieldCheck,content:FileText,search:Search,domain:Globe,github:GitBranch,research:BookOpen,integration:Plug}
const stateLabels:Record<AssistantState,string>={active:'Working',recorded:'Recorded',planned:'Planned',review:'Review',verified:'Verified',blocked:'Blocked',failed:'Failed',stopped:'Stopped'}
const measured=(v:number|undefined):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0
const durationText=(v:number)=>v<1000?Math.round(v)+' ms':(v/1000).toFixed(1)+' s'

/** Only exact recognized commands describe the requested operation; that is not proof of execution. */
function requestedOperation(prompt:string):AssistantOperation{
 const q=prompt.trim().replace(/^\[Dot\]\s+/i,'').replace(/^(?:hey )?dojo[,!: ]+/i,'')
 if(/^(?:audit|check|verify) (?:the )?(?:ourstudio )?dependency graph(?: topology)?[.!]?$/i.test(q)||/^(?:create (?:matrix |dependency )?graphs?|edit (?:matrix |dependency )?(?:node|leaf|branch))\s*:/i.test(q)||/^import (?:dependency )?graph manifest(?:$| · )/i.test(q)||/^run workflow (?:graph-audit|map)$/i.test(q))return 'graph'
 if(/^edit source leaves?\s*[:\n]/i.test(q)||/^(?:find|open) (?:source |code )?leaf\b/i.test(q)||/^run workflow (?:source-edit|component-build)\b/i.test(q))return 'code'
 if(/^(?:audit source code|compiler status|run workflow source-audit)[.!]?$/i.test(q))return 'compile'
 if(/^(?:audit github|run workflow github-audit)[.!]?$/i.test(q))return 'github'
 if(/^history status[.!]?$/i.test(q))return 'security'
 if(/^(?:release status|hosting status|open publish|publish this project)[.!]?$/i.test(q))return 'publish'
 if(/^(?:service connections)[.!]?$/i.test(q))return 'integration'
 return 'chat'
}

/** Presentation is a projection of existing typed message evidence, never an execution receipt. */
export function projectAssistantPresentation(message:Message):AssistantPresentation{
 const result:AssistantPresentation={operation:requestedOperation(message.prompt),...(measured(message.processingElapsedMs)?{elapsedMs:message.processingElapsedMs}:{}),detail:'No structured operation receipt is recorded for this response.'}
 const set=(operation:AssistantOperation,state:AssistantState,phase:string,detail:string)=>Object.assign(result,{operation,state,phase,detail})
 if(message.releaseChatAction){set(message.releaseChatAction.kind==='domain'?'domain':message.releaseChatAction.kind==='setup'?'integration':'publish','review','Review required','A recorded release review action only; no publication, provider change or purchase is implied.')}
 else if(message.imageTest||message.logoTest){set('image',message.imageTest?.error?'failed':'recorded',message.imageTest?.error?'Image request failed':'Image options','Recorded image or logo request/options. Actual media generation is not inferred from the request.')}
 else if(message.githubAuditReceipt){set('github','recorded','Audit evidence','The repository audit receipt is available in the recorded response.')}
 else if(message.researchReceipt||message.tutorialStudy){set('research','recorded','Reference evidence','Only the recorded research or tutorial evidence is represented.')}
 else if(message.graphEditExecution){const kind=message.graphEditExecution.plan.kind;set(kind==='text'?'content':'layout',message.graphEditExecution.graphVerified&&message.graphEditExecution.rendererChecked?'verified':'recorded','Graph edit','The scoped dependency and renderer results are recorded.')}
 else if(message.localStyleExecution||message.localPreviewExecution||message.brandKitWorkflow||message.abChoices){set('layout','recorded','Layout evidence','The recorded layout, appearance or draft option is available; publication is separate.')}
 else if(message.localNameExecution||message.localCopyExecution||message.footerSocialRequest){set('content','recorded','Content change','The recorded content operation or required input is available.')}
 else if(message.localBuildReceipt){set('compile','recorded','Build receipt','A recorded local build receipt is available. Hosting and release remain separate.')}
 else if(message.neoDagExecution){const n=message.neoDagExecution.nodes;set('graph',n.some(x=>x.status==='failed')?'failed':n.some(x=>x.status==='blocked')||!message.neoDagExecution.requirementsComplete?'blocked':message.neoDagExecution.complete?'verified':'recorded','Dependency results','Observed dependency results and receipt references are retained in the response.')}
 else if(message.goalPassReceipt||message.localGraphPair||message.localExecution||message.siteEvidenceReceipt||message.qualityAudit){set('graph',message.siteEvidenceReceipt?.missingLeaf?'blocked':'recorded','Graph evidence','Recorded dependency evidence is available; a complete live release is not inferred.')}
 else if(message.capabilityInstall||message.capabilityRemove||message.implementationPlan||message.localBuildPlan||message.planReview){set('graph','planned','Capability or plan','This is recorded planning/instance evidence, not proof of execution.')}
 const timeline=readSavedTimeline(message.dependencyTimeline)
 if(timeline){result.operation=result.operation==='chat'?'graph':result.operation;const t=timeline.state;if(t==='waiting'){result.state='blocked';result.phase='Waiting for input'}else if(t==='plan-ready'){result.state='review';result.phase='Plan ready'}else if(t==='draft-ready'){result.state='recorded';result.phase='Draft ready'}else if(t==='stopped'){result.state='stopped';result.phase='Stopped'}else if(t==='blocked'||t==='unverified'){result.state='blocked';result.phase='Not qualified'}}
 if(message.todo?.stopped){result.state='stopped';result.phase='Stopped'}
 else if(message.todo?.failed||message.todo?.stepItems?.some(s=>s.status==='failed')){result.state='failed';result.phase='Failed'}
 else if(message.todo?.stepItems?.some(s=>s.status==='waiting')){result.state='blocked';result.phase='Waiting for prerequisites'}
 return result
}
export function activeProjectAssistantPresentation(run:TodoRunState,timeline?:GraphTimelineSnapshot):AssistantPresentation{
 const operation=timeline?'graph':/^(?:Neo dependency workers|Checking the scoped graph|Expanding module dependency graphs|Verifying both exact alternatives)/i.test(run.phaseLabel)?'graph':'chat'
 return {operation,state:run.running?'active':run.stopped?'stopped':run.failed?'failed':'recorded',phase:run.phaseLabel,...(run.running&&measured(run.startedAt)?{startedAt:run.startedAt}:!run.running&&measured(run.elapsedMs)?{elapsedMs:run.elapsedMs}:{})}
}

type SourcePresentationRow={question:string;reply:string;trace?:SourceLeafEvent;sourceDiagnostics?:OwnerSourceDiagnostics;githubAuditReceipt?:GithubAuditReceipt;sourceLocator?:{receipt:{status:string}};nodes?:readonly {id:string;status:string}[]}
/** An archived start is not a currently running worker. Only an exact observed terminal/start event pair supplies an interval. */
export function sourceAssistantPresentation(row:SourcePresentationRow,history:readonly SourcePresentationRow[],index:number):AssistantPresentation{
 const t=row.trace
 if(t){
  const operation=t.kind==='compile'?'compile':t.kind==='assembly'?'code':'code'
  const state:AssistantState=t.state==='running'?'recorded':t.state==='verified'?'verified':t.state==='blocked'?'blocked':t.state==='failed'?'failed':'planned'
  let start:SourceLeafEvent|undefined
  if(t.executionId&&(t.state==='verified'||t.state==='failed'))for(let i=index-1;i>=0;i--){const prior=history[i].trace;if(prior?.state==='running'&&prior.workerObserved===true&&prior.runId===t.runId&&prior.revision===t.revision&&prior.kind===t.kind&&prior.id===t.id&&prior.executionId===t.executionId){start=prior;break}}
  const elapsed=start&&Number.isSafeInteger(start.at)&&Number.isSafeInteger(t.at)&&t.at>=start.at?t.at-start.at:undefined
  return {operation,state,phase:t.state==='running'?'Observed start':t.kind==='compile'?'Candidate compile':t.kind==='assembly'?'Candidate assembly':'Assigned leaf',...(measured(elapsed)?{elapsedMs:elapsed,elapsedLabel:'Observed execution interval'}:{})}
 }
 if(row.sourceDiagnostics)return {operation:'compile',state:row.sourceDiagnostics.status==='clean'?'verified':'failed',phase:row.sourceDiagnostics.status==='clean'?'Compiler passed':'Compiler diagnostics'}
 if(row.sourceLocator)return {operation:'search',state:row.sourceLocator.receipt.status==='unique'?'recorded':'blocked',phase:'Source lookup'}
 if(row.githubAuditReceipt)return {operation:'github',state:'recorded',phase:'Audit evidence'}
 const node=row.nodes?.length===1?row.nodes[0]:undefined,operation:AssistantOperation=node?.id==='compiler'?'compile':node?.id==='private-history'?'security':node?.id==='release'||node?.id==='hosting'?'publish':node?.id==='endpoint'?'integration':requestedOperation(row.question)
 return {operation,...(node?{state:node.status.startsWith('verified')?'verified':node.status==='unavailable'?'blocked':'recorded'}:operation!=='chat'?{state:'recorded'}:{})}
}
export function sourceJobAssistantPresentation(job:OwnerSourceJobState):AssistantPresentation{
 const state=job.run?.state
 return {operation:'github',state:job.busy?'active':state==='candidate-branch-verified'?'verified':state==='checks-failed'?'failed':'recorded',phase:job.busy?'Source checks':state==='candidate-branch-verified'?'Candidate branch verified':state==='checks-failed'?'Checks failed':'Source job'}
}
export function activeSourceAssistantPresentation(flags:{matrix:boolean;leaf:boolean;audit:boolean;native:boolean;github:boolean;compile:boolean;lookup:boolean}):AssistantPresentation{
 return flags.matrix?{operation:'graph',state:'active',phase:'Checking graph records'}:flags.leaf?{operation:'code',state:'active',phase:'Assigned source leaves'}:flags.audit?{operation:'graph',state:'active',phase:'Auditing dependencies'}:flags.native?{operation:'graph',state:'active',phase:'Local GPU proposal'}:flags.github?{operation:'github',state:'active',phase:'Checking GitHub heads'}:flags.compile?{operation:'compile',state:'active',phase:'Checking exact source'}:flags.lookup?{operation:'search',state:'active',phase:'Finding source dependency'}:{operation:'chat',state:'active',phase:'Reading platform evidence'}
}

export function OurStudioSparkle({ working = false, size = 16 }: { working?: boolean; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 overflow-visible text-white ${working ? 'os-ai-thinking-svg' : ''}`}
    >
      {working && (
        <>
          <circle
            cx="12"
            cy="12"
            r="6.2"
            fill="currentColor"
            stroke="none"
            className="os-ai-halo"
          />
          <g className="os-ai-orbit-group">
            <circle
              cx="12"
              cy="12"
              r="9.8"
              stroke="currentColor"
              strokeWidth="1.35"
              className="os-ai-orbit"
            />
          </g>
        </>
      )}
      <path
        d="M12 3.2c.7 5.1 2.7 7.1 7.8 7.8-5.1.7-7.1 2.7-7.8 7.8-.7-5.1-2.7-7.1-7.8-7.8 5.1-.7 7.1-2.7 7.8-7.8Z"
        className={working ? 'os-ai-star-main' : undefined}
        fill="currentColor"
        fillOpacity={working ? 0.28 : 0}
      />
      <path
        d="M19 14.5v5m-2.5-2.5h5"
        strokeWidth={1.65}
        className={working ? 'os-ai-star-mini' : undefined}
      />
      {working && (
        <circle
          cx="5.5"
          cy="6.5"
          r="1.3"
          fill="currentColor"
          stroke="none"
          className="os-ai-star-micro"
        />
      )}
    </svg>
  )
}

export function Assistant({ children, working = false, showLabel = false, speaker='Dojo', presentation, showDetails=false }: { children: ReactNode; working?: boolean; showLabel?: boolean; speaker?:string; presentation?:AssistantPresentation;showDetails?:boolean }) {
  const operation=presentation?.operation??'chat',state=presentation?.state,TaskIcon=operation==='chat'?null:taskIcons[operation]
  const active=working||state==='active'
  const [liveElapsed,setLiveElapsed]=useState<{start:number;ms:number}|undefined>(undefined)
  useEffect(()=>{
    if(!active||!measured(presentation?.startedAt)){setLiveElapsed(undefined);return}
    const start=presentation.startedAt
    if(start>performance.now()){setLiveElapsed(undefined);return}
    const update=()=>setLiveElapsed({start,ms:performance.now()-start})
    update();const timer=window.setInterval(update,250)
    return()=>window.clearInterval(timer)
  },[active,presentation?.startedAt])
  const elapsed=active&&measured(presentation?.startedAt)?liveElapsed?.start===presentation.startedAt?liveElapsed.ms:undefined:measured(presentation?.elapsedMs)?presentation.elapsedMs:undefined
  const phase=presentation?.phase??(state?stateLabels[state]:undefined)
  return <div className="os-fade-up flex items-start gap-3" data-assistant-operation={operation} data-assistant-state={state??'unknown'} aria-busy={active||undefined}>
    <span data-assistant-icon role="img" aria-label={operationLabels[operation]} title={operationLabels[operation]} className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-shell/50 text-white">
      <span className="relative z-10 inline-flex items-center justify-center">
        {TaskIcon?<TaskIcon size={17} strokeWidth={1.6} aria-hidden="true"/>:<OurStudioSparkle working={active} size={17} />}
      </span>
    </span>
    <div className="min-w-0 flex-1">
      {(showLabel||active)&&<div data-assistant-label className="flex min-h-8 min-w-0 items-center gap-1.5 text-[11px] font-medium text-muted/80">
        <span className="shrink-0">OurStudio Dojo</span>
        {speaker!=='Dojo'&&<span className="min-w-0 truncate text-muted" title={speaker}>· {speaker}</span>}
        {phase&&<span className="min-w-0 truncate text-muted" title={phase} role={active?'status':undefined}>· {phase}</span>}
        {measured(elapsed)&&<span aria-label={presentation?.elapsedLabel??'Measured processing time'} className="ml-auto shrink-0 tabular-nums">{durationText(elapsed)}</span>}
      </div>}
      {children}
      {showDetails&&<details className="mt-2 text-[11px] text-muted" aria-label="Recorded operation details"><summary className="cursor-pointer">Details</summary><p className="mt-1 break-words">{presentation?.detail??'No structured execution record is available for this response.'}</p>{phase&&<p>Recorded state: {phase}</p>}</details>}
    </div>
  </div>
}

