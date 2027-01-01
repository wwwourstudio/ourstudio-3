import {useEffect,useMemo,useState,type ReactNode} from 'react'
import {Assistant} from '../components/StudioAssistant'
import {MatrixNavigation,MatrixComponentDetails} from '../components/MatrixNavigation'
import {SITE_BLUEPRINT_CARDS} from './blueprint'
import {projectGraphProjection} from './projection'
import {readAdoptionDraftEvidence} from './site-adoption'
import {isSiteCandidateReceipt,siteCandidateType} from './site-operation-contract'
import {isSiteAdoptionReceipt,type SiteAdoptionReceipt} from './site-adoption-contract'
import type {ProjectGraphWorkspace} from './useProjectGraphWorkspace'

/** Local graph review and worker events are not appended to cloud project
 * messages. The encrypted graph snapshot, not this transient transcript,
 * is the durable graph-authoring record. */
export function ProjectGraphChatTurns({workspace}:{workspace:ProjectGraphWorkspace}){
 if(!workspace.turns.length&&!workspace.busy)return null
 return <section aria-label="Project graph Dojo review" className="space-y-4" data-project-graph-chat="true">
  <p className="text-[10px] text-muted">Local plan review · {workspace.projectName} · review messages reset on reload or site switch; saved graph records are retained.</p>
  {workspace.turns.map(turn=><div key={turn.id} data-chat-turn className="space-y-2">{turn.prompt&&<p data-chat-question data-chat-copy className="ml-7 rounded-xl rounded-tr-sm border border-line bg-raised p-3.5 break-words">{turn.prompt}</p>}<Assistant showLabel speaker={turn.speaker} presentation={{operation:'graph',state:'recorded'}}><p data-chat-copy data-chat-reply className="whitespace-pre-wrap break-words leading-relaxed text-muted">{turn.reply}</p></Assistant></div>)}
  {workspace.busy&&<Assistant showLabel working presentation={{operation:'graph',state:'active',phase:'Project graph request'}}><p data-chat-copy data-chat-reply className="text-muted">Waiting for exact scoped graph evidence.</p></Assistant>}
 </section>
}
function AdoptionEvidence({receipt,workspace}:{receipt:SiteAdoptionReceipt;workspace:ProjectGraphWorkspace}){
 const [proof,setProof]=useState<{digest:string;versions:ProjectGraphWorkspace['versions'];ok:boolean}|null>(null)
 useEffect(()=>{let active=true;const versions=workspace.versions;void readAdoptionDraftEvidence(receipt,versions).then(ok=>{if(active)setProof({digest:receipt.receiptDigest,versions,ok})}).catch(()=>{if(active)setProof({digest:receipt.receiptDigest,versions,ok:false})});return ()=>{active=false}},[receipt,workspace.versions])
 const checked=proof?.digest===receipt.receiptDigest&&proof.versions===workspace.versions
 return <details className="text-xs text-muted"><summary>Latest site candidate adoption authorization · consumed</summary><p>Draft version V{receipt.targetVersion+1} · {receipt.candidate.edit.value}</p><p className="break-all">Authorization {receipt.receiptDigest}</p><p>{!checked?'Checking exact editor history…':proof.ok?(workspace.currentVersion===receipt.targetVersion?'Exact adopted draft is current.':'Exact adopted draft is retained in history; a different version is active.'):'Authorization retained; matching adopted draft not found in current editor history.'} Not published.</p></details>
}
function PlannedProjectGraph({workspace,onPlan}:{workspace:ProjectGraphWorkspace;onPlan:(parent:string)=>void}){
 const snapshot=workspace.snapshot
 const tree=useMemo(()=>snapshot?projectGraphProjection(snapshot.draft,workspace.projectName):null,[snapshot,workspace.projectName])
 const [selected,setSelected]=useState<string|null>(null)
 const node=selected&&tree?.nodeMap[selected]?tree.nodeMap[selected]:tree?.root
 const jump=(id:string)=>{if(tree?.nodeMap[id])setSelected(id)}
 const baseline=!!tree&&SITE_BLUEPRINT_CARDS.every(label=>tree.root.children.some(card=>card.label===label))
 return <section className="min-h-0 min-w-0 flex-1 overflow-auto rounded-xl border border-line bg-shell p-3 sm:p-5" data-project-graph-view="true" aria-label="Planned project workflows">
  <div className="mx-auto mb-4 max-w-4xl space-y-2">
   <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold text-white">{workspace.projectName} · Planned workflows</h2><button type="button" disabled={!workspace.allowed||workspace.busy} onClick={()=>void workspace.open()} className="rounded border border-line px-2 py-1 text-xs disabled:opacity-40">Read saved graph</button></div>
   <p role="status" className="text-xs text-muted">{workspace.status}</p>
   {snapshot&&<p className="text-xs text-muted">Revision {snapshot.draft.revision} · {snapshot.draft.records.length} planned records. Not executable website code. Existing rendered dependencies remain separate.</p>}
   {snapshot&&snapshot.draft.revision>0&&!baseline&&<p className="text-xs text-muted">Existing planned graph preserved. Nine-card migration is not automatic.</p>}
   {isSiteCandidateReceipt(snapshot?.receipt)&&<details className="text-xs text-muted"><summary>Last verified site {siteCandidateType(snapshot.receipt.kind)} candidate · not applied</summary><p>{snapshot.receipt.request.leafId} · {snapshot.receipt.edit.value}</p><p className="break-all">Neo {snapshot.receipt.requestId} · {snapshot.receipt.receiptDigest}</p><p className="break-all">Base {snapshot.receipt.baseSiteDigest} · candidate {snapshot.receipt.candidateSiteDigest}</p><p>Verified and saved locally. No website or provider changed.</p></details>}
   {isSiteAdoptionReceipt(snapshot?.receipt)&&<AdoptionEvidence receipt={snapshot.receipt} workspace={workspace}/>}
   {snapshot?.receipt?.kind==='neo-graph-edit'&&<details className="text-xs text-muted"><summary>Last verified graph-record receipt</summary><p className="break-all">Neo {snapshot.receipt.workerId} · {snapshot.receipt.receiptDigest}</p></details>}
   {node&&(!baseline||node.id!==tree?.root.id)&&<button type="button" onClick={()=>onPlan(node.id)} className="rounded-lg border border-line px-3 py-2 text-xs text-white">Plan a workflow under {node.label} in Dojo</button>}
  </div>
  {tree&&node&&<>{baseline&&<div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Site blueprint cards">{tree.root.children.filter(card=>SITE_BLUEPRINT_CARDS.some(label=>label===card.label)).map(card=><button key={card.id} type="button" aria-pressed={node.id===card.id} onClick={()=>jump(card.id)} className="rounded-lg border border-line p-2 text-left text-xs text-white hover:bg-white/5">{card.label}</button>)}</div>}<MatrixNavigation directoryName="project" root={tree.root} selectedId={node.id} onOpen={jump} onDetails={jump}/><div className="mt-4"><MatrixComponentDetails key={node.id} node={node} lookup={tree.nodeMap} onOpen={jump} onDetails={jump}/></div></>}
 </section>
}
/** The normal rendered dependency map remains mounted, and its diagnostics
 * are never replaced by the separate planned-workflow records. */
export function ProjectGraphMapSurface({active,workspace,onPlan,children}:{active:boolean;workspace:ProjectGraphWorkspace;onPlan:(parent:string)=>void;children:ReactNode}){
 const [selection,setSelection]=useState<{key:string;planned:boolean}>({key:workspace.key,planned:false}),planned=selection.key===workspace.key&&selection.planned
 return <div aria-hidden={!active} inert={!active} className={`absolute inset-0 flex min-h-0 flex-col bg-shell p-2 sm:p-4 xl:p-5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${active?'pointer-events-auto scale-100 opacity-100':'pointer-events-none scale-[1.015] opacity-0'}`}>
  <div role="group" aria-label="Project dependency views" className="mb-2 flex shrink-0 gap-1"><button type="button" aria-pressed={!planned} onClick={()=>setSelection({key:workspace.key,planned:false})} className={`rounded-md px-3 py-1.5 text-xs ${!planned?'bg-white/10 text-white':'text-muted hover:text-white'}`}>Site dependencies</button><button type="button" aria-pressed={planned} onClick={()=>{setSelection({key:workspace.key,planned:true});void workspace.open()}} className={`rounded-md px-3 py-1.5 text-xs ${planned?'bg-white/10 text-white':'text-muted hover:text-white'}`}>Planned workflows</button></div>
  <div className={planned?'hidden':'flex min-h-0 min-w-0 flex-1 flex-col'} inert={planned} aria-hidden={planned}>{children}</div>
  {planned&&<PlannedProjectGraph key={workspace.key} workspace={workspace} onPlan={onPlan}/>}
 </div>
}
