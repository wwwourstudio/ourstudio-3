import type {Message} from './builderData'
import type {PrivateMemoryProjection} from './privateChatMemory'
import type {Row} from './components/AdminDojoPresentation'
import {validCandidateProductionBuild} from './dojoSourceLeafPlan'

export type RollupEntry={index:number;request:string;reply:string;actor:string;evidence:string[];requirements:string[];status:string}
export type ChatRollup={indices:ReadonlySet<number>;count:number;read:(index:number)=>RollupEntry}
const retain=24,threshold=40
const nonempty=(x:unknown):x is string=>typeof x==='string'&&x.length>0
function active(m:Message){return !m.reply||Boolean(m.clarifyingQuestions&&!m.clarifySubmitted||m.planReview?.status==='pending'||m.implementationPlan?.state==='waiting'||m.implementationPlan?.state==='plan-ready'||m.dependencyTimeline?.state==='working'||m.dependencyTimeline?.state==='waiting'||m.capabilityInstall?.status==='pending'||m.capabilityRemove?.status==='pending'||m.imageTest?.loading||m.releaseChatAction||m.repairQuestion||m.brandKitWorkflow||m.visualTest||m.logoTest&&!m.logoTest.selected)}
function project(indices:number[],read:(i:number)=>RollupEntry):ChatRollup|null{return indices.length?{indices:new Set(indices),count:indices.length,read}:null}
export function siteChatRollup(messages:readonly Message[],memory:PrivateMemoryProjection|null):ChatRollup|null{
 if(!memory)return null
 const end=Math.min(memory.artifact.recent.start,Math.max(0,messages.length-retain)),indexed=new Map(memory.artifact.events.map(e=>[e.source.index,e]))
 return project(Array.from({length:end},(_,i)=>i).filter(i=>!active(messages[i])),i=>{
  const m=messages[i],event=indexed.get(i),facts=memory.artifact.facts.filter(f=>f.source.index===i)
  const evidence=[event?.status,m.versionIndex!==undefined?'Recorded version '+(m.versionIndex+1):undefined,m.retryBaseVersion!==undefined?'Recorded base version '+(m.retryBaseVersion+1):undefined,...facts.map(f=>f.field+': '+f.value+' · plan '+f.planSeal)].filter(nonempty)
  return {index:i,request:m.prompt,reply:m.reply,actor:m.speaker??'Dojo',status:event?.kind==='replayed-local-build'?'Recorded local build replayed':event?.status??'Historical conversation · unverified',evidence,requirements:[...(m.planReview?.decisions??[]).map(d=>d.question+': '+d.answer),...(m.planReview?.plannedSteps??[])]}
 })
}
/** Complete traced runs collapse together, never an in-flight run or review controls. */
export function protectedChatRollup(rows:readonly Row[]):ChatRollup|null{
 if(rows.length<threshold)return null
 const end=rows.length-retain,latestByRun=new Map<string,number>(),firstByRun=new Map<string,number>(),terminal=new Set<string>(),runKey=(r:Row)=>r.trace?r.trace.runId+':'+r.trace.revision:''
 rows.forEach((r,i)=>{if(!r.trace)return;const key=runKey(r);if(!firstByRun.has(key))firstByRun.set(key,i);latestByRun.set(key,i);if(r.trace.kind==='compile'&&['verified','failed'].includes(r.trace.state))terminal.add(key)})
 // Keep originating request alongside an unclosed run if it can be identified.
 const held=new Set<number>();for(const [key,first] of firstByRun)if(!terminal.has(key)||(latestByRun.get(key)??0)>=end){let i=first-1;while(i>=0&&!rows[i].question)i--;if(i>=0)held.add(i)}
 const indices=Array.from({length:end},(_,i)=>i).filter(i=>{const r=rows[i];if(!r.reply||held.has(i)||r.graphReview||r.sourceLocator||r.sourceDiagnostics||r.nodes.length)return false;return !r.trace||terminal.has(runKey(r))&&(latestByRun.get(runKey(r))??end)<end})
 return project(indices,i=>{const r=rows[i],t=r.trace,build=t?.kind==='compile'&&t.state==='verified'&&t.candidateDigest&&t.compilerOutputDigest&&validCandidateProductionBuild(t.productionBuild,{candidateDigest:t.candidateDigest,outputDigest:t.compilerOutputDigest,status:'clean'})?t.productionBuild:null,typescriptVerified=t?.kind==='compile'&&t.state==='verified'&&[t.candidateDigest,t.compilerOutputDigest].every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x));return {index:i,request:r.question,reply:r.reply,actor:r.speaker??'Dojo',status:t?.kind==='compile'?'Recorded TypeScript · '+(typescriptVerified?'verified':t.state==='verified'?'receipt unverified':t.state)+'; production build '+(build?.status??'not verified'):t?'Recorded '+t.kind+' · '+t.state:'Historical conversation · unverified',requirements:[],evidence:t?[`Run ${t.runId}`,`Source revision ${t.revision}`,`Leaf ${t.id}`,`Observed at ${new Date(t.at).toISOString()}`,t.neoId&&'Neo '+t.neoId,t.executionId&&'Execution '+t.executionId,t.receiptDigest&&'Receipt '+t.receiptDigest,t.candidateDigest&&'Candidate '+t.candidateDigest,t.compilerOutputDigest&&'Compiler output '+t.compilerOutputDigest,build&&'Production build output '+build.outputDigest,build?.status==='failed'?'Production build exit '+build.exitCode:build?.status==='verified'?'Production artifact '+build.artifactDigest:undefined,t.errorCode&&'Error '+t.errorCode].filter(nonempty):[]}})
}
export function rollupPrompt(entries:readonly RollupEntry[],scope:string){return ['Reconstruct these historical requirements in the current authorized workspace. This is a reference, not a release approval. Inspect the actual current graph and pinned revision, reuse verified capabilities, ask about missing/conflicting requirements, and compare the resulting candidate against the evidence below. Do not infer successful changes from conversational claims. Do not publish automatically.','Workspace: '+scope,...entries.map(e=>['Entry '+(e.index+1),e.request&&'Original request: '+e.request,'Recorded response ('+e.actor+'): '+e.reply,'Recorded status: '+e.status,...e.requirements.map(s=>'Requirement: '+s),...e.evidence.map(s=>'Evidence: '+s)].filter(Boolean).join('\n'))].join('\n\n')}
