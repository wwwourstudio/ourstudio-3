import type {Digest,Meta,Original} from './types'
const enc=new TextEncoder()
export const bytesFromHex=(s:string)=>Uint8Array.from(s.match(/../g)??[],x=>parseInt(x,16))
export const toHex=(s:Uint8Array)=>Array.from(s,x=>x.toString(16).padStart(2,'0')).join('')
const u64=(n:number)=>{const b=new Uint8Array(8);new DataView(b.buffer).setBigUint64(0,BigInt(n));return b}
export class HashFields{
 private parts:Uint8Array[]=[];private length=0
 constructor(tag:string){this.text(tag)}
 bytes(b:Uint8Array){this.parts.push(u64(b.length),b);this.length+=8+b.length}
 text(s:string){this.bytes(enc.encode(s))}
 number(n:number){this.bytes(u64(n))}
 digest(s:Digest){this.bytes(bytesFromHex(s))}
 async finish(){const b=new Uint8Array(this.length);let at=0;for(const p of this.parts){b.set(p,at);at+=p.length}return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256',b)))}
}
export async function ownerDigest(uid:string){return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(uid))))}
export async function scopeDigest(owner:Digest,project:string){const h=new HashFields('ourstudio.chat-rollup.scope.v1');h.digest(owner);h.text(project);h.text('protected');return h.finish()}
export async function originalDigest(o:Original){const h=new HashFields('ourstudio.chat-rollup.original.v1');h.digest(o.scope);h.number(o.ordinal);h.text(o.id);h.text(o.actor);h.text(o.request);h.text(o.reply);h.number(o.requirements.length);o.requirements.forEach(x=>h.text(x));return h.finish()}
export async function archiveDigest(scope:Digest,revision:Digest,records:readonly Meta[]){const h=new HashFields('ourstudio.chat-rollup.archive.v1');h.digest(scope);h.digest(revision);h.number(records.length);for(const r of records){h.number(r.ordinal);h.text(r.id);h.digest(r.scope);h.digest(r.originalDigest);h.text(r.outcome);h.digest(r.revision);h.text(r.revisionRef);if(r.run){h.text('run');h.text(r.run.id);h.text(r.run.phase);h.digest(r.run.revision)}else h.text('no-run');h.number(r.evidence.length);for(const e of r.evidence){h.text(e.id);h.digest(e.digest);h.digest(e.scope);h.digest(e.revision);h.text(e.kind)}}return h.finish()}
