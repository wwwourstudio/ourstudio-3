import {bytesFromHex} from './digests'
import {operations,outcomes,phases,evidenceKinds,type Request,validRequest} from './types'
class Wire{
 private chunks:Uint8Array[]=[];private length=0
 bytes(v:Uint8Array){this.chunks.push(v);this.length+=v.length;if(this.length>9*1024*1024)throw Error('Chat rollup exceeds native wire budget.')}
 byte(n:number){this.bytes(Uint8Array.of(n))}
 number(n:number){const v=new Uint8Array(4);new DataView(v.buffer).setUint32(0,n);this.bytes(v)}
 text(s:string){const v=new TextEncoder().encode(s);this.number(v.length);this.bytes(v)}
 digest(s:string){this.bytes(bytesFromHex(s))}
 finish(){const out=new Uint8Array(this.length);let at=0;for(const c of this.chunks){out.set(c,at);at+=c.length}return out}
}
export function encodeNativeRollup(req:Request){
 if(!validRequest(req))throw Error('Chat rollup request refused.')
 const w=new Wire();w.bytes(new TextEncoder().encode('OSCR1'));w.byte(operations.indexOf(req.operation));w.digest(req.ownerDigest);w.text(req.project);w.digest(req.archiveRevision);w.digest(req.archiveDigest);w.number(req.expectedRecords);w.number(req.page);w.digest(req.indexDigest??'0'.repeat(64))
 for(const r of req.records){w.number(r.ordinal);w.text(r.id);w.digest(r.scope);w.digest(r.originalDigest);w.byte(outcomes.indexOf(r.outcome));w.digest(r.revision);w.text(r.revisionRef);w.byte(r.run?1:0);if(r.run){w.text(r.run.id);w.byte(phases.indexOf(r.run.phase));w.digest(r.run.revision)}w.number(r.evidence.length);for(const e of r.evidence){w.text(e.id);w.digest(e.digest);w.digest(e.scope);w.digest(e.revision);w.byte(evidenceKinds.indexOf(e.kind))}}
 w.number(req.originals.length);for(const o of req.originals){w.number(o.ordinal);w.text(o.id);w.digest(o.scope);w.text(o.actor);w.text(o.request);w.text(o.reply);w.number(o.requirements.length);o.requirements.forEach(x=>w.text(x));}return w.finish()
}
