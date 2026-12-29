/** Offline residual-cache protocol v1. No network, storage mutation, authority grants or eviction.
 * Method inspired by Zeptoverse experiments/session-sync/state.mjs at dbb77a059…;
 * this is a distinct OurStudio canonical owner/project/branch envelope, not a SNARK.
 */
import {createHash} from 'node:crypto'
export const RESIDUAL_SCHEMA='ourstudio.residual-cache.v1' as const
export const RESIDUAL_LIMITS=Object.freeze({maxFields:256,maxJsonNodes:4096,maxDepth:8,maxStringBytes:16_384,maxOpaqueBytes:32_768,maxSnapshotBytes:262_144,maxPacketBytes:524_288,checkpointEvery:64})
export type JsonValue=null|boolean|number|string|JsonValue[]|{[key:string]:JsonValue}
export type Scope={owner:string;project:string;branch:string}
/** `value` declares a typed value (not a claim of replayable media generation).
 * `opaque` requires the actual bytes for non-reproducible outputs. No digest-only substitution. */
export type LeafValue={kind:'value';value:JsonValue}|{kind:'opaque';mediaType:string;bytesB64:string;sha256:string}
export type ResidualState=Record<string,LeafValue>
export type SnapshotBody={schema:typeof RESIDUAL_SCHEMA;scope:Scope;recipeDigest:string;seq:number;state:ResidualState}
export type Snapshot=SnapshotBody&{digest:string}
export type ExpectedSnapshot={scope:Scope;recipeDigest:string;seq:number;digest:string}
export type DeltaEdit={key:string;op:'set';value:LeafValue}|{key:string;op:'remove'}
export type Packet={schema:typeof RESIDUAL_SCHEMA;scope:Scope;baseDigest:string;kind:'snapshot';snapshot:Snapshot}|{schema:typeof RESIDUAL_SCHEMA;scope:Scope;baseDigest:string;kind:'delta';recipeDigest:string;seq:number;digest:string;edits:DeltaEdit[]}
const sha=(v:string|Uint8Array)=>createHash('sha256').update(v).digest('hex')
const bytes=(v:string)=>Buffer.byteLength(v,'utf8')
function bad(message:string):never{throw Error(message)}
function object(value:unknown):Record<string,unknown>{if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))bad('Expected plain object');const o=value as Record<string,unknown>;for(const key of Reflect.ownKeys(o)){if(typeof key!=='string'||!Object.getOwnPropertyDescriptor(o,key)?.enumerable||!('value' in Object.getOwnPropertyDescriptor(o,key)!))bad('Invalid object property')}return o}
function plainArray(value:unknown,max:number):unknown[]{
 if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length>max||Reflect.ownKeys(value).length!==value.length+1)bad('Invalid array');
 const out:unknown[]=[];for(let i=0;i<value.length;i++){const d=Object.getOwnPropertyDescriptor(value,String(i));if(!d||!d.enumerable||!('value' in d))bad('Invalid array entry');out.push(d.value)}return out
}
function fields(value:unknown,keys:string[]){const o=object(value);if(Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))bad('Unexpected object fields');return o}
function id(raw:unknown){if(typeof raw!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(raw)||['constructor','prototype','__proto__'].includes(raw))bad('Invalid scoped identifier');return raw}
function hash(raw:unknown){if(typeof raw!=='string'||!/^[a-f0-9]{64}$/.test(raw))bad('Invalid SHA-256 digest');return raw}
function seq(raw:unknown){if(typeof raw!=='number'||!Number.isSafeInteger(raw)||raw<0)bad('Invalid revision sequence');return raw}
function sameScope(a:Scope,b:Scope){return a.owner===b.owner&&a.project===b.project&&a.branch===b.branch}
function scope(raw:unknown):Scope{const o=fields(raw,['owner','project','branch']);return {owner:id(o.owner),project:id(o.project),branch:id(o.branch)}}
function json(raw:unknown,depth=0,budget={nodes:0}):JsonValue{
 if(++budget.nodes>RESIDUAL_LIMITS.maxJsonNodes||depth>RESIDUAL_LIMITS.maxDepth)bad('Value structure cap exceeded')
 if(raw===null||typeof raw==='boolean')return raw
 if(typeof raw==='string'){if(bytes(raw)>RESIDUAL_LIMITS.maxStringBytes)bad('String too large');return raw}
 if(typeof raw==='number'){if(!Number.isFinite(raw)||Math.abs(raw)>Number.MAX_SAFE_INTEGER||Object.is(raw,-0))bad('Invalid canonical number');return raw}
 if(Array.isArray(raw)){return plainArray(raw,RESIDUAL_LIMITS.maxJsonNodes).map(x=>json(x,depth+1,budget))}
 const o=object(raw),keys=Object.keys(o).sort();if(keys.length>RESIDUAL_LIMITS.maxJsonNodes)bad('Object too large')
 const out:Record<string,JsonValue>=Object.create(null);for(const k of keys){id(k);out[k]=json(o[k],depth+1,budget)}return out
}
function opaque(raw:unknown):LeafValue{const o=fields(raw,['kind','mediaType','bytesB64','sha256']);if(typeof o.mediaType!=='string'||o.mediaType.length>100||!/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/.test(o.mediaType)||typeof o.bytesB64!=='string'||o.bytesB64.length>Math.ceil(RESIDUAL_LIMITS.maxOpaqueBytes/3)*4)bad('Invalid opaque payload');const decoded=Buffer.from(o.bytesB64,'base64');if(decoded.length>RESIDUAL_LIMITS.maxOpaqueBytes||decoded.toString('base64')!==o.bytesB64||sha(decoded)!==hash(o.sha256))bad('Opaque bytes missing or corrupt');return {kind:'opaque',mediaType:o.mediaType,bytesB64:o.bytesB64,sha256:o.sha256 as string}}
function leaf(raw:unknown):LeafValue{const o=object(raw);if(o.kind==='opaque')return opaque(o);if(o.kind==='value'){const v=fields(o,['kind','value']);return {kind:'value',value:json(v.value)}}return bad('Unknown leaf kind')}
function state(raw:unknown):ResidualState{const o=object(raw),keys=Object.keys(o).sort();if(keys.length>RESIDUAL_LIMITS.maxFields)bad('Field count cap exceeded');const out:ResidualState=Object.create(null);let estimated=0;for(const k of keys){id(k);const v=leaf(o[k]);estimated+=bytes(JSON.stringify(v))+bytes(k)+8;if(estimated>RESIDUAL_LIMITS.maxSnapshotBytes)bad('State byte cap exceeded');out[k]=v}return out}
function bodyString(b:SnapshotBody){const encoded=JSON.stringify(b);if(bytes(encoded)>RESIDUAL_LIMITS.maxSnapshotBytes)bad('Snapshot byte cap exceeded');return encoded}
function canonicalBody(raw:unknown):SnapshotBody{const o=fields(raw,['schema','scope','recipeDigest','seq','state']);if(o.schema!==RESIDUAL_SCHEMA)bad('Unknown schema');return {schema:RESIDUAL_SCHEMA,scope:scope(o.scope),recipeDigest:hash(o.recipeDigest),seq:seq(o.seq),state:state(o.state)}}
export function createResidualSnapshot(raw:SnapshotBody):Snapshot{const b=canonicalBody(raw);return {...b,digest:sha(bodyString(b))}}
function checkedSnapshot(raw:unknown):Snapshot{const o=fields(raw,['schema','scope','recipeDigest','seq','state','digest']);const b=canonicalBody({schema:o.schema,scope:o.scope,recipeDigest:o.recipeDigest,seq:o.seq,state:o.state});const d=hash(o.digest);if(sha(bodyString(b))!==d)bad('Snapshot digest mismatch');return {...b,digest:d}}
function expected(raw:unknown):ExpectedSnapshot{const o=fields(raw,['scope','recipeDigest','seq','digest']);return {scope:scope(o.scope),recipeDigest:hash(o.recipeDigest),seq:seq(o.seq),digest:hash(o.digest)}}
/** `trusted` must be obtained from a separately authenticated owner/cursor/checkpoint authority,
 * not copied from the untrusted packet. This comparison is integrity only, not authentication. */
