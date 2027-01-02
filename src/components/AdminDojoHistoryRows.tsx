import {useMemo,useState} from 'react'
import type {User} from 'firebase/auth'
import {NaturalGraphPlanCard} from './NaturalGraphPlanCard'
import type {useNaturalGraphReview} from './useNaturalGraphReview'
import {AdminDojoRowEvidence} from './AdminDojoRowEvidence'
import {DojoMessageOutcome,TechnicalQuestion,plainDojoReply,traceWithCompileReceipt,sourceCompileAssistantPresentation,type Row} from './AdminDojoPresentation'
import {Assistant,sourceAssistantPresentation} from './StudioAssistant'
import {ChatHistoryRollup} from './ChatHistoryRollup'
import {protectedChatRollup} from '../chatHistoryRollup'

type EvidenceProps=Pick<Parameters<typeof AdminDojoRowEvidence>[0],'memoryReady'|'archive'|'getCurrent'|'onSourceLabelRequest'|'onSourceImportRequest'|'onDiagnosticCandidate'>
type Props=EvidenceProps&{rows:Row[];ownerGraphUser?:User;busy:boolean;draftPending:boolean;graphReview:ReturnType<typeof useNaturalGraphReview>;send:(text:string)=>Promise<void>;onClarify:(text:string)=>void}
export function AdminDojoHistoryRows({rows:originalRows,compileReceipt,ownerGraphUser,busy,draftPending,graphReview,send,onClarify,memoryReady,archive,getCurrent,onSourceLabelRequest,onSourceImportRequest,onDiagnosticCandidate,activeRun}:Props&{activeRun?:string;compileReceipt?:import('../dojoSourceLeafPlan').LeafCompileReceipt|null}){
 const rows=useMemo(()=>originalRows.map(row=>{const trace=traceWithCompileReceipt(row.trace,compileReceipt);return trace===row.trace?row:{...row,trace}}),[originalRows,compileReceipt])
 const [expanded,setExpanded]=useState(false),rollup=useMemo(()=>ownerGraphUser&&memoryReady?protectedChatRollup(rows):null,[rows,ownerGraphUser,memoryReady])
 const runs=useMemo(()=>{const by=new Map<string,{events:NonNullable<Row['trace']>[];last:number}>();rows.forEach((r,i)=>{const t=r.trace;if(!t)return;const key=t.runId+':'+t.revision,run=by.get(key)??{events:[],last:i};run.events.push(t);run.last=i;by.set(key,run)});return by},[rows])
 const progressFor=(row:Row,i:number)=>{const t=row.trace;if(!t)return undefined;const key=t.runId+':'+t.revision,run=runs.get(key);return run&&run.last===i&&key!==activeRun?{events:run.events,active:false}:undefined}
 return <>{rollup&&<ChatHistoryRollup rollup={rollup} nativeSource={ownerGraphUser?{uid:ownerGraphUser.uid,rows,getToken:()=>ownerGraphUser.getIdToken(),current:getCurrent}:undefined} scope="OurStudio" expanded={expanded} onToggle={()=>setExpanded(v=>!v)}/>}
 {rows.map((row,i)=>!expanded&&rollup?.indices.has(i)?null:<div key={i} data-chat-turn className="min-w-0 space-y-4">{row.question&&<div data-chat-question className="ml-7 space-y-1"><div className="text-[11px] text-muted">{/^\[Dot\]\s+/i.test(row.question)?'Dot · operator-marked':'You'}</div><TechnicalQuestion text={row.question}/></div>}<Assistant showLabel speaker={row.speaker??'Dojo'} presentation={sourceCompileAssistantPresentation(row.trace,sourceAssistantPresentation(row,rows,i))}><p data-chat-copy data-chat-reply className="leading-relaxed text-white/85 break-words whitespace-pre-line">{plainDojoReply(row)}</p>{row.graphReview?<NaturalGraphPlanCard plan={row.graphReview} active={graphReview.active(row.graphReview)} stale={graphReview.stale(row.graphReview)} busy={busy||draftPending} onApprove={()=>void send('Approve graph plan '+row.graphReview!.digest)} onCancel={()=>void send('Cancel graph plan '+row.graphReview!.digest)} onClarify={()=>void send('Cancel graph plan '+row.graphReview!.digest).then(()=>{onClarify(row.graphReview!.refineText)})}/>:<AdminDojoRowEvidence row={row} progress={progressFor(row,i)} ownerGraphUser={ownerGraphUser} busy={busy} memoryReady={memoryReady} archive={archive} getCurrent={getCurrent} onSourceLabelRequest={onSourceLabelRequest} onSourceImportRequest={onSourceImportRequest} onDiagnosticCandidate={onDiagnosticCandidate}/>}<DojoMessageOutcome row={row}/></Assistant></div>)}</>
}
