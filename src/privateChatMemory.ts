/** Private, deterministic memory projection. It is not an authorization, or a summary of arbitrary prose.
 * The caller must supply the authenticated owner/project identity from its own trusted session boundary.
 * No network, storage writes, model calls, or public renderer dependencies. */
import type {Message, Version} from './builderData'
import type {ProjectRecord} from './projectStorage'
import {canonicalJson,sha256} from './releaseProtocol'
import {compileApprovedGraph, compileLocalMultiPageGraph, GRAPH_RECIPE_VERSION} from './graphSiteCompiler'
import {readSavedImplementationPlan} from './implementationPlanArtifact'
import {readSavedTimeline} from './dependencyTimeline'

export const MEMORY_SCHEMA='ourstudio.private-chat-memory.v1' as const
export const MEMORY_THRESHOLD=80
export const MEMORY_BYTES_THRESHOLD=128_000
export const MEMORY_RECENT=24
export const MEMORY_RECENT_BYTES=96_000
const MAX_ARTIFACT_BYTES=48_000
const MAX_EVENTS=40
const MAX_ARCHIVE=50_000
const CHUNK=100
const encoder=new TextEncoder()
const bytes=(x:string)=>encoder.encode(x).length
const hash=(x:unknown)=>sha256(canonicalJson(x))
const validId=(s:unknown):s is string=>typeof s==='string'&&s.length>0&&s.length<=200&&/^[a-zA-Z0-9_.:@-]+$/.test(s)
const validText=(s:unknown,max:number):s is string=>typeof s==='string'&&s.length>0&&s.length<=max
const isHash=(s:unknown):s is string=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s)
type Scope={ownerScope:string;projectId:string;sessionId:string}
type MemorySource={index:number;digest:string}
type Fact={field:'identity'|'offer'|'contact'|'brand';value:string;source:MemorySource;versionIndex:number;planSeal:string;origin:'explicit-owner-reference'|'delegated-creative-choice';status:'recorded-in-replayed-local-build'}
type Event={source:MemorySource;kind:'replayed-local-build'|'advisory-question'|'recorded-status'|'review-transcript';versionIndex?:number;status:string}
type Range={start:number;endExclusive:number;digest:string}
export type PrivateChatMemory={schema:typeof MEMORY_SCHEMA;scope:{ownerScope:string;projectId:string};currentVersionIndex:number;versionDigest:string;projectRevision:string;archive:{count:number;rangeDigest:string;rangeCount:number;indexChunkSize:number};recent:{start:number;endExclusive:number;digest:string};facts:Fact[];events:Event[];unresolved:{source:MemorySource;question:string}[];reviewCount:number;omittedEvents:number;status:'partial-review-required'|'structured-records-only';digest:string}
export type PrivateMemoryProjection={artifact:PrivateChatMemory;recent:readonly Message[];ranges:readonly Range[];transcriptBytes:number;projectRevision:string}
function check(ok:unknown,msg:string):asserts ok {if(!ok)throw new Error(msg)}
function scopeOf(scope:Scope,project:ProjectRecord){check(validId(scope.ownerScope)&&validId(scope.projectId)&&validId(scope.sessionId)&&scope.projectId===project.id,'Private memory scope mismatch.')}
function versionRecord(v:Version){return {site:v.site,label:v.label,time:v.time,elementGraph:v.elementGraph,capabilityBindings:v.capabilityBindings}}
async function computeIndex(project:ProjectRecord){
 check(Array.isArray(project.messages)&&project.messages.length<=MAX_ARCHIVE&&Array.isArray(project.versions)&&project.versions.length>0&&Number.isSafeInteger(project.current)&&project.current>=0&&project.current<project.versions.length,'Private history is invalid or exceeds the supported memory index.')
 const rows:MemorySource[]=[], lengths:number[]=[]
 for(let i=0;i<project.messages.length;i++){const m=project.messages[i];check(m&&typeof m.prompt==='string'&&typeof m.reply==='string','Invalid private transcript.');const body=canonicalJson(m);lengths.push(bytes(body));rows.push({index:i,digest:await sha256('message:'+body)})}
 const versionDigests=await Promise.all(project.versions.map(v=>hash(versionRecord(v))))
 const fullDigest=await hash(rows)
 const revision=await hash({id:project.id,versionDigests,current:project.current,fullDigest,cloudRevision:project.cloudRevision??null,initialPrompt:project.initialPrompt??null})
 return {rows,lengths,versionDigests,revision}
}
async function checkedBuild(m:Message,project:ProjectRecord) {
 // Replaying deterministic receipt verifies structured contents, not historical human authorization.
 const p=m.localBuildPlan,r=m.localBuildReceipt,i=m.versionIndex
 if(!p||!r||typeof i!=='number'||!Number.isSafeInteger(i)||i<=p.baseVersion||p.projectId!==project.id||r.projectId!==project.id||!project.versions[i]||p.version!==GRAPH_RECIPE_VERSION)return null
 try {const approval={projectId:p.projectId,baseVersion:p.baseVersion,planSeal:p.seal,explicit:true as const}
  const legacy=await compileApprovedGraph(p,approval),local=await compileLocalMultiPageGraph(p,approval)
  if(![legacy,local].some(compiled=>canonicalJson(compiled.receipt)===canonicalJson(r)&&canonicalJson(compiled.site)===canonicalJson(project.versions[i].site)))return null
  return {plan:p,index:i}
 } catch {return null}
}
function safeDeclaredPublicFact(s:string):boolean {
 // This is an additional hygiene check, not a universal secret detector.
 return !/(?:-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:api[_ -]?key|access[_ -]?token|secret|password|bearer)\s*[:=]|\b(?:sk|ghp|gho|AIza)[_-][A-Za-z0-9_-]{15,})/i.test(s)
}
function extractQuestion(m:Message):string[] {
 const artifact=readSavedImplementationPlan(m.implementationPlan)
 if(artifact?.state==='waiting')return artifact.questions.filter(q=>validText(q,220))
 return []
}
function recordedStatus(m:Message,project:ProjectRecord):string|null{
 const stage=readSavedTimeline(m.dependencyTimeline)
 if(stage&&['waiting','blocked','stopped','unverified','plan-ready'].includes(stage.state))return 'recorded-'+stage.state
 if(m.capabilityInstall?.projectId===project.id&&m.capabilityInstall.versionIndex>=0&&m.capabilityInstall.versionIndex<project.versions.length&&['pending','cancelled'].includes(m.capabilityInstall.status))return 'recorded-capability-'+m.capabilityInstall.status
 if(m.todo?.failed===true||m.todo?.stopped===true)return 'recorded-error-or-stop'
 return null
}
/** A bounded context window plus a range index, each referencing unchanged authoritative transcript. */
export async function preparePrivateChatMemory(project:ProjectRecord,scope:Scope,isCurrent:()=>boolean):Promise<PrivateMemoryProjection|null>{
 scopeOf(scope,project);check(isCurrent(),'Private memory session changed.')
 const index=await computeIndex(project)
 check(isCurrent(),'Private memory session changed.')
 const transcriptBytes=index.lengths.reduce((a,b)=>a+b,0)
 if(project.messages.length<MEMORY_THRESHOLD&&transcriptBytes<MEMORY_BYTES_THRESHOLD)return null
 let end=project.messages.length,recentBytes=0
 while(end>0&&project.messages.length-end<MEMORY_RECENT&&recentBytes+index.lengths[end-1]<=MEMORY_RECENT_BYTES){recentBytes+=index.lengths[end-1];end--}
 if(!end)return null
 const ranges:Range[]=[]
 for(let start=0;start<end;start+=CHUNK){const endExclusive=Math.min(end,start+CHUNK);ranges.push({start,endExclusive,digest:await hash(index.rows.slice(start,endExclusive))})}
 const facts=new Map<string,Fact>(),events:Event[]=[]
 let reviewCount=0,omittedEvents=0
 // Only the last archived advisory question set is surfaced. Historical questions are pointer-only,
 // never presumed current after an unrelated answer or changed graph; current unresolved belongs to recent/live graph.
 let unresolved:PrivateChatMemory['unresolved']=[]
 for(let i=0;i<end;i++){
   check(isCurrent(),'Private memory session changed.')
   const m=project.messages[i],source=index.rows[i]
   const verified=await checkedBuild(m,project)
   const qs=extractQuestion(m),status=recordedStatus(m,project)
   if(verified){
     // Public-plan facts remain private; no arbitrary chat text, prompts, replies, keys or payloads are added.
     for(const a of verified.plan.binding.answers)if(validText(a.value,256)&&safeDeclaredPublicFact(a.value))facts.set(a.field,{field:a.field,value:a.value,source,versionIndex:verified.index,planSeal:verified.plan.seal,origin:a.source,status:'recorded-in-replayed-local-build'})
     if(verified.plan.binding.answers.some(a=>!safeDeclaredPublicFact(a.value)))reviewCount++
     events.push({source,kind:'replayed-local-build',versionIndex:verified.index,status:'historical-local-build-exact-version'});unresolved=[]
   }else if(qs.length){events.push({source,kind:'advisory-question',status:'recorded-question-not-live-state'});unresolved=qs.map(question=>({source,question}));reviewCount++}
   else if(status){events.push({source,kind:'recorded-status',status});unresolved=[];reviewCount++}
   else{reviewCount++;unresolved=[]}
   // Every arbitrary turn is recoverable from indexed ranges, not interpreted.
   if(events.length>MAX_EVENTS){events.shift();omittedEvents++}
 }
 const base={schema:MEMORY_SCHEMA,scope:{ownerScope:scope.ownerScope,projectId:scope.projectId},currentVersionIndex:project.current,versionDigest:index.versionDigests[project.current],projectRevision:index.revision,archive:{count:end,rangeDigest:await hash(ranges),rangeCount:ranges.length,indexChunkSize:CHUNK},recent:{start:end,endExclusive:project.messages.length,digest:await hash(index.rows.slice(end))},facts:[...facts.values()],events,unresolved,reviewCount,omittedEvents,status:(reviewCount||omittedEvents?'partial-review-required':'structured-records-only') as PrivateChatMemory['status']}
 const artifact:PrivateChatMemory={...base,digest:await hash(base)}
 check(bytes(canonicalJson(artifact))<=MAX_ARTIFACT_BYTES,'Private memory artifact exceeded its budget; transcript unchanged.')
 check(isCurrent(),'Private memory session changed.')
 // Prevent an in-place source mutation during asynchronous hashing.
 check((await computeIndex(project)).revision===index.revision&&isCurrent(),'Private memory source changed during compaction.')
 return {artifact,recent:project.messages.slice(end),ranges,transcriptBytes,projectRevision:index.revision}
}
/** Verify artifact against exact private transcript and graph versions; no checksum-only trust. */
export async function restorePrivateChatMemory(project:ProjectRecord,scope:Scope,artifact:PrivateChatMemory,isCurrent:()=>boolean){
 scopeOf(scope,project);check(isCurrent()&&artifact?.schema===MEMORY_SCHEMA&&artifact.scope?.ownerScope===scope.ownerScope&&artifact.scope?.projectId===scope.projectId&&isHash(artifact.digest),'Private memory scope or artifact invalid.')
 const recomputed=await preparePrivateChatMemory(project,scope,isCurrent)
 check(recomputed&&canonicalJson(recomputed.artifact)===canonicalJson(artifact),'Private memory is stale or corrupted. Review the original transcript.')
 return recomputed
}
/** Retrieval is exact, subject to the authenticated current owner and checked revision; archival index never authorizes access. */
export async function retrievePrivateMemoryRange(project:ProjectRecord,scope:Scope,artifact:PrivateChatMemory,range:Range,isCurrent:()=>boolean):Promise<readonly Message[]>{
 const checked=await restorePrivateChatMemory(project,scope,artifact,isCurrent)
 check(checked.ranges.some(r=>canonicalJson(r)===canonicalJson(range))&&isCurrent(),'Private memory range invalid.')
 return structuredClone(project.messages.slice(range.start,range.endExclusive))
}
