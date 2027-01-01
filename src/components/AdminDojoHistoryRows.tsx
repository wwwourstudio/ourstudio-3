import {useMemo,useState} from 'react'
import type {User} from 'firebase/auth'
import {NaturalGraphPlanCard} from './NaturalGraphPlanCard'
import type {useNaturalGraphReview} from './useNaturalGraphReview'
import {AdminDojoRowEvidence} from './AdminDojoRowEvidence'
import {DojoMessageOutcome,TechnicalQuestion,plainDojoReply,type Row} from './AdminDojoPresentation'
import {Assistant,sourceAssistantPresentation} from './StudioAssistant'
import {ChatHistoryRollup} from './ChatHistoryRollup'
import {protectedChatRollup} from '../chatHistoryRollup'

type EvidenceProps=Pick<Parameters<typeof AdminDojoRowEvidence>[0],'memoryReady'|'archive'|'getCurrent'|'onSourceLabelRequest'|'onSourceImportRequest'|'onDiagnosticCandidate'>
type Props=EvidenceProps&{rows:Row[];ownerGraphUser?:User;busy:boolean;draftPending:boolean;graphReview:ReturnType<typeof useNaturalGraphReview>;send:(text:string)=>Promise<void>;onClarify:(text:string)=>void}
export function AdminDojoHistoryRows({rows,ownerGraphUser,busy,draftPending,graphReview,send,onClarify,memoryReady,archive,getCurrent,onSourceLabelRequest,onSourceImportRequest,onDiagnosticCandidate}:Props){
 const [expanded,setExpanded]=useState(false),rollup=useMemo(()=>ownerGraphUser&&memoryReady?protectedChatRollup(rows):null,[rows,ownerGraphUser,memoryReady])
 return <>{rollup&&<ChatHistoryRollup rollup={rollup} nativeSource={ownerGraphUser?{uid:ownerGraphUser.uid,rows,getToken:()=>ownerGraphUser.getIdToken(),current:getCurrent}:undefined} scope="OurStudio" expanded={expanded} onToggle={()=>setExpanded(v=>!v)}/>}
 {rows.map((row,i)=>!expanded&&rollup?.indices.has(i)?null:<div key={i} data-chat-turn className="min-w-0 space-y-4">{row.question&&<div data-chat-question className="ml-7 space-y-1"><div className="text-[11px] text-muted">{/^\[Dot\]\s+/i.test(row.question)?'Dot · operator-marked':'You'}</div><TechnicalQuestion text={row.question}/></div>}<Assistant showLabel speaker={row.speaker??'Dojo'} presentation={sourceAssistantPresentation(row,rows,i)}><p data-chat-copy data-chat-reply className="leading-relaxed text-white/85 break-words whitespace-pre-line">{plainDojoReply(row)}</p>{row.graphReview?<NaturalGraphPlanCard plan={row.graphReview} active={graphReview.active(row.graphReview)} stale={graphReview.stale(row.graphReview)} busy={busy||draftPending} onApprove={()=>void send('Approve graph plan '+row.graphReview!.digest)} onCancel={()=>void send('Cancel graph plan '+row.graphReview!.digest)} onClarify={()=>void send('Cancel graph plan '+row.graphReview!.digest).then(()=>{onClarify(row.graphReview!.refineText)})}/>:<AdminDojoRowEvidence row={row} ownerGraphUser={ownerGraphUser} busy={busy} memoryReady={memoryReady} archive={archive} getCurrent={getCurrent} onSourceLabelRequest={onSourceLabelRequest} onSourceImportRequest={onSourceImportRequest} onDiagnosticCandidate={onDiagnosticCandidate}/>}<DojoMessageOutcome row={row}/></Assistant></div>)}</>
}