export function restoreResidualSnapshot(raw:unknown,trusted:ExpectedSnapshot):Snapshot{const x=checkedSnapshot(raw),e=expected(trusted);if(!sameScope(x.scope,e.scope)||x.recipeDigest!==e.recipeDigest||x.seq!==e.seq||x.digest!==e.digest)bad('Trusted checkpoint does not match');return x}
function preserveOpaque(a:Snapshot,b:Snapshot){for(const k of Object.keys(a.state)){const prior=a.state[k];if(prior.kind==='opaque'&&b.state[k]?.kind!=='opaque')bad('Opaque original omitted or replaced by non-byte reference; preserve it in a separately approved archive first')}}
function checkTransition(a:Snapshot,b:Snapshot){if(!sameScope(a.scope,b.scope)||b.seq!==a.seq+1)bad('Wrong owner/project/branch or nonconsecutive sequence');preserveOpaque(a,b)}
const size=(p:Packet)=>bytes(JSON.stringify(p))
function diff(a:Snapshot,b:Snapshot):DeltaEdit[]{const keys=[...new Set([...Object.keys(a.state),...Object.keys(b.state)])].sort();const edits:DeltaEdit[]=[];for(const key of keys){const before=a.state[key],after=b.state[key];if(after===undefined){edits.push({key,op:'remove'});continue}if(before===undefined||JSON.stringify(before)!==JSON.stringify(after))edits.push({key,op:'set',value:after})}return edits}
/** Adaptive representation, not a storage delete/ack or proof of replayable content. */
export function chooseResidualPacket(previous:Snapshot,next:Snapshot):Packet{
 const a=checkedSnapshot(previous),b=checkedSnapshot(next);checkTransition(a,b)
 const full:Packet={schema:RESIDUAL_SCHEMA,scope:b.scope,baseDigest:a.digest,kind:'snapshot',snapshot:b}
 if(a.recipeDigest!==b.recipeDigest||b.seq%RESIDUAL_LIMITS.checkpointEvery===0)return full
 // A shape change is explicitly a complete checkpoint; removes cannot hide omitted opaque values.
 if(JSON.stringify(Object.keys(a.state))!==JSON.stringify(Object.keys(b.state)))return full
 const delta:Packet={schema:RESIDUAL_SCHEMA,scope:b.scope,baseDigest:a.digest,kind:'delta',recipeDigest:b.recipeDigest,seq:b.seq,digest:b.digest,edits:diff(a,b)}
 if(size(delta)>RESIDUAL_LIMITS.maxPacketBytes||size(delta)>=size(full))return full;return delta
}
/** Require an independently trusted base AND target. Ordinary application is consecutive;
 * loss recovery uses restoreResidualSnapshot with separate verified checkpoint authority. */
