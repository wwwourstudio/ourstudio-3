import type {Row} from '../components/AdminDojoPresentation'
import type {ChatRollup} from '../chatHistoryRollup'
import {archiveDigest,HashFields,originalDigest,scopeDigest} from './digests'
import {type Meta,type Original,type Evidence,MAX_RECORDS,MAX_ENTRY_BYTES,byteLength} from './types'
const fail=():never=>{throw Error('Exact native transcript projection unavailable.')}
const key=(r:Row)=>r.trace?`${r.trace.runId}:${r.trace.revision}`:''
export type NativeSnapshot={ownerDigest:string;archiveRevision:string;archiveDigest:string;records:Meta[];read:(ordinal:number)=>Original}
/** Build only metadata locally after a successful capability probe. Original
 * bodies remain in the browser archive/session. Read at most one page for IPC. */
export async function buildNativeSnapshot(rows:readonly Row[],rollup:ChatRollup,owner:string,current:()=>boolean,readCurrent=current):Promise<NativeSnapshot>{
 if(rows.length>MAX_RECORDS||!current())fail();const scope=await scopeDigest(owner,'system:ourstudio'),runBounds=new Map<string,{first:number;last:number;terminal:boolean}>()
 rows.forEach((r,i)=>{if(r.trace){const k=key(r),b=runBounds.get(k)??{first:i,last:i,terminal:false};b.last=i;b.terminal=r.trace.kind==='compile'&&['verified','failed'].includes(r.trace.state);runBounds.set(k,b)}})
 const held=new Set<number>();for(const b of runBounds.values())if(!b.terminal||b.last>=rows.length-24){let i=b.first-1;while(i>=0&&!rows[i].question)i--;if(i>=0)held.add(i)}
 const revisionMap=new Map<string,string>(),revisionDigest=async(ref:string)=>{const prior=revisionMap.get(ref);if(prior)return prior;const h=new HashFields('ourstudio.chat-rollup.revision-reference.v1');h.digest(scope);h.text(ref);const d=await h.finish();revisionMap.set(ref,d);return d}
 const read=(ordinal:number):Original=>{if(!readCurrent())fail();const r=rows[ordinal];if(!r)fail();const o={ordinal,id:'entry-'+ordinal,scope,actor:r.speaker??'Dojo',request:r.question,reply:r.reply,requirements:[] as string[]};if([o.actor,o.request,o.reply].reduce((sum,s)=>sum+byteLength(s),0)>MAX_ENTRY_BYTES)fail();return o}
 const records:Meta[]=[],snapshot=new HashFields('ourstudio.chat-rollup.browser-snapshot.v1');snapshot.digest(scope);snapshot.number(rows.length)
 for(let i=0;i<rows.length;i++){
  if(!current())fail();const r=rows[i],t=r.trace,original=read(i),digest=await originalDigest(original),revisionRef=t?.revision??'historical-unpinned',revision=await revisionDigest(revisionRef),evidence:Evidence[]=[];snapshot.digest(digest)
  if(t){const add=(value:string|undefined,kind:Evidence['kind'],prefix:string)=>{if(value)evidence.push({id:prefix+':'+value,digest:value,scope,revision,kind})};add(t.receiptDigest,'worker','leaf-receipt');add(t.candidateDigest,'graph','candidate');add(t.compilerOutputDigest,'compiler','compiler-output');add(t.beforeSha256,'version','before-source');add(t.afterSha256,'version','after-source')}
  const pending=!r.reply||held.has(i)||Boolean(r.graphReview||r.sourceLocator||r.sourceDiagnostics||r.nodes.length)
  const outcome:Meta['outcome']=pending?'review':t?.state==='blocked'?'waiting':t?.state==='verified'?!evidence.length?'historical':'verified':t?.state??'historical'
  if(t?.kind==='compile'&&t.state==='verified'&&!t.compilerOutputDigest)fail()
  records.push({ordinal:i,id:original.id,scope,originalDigest:digest,outcome,run:t?{id:key(r),phase:t.kind,revision}:null,revision,revisionRef,evidence})
 }
 const archiveRevision=await snapshot.finish(),archive=await archiveDigest(scope,archiveRevision,records);if(!current()||!rollup.count)fail();return {ownerDigest:owner,archiveRevision,archiveDigest:archive,records,read}
}
