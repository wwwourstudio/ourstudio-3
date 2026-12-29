// Standalone pure synthetic benchmark. No network, no product/customer data, no persistence.
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {RESIDUAL_SCHEMA,createResidualSnapshot,chooseResidualPacket,applyResidualPacket} from '../src/server/residualCache.ts'
const scope={owner:'synthetic-owner',project:'synthetic-project',branch:'synthetic-main'}
const hash=b=>createHash('sha256').update(b).digest('hex'),recipeDigest=hash('synthetic-versioned-recipe'),N=64,updates=80
const expected=x=>({scope:x.scope,recipeDigest:x.recipeDigest,seq:x.seq,digest:x.digest})
const make=(seq,state)=>createResidualSnapshot({schema:RESIDUAL_SCHEMA,scope,recipeDigest,seq,state})
const results=[]
for(const changed of [1,4,16,64]){
 let values=Object.fromEntries(Array.from({length:N},(_,k)=>['leaf-'+String(k).padStart(2,'0'),{kind:'value',value:{style:k,visible:true,text:'bounded synthetic original'}}]))
 // Actual non-reproducible fixture source remains in every reconstructed snapshot.
 const original=Buffer.from(Array.from({length:256},(_,i)=>i));values.asset={kind:'opaque',mediaType:'application/octet-stream',bytesB64:original.toString('base64'),sha256:hash(original)}
 let a=make(0,values),full=0,adaptive=0,fullGzip=0,adaptiveGzip=0,checkpoints=0
 for(let seq=1;seq<=updates;seq++){
  for(let k=0;k<changed;k++){const id='leaf-'+String((seq+k)%N).padStart(2,'0');values={...values,[id]:{kind:'value',value:{style:seq*1000+k,visible:k%2===0,text:'synthetic change '+seq}}}}
  const b=make(seq,values),packet=chooseResidualPacket(a,b),next=applyResidualPacket(a,packet,expected(a),expected(b));if(next.digest!==b.digest)throw Error('Replay mismatch')
  const fb=Buffer.from(JSON.stringify(b)),pb=Buffer.from(JSON.stringify(packet));full+=fb.length;adaptive+=pb.length;fullGzip+=gzipSync(fb).length;adaptiveGzip+=gzipSync(pb).length;checkpoints+=packet.kind==='snapshot'?1:0;a=next
 }
 results.push({changed,total:N,updates,checkpoints,fullBytes:full,adaptiveBytes:adaptive,reductionPct:100*(1-adaptive/full),fullGzipBytes:fullGzip,adaptiveGzipBytes:adaptiveGzip,gzipReductionPct:100*(1-adaptiveGzip/fullGzip),exactReplay:true})
}
console.log(JSON.stringify({fixture:'synthetic serializer only, 64 typed value leaves + 256-byte opaque exact asset, 80 updates each',results},null,2))