export function applyResidualPacket(previous:unknown,packet:unknown,trustedBase:ExpectedSnapshot,trustedTarget:ExpectedSnapshot):Snapshot{
 const a=restoreResidualSnapshot(previous,trustedBase),target=expected(trustedTarget),p=object(packet);if(p.kind!=='snapshot'&&p.kind!=='delta')bad('Unknown packet kind')
 const o=fields(p,p.kind==='snapshot'?['schema','scope','baseDigest','kind','snapshot']:['schema','scope','baseDigest','kind','recipeDigest','seq','digest','edits'])
 if(o.schema!==RESIDUAL_SCHEMA||!sameScope(scope(o.scope),a.scope)||hash(o.baseDigest)!==a.digest||!sameScope(target.scope,a.scope)||target.seq!==a.seq+1)bad('Wrong scope/base or sequence; request a trusted full checkpoint')
 let b:Snapshot
 if(o.kind==='snapshot'){b=restoreResidualSnapshot(o.snapshot,target)}else{
  if(hash(o.recipeDigest)!==a.recipeDigest||target.recipeDigest!==a.recipeDigest||seq(o.seq)!==target.seq||hash(o.digest)!==target.digest||!Array.isArray(o.edits)||o.edits.length>RESIDUAL_LIMITS.maxFields)bad('Invalid delta envelope')
  const next:ResidualState=Object.assign(Object.create(null),a.state);let last='';let encodedBudget=0
  for(const raw of plainArray(o.edits,RESIDUAL_LIMITS.maxFields)){const e=object(raw),key=id(e.key);if(key<=last)bad('Duplicate/unordered change');last=key
   if(e.op==='set'){const v=fields(e,['key','op','value']);const value=leaf(v.value);if(!Object.hasOwn(next,key)||JSON.stringify(next[key])===JSON.stringify(value))bad('Unexpected shape/no-op change; full checkpoint required');encodedBudget+=bytes(JSON.stringify(value))+bytes(key)+16;if(encodedBudget>RESIDUAL_LIMITS.maxPacketBytes)bad('Delta byte cap exceeded');next[key]=value}
   else if(e.op==='remove'){fields(e,['key','op']);bad('Shape changes require full checkpoint')}
   else bad('Invalid change operation')
  }
  b=createResidualSnapshot({schema:RESIDUAL_SCHEMA,scope:a.scope,recipeDigest:a.recipeDigest,seq:target.seq,state:next});b=restoreResidualSnapshot(b,target)
 }
 checkTransition(a,b);return b
}
