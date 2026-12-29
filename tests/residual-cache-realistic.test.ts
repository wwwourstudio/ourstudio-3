import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {RESIDUAL_SCHEMA,createResidualSnapshot,chooseResidualPacket,applyResidualPacket,restoreResidualSnapshot,type Snapshot,type Packet,type ResidualState,type ExpectedSnapshot,type Scope} from '../src/server/residualCache.ts'
const scope={owner:'synthetic-studio',project:'synthetic-clinic',branch:'draft-main'}
const H=(s:string|Buffer)=>createHash('sha256').update(s).digest('hex'),recipe=H('fixture-builder-graph-recipe-1')
const expected=(x:Snapshot):ExpectedSnapshot=>({scope:x.scope,recipeDigest:x.recipeDigest,seq:x.seq,digest:x.digest})
const make=(seq:number,state:ResidualState,o=scope,r=recipe)=>createResidualSnapshot({schema:RESIDUAL_SCHEMA,scope:o,recipeDigest:r,seq,state})
const opaque=(b:Buffer,mediaType:string)=>({kind:'opaque' as const,mediaType,bytesB64:b.toString('base64'),sha256:H(b)})
// All synthetic. No real clinic/client record, API query, generated media, or model output.
const originalPng=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jBn8AAAAASUVORK5CYII=','base64')
const apiBytes=Buffer.from('{"synthetic":true,"available":"2027-01-08T16:00:00Z","source":"fixture-only"}\n','utf8')
function project():ResidualState{
 const s:ResidualState={
  'site.root':{kind:'value',value:{name:'Synthetic Clinic',pages:['home','contact','about'],draft:true}},
  'brand.palette':{kind:'value',value:{background:'#111111',text:'#F7F7F7',accent:'#777777'}},
  'brand.typography':{kind:'value',value:{heading:'Fixture display',body:'Fixture body',scale:1.15}},
  'header.navigation':{kind:'value',value:{shared:true,links:[{label:'Home',target:'home'},{label:'Contact',target:'contact'}]}},
  'page.home.sections':{kind:'value',value:['header','hero','services','footer']},
  'page.home.hero.copy':{kind:'value',value:{headline:'Synthetic care site',body:'Illustrative placeholder, not a real medical provider.'}},
  'page.home.hero.style':{kind:'value',value:{mobile:{columns:1,gap:16},tablet:{columns:2,gap:24},desktop:{columns:2,gap:32},opacity:0.85}},
  'page.contact.booking':{kind:'value',value:{capability:'booking-preview',required:['date','name'],provider:'unconfigured',verified:false}},
  'footer.contact':{kind:'value',value:{email:null,phone:null,confirmed:false}},
  'responsive.receipt':{kind:'value',value:{verified:false,widths:[320,390,768,1024,1440],reason:'synthetic only'}},
  'asset.original-image':opaque(originalPng,'image/png'),
  'service.external-response':opaque(apiBytes,'application/json')
 }
 for(let i=0;i<20;i++)s['page.home.service-'+i]={kind:'value',value:{title:'Synthetic service '+i,description:'An illustrative editable content leaf only; no real service or price.',columns:1}}
 return s
}
function same(a:Snapshot,b:Snapshot){assert.equal(a.digest,b.digest);assert.equal(JSON.stringify(a),JSON.stringify(b))}
test('realistic serialized typed site fixture: 70 events, exact recovery checkpoint at 64, actual opaque source stays byte-for-byte',()=>{
 let a=make(0,project());const genesis=a,packets:Packet[]=[],versions:Snapshot[]=[a];let deltaCount=0,checkpoints=0
 for(let i=1;i<=70;i++){
  const next:ResidualState={...a.state,'page.home.hero.copy':{kind:'value' as const,value:{headline:'Synthetic edit '+i,body:'Fixture owner edit '+i}}}
  if(i%4===0)next['brand.palette']={kind:'value',value:{background:'#111111',text:'#F7F7F7',accent:i%8===0?'#999999':'#777777'}}
  const b=make(i,next),packet=chooseResidualPacket(a,b);packets.push(packet);versions.push(b);deltaCount+=packet.kind==='delta'?1:0;checkpoints+=packet.kind==='snapshot'?1:0
  // Exact wire JSON parse, then independently held target and base receipt.
  const parsed=JSON.parse(JSON.stringify(packet)),readBack=applyResidualPacket(JSON.parse(JSON.stringify(a)),parsed,expected(a),expected(b));same(readBack,b);a=readBack
 }
 assert(deltaCount>60);assert.equal(checkpoints,1);assert.equal(packets[63].kind,'snapshot')
 const lostAt61=versions[61],checkpoint=packets[63];assert(checkpoint.kind==='snapshot');assert.throws(()=>applyResidualPacket(lostAt61,checkpoint,expected(lostAt61),expected(versions[64])))
 const recovered=restoreResidualSnapshot(JSON.parse(JSON.stringify(checkpoint.snapshot)),expected(versions[64]));same(recovered,versions[64]);let tail=recovered
 for(let i=65;i<=70;i++)tail=applyResidualPacket(tail,JSON.parse(JSON.stringify(packets[i-1])),expected(versions[i-1]),expected(versions[i]));same(tail,a)
 assert.equal(Buffer.from((a.state['asset.original-image'] as any).bytesB64,'base64').compare(originalPng),0);assert.equal(Buffer.from((a.state['service.external-response'] as any).bytesB64,'base64').compare(apiBytes),0)
 assert.equal((genesis.state['page.home.hero.copy'] as any).value.headline,'Synthetic care site');assert.equal((genesis.state['footer.contact'] as any).value.confirmed,false)
 // No token, secrets, production receipt or actual provider activation constructed.
 assert.equal((a.state['page.contact.booking'] as any).value.verified,false)
})
test('serialized fixture does not replay stale packets, cross branch or owner, trust packet self-reported checkpoint, or lose exact asset/API output',()=>{
 const a=make(0,project()),next:ResidualState={...a.state,'header.navigation':{kind:'value' as const,value:{shared:true,links:[{label:'Home',target:'home'},{label:'Book',target:'contact'}]}}},b=make(1,next),p=chooseResidualPacket(a,b);assert(p.kind==='delta')
 const c=make(1,next,{...scope,branch:'other-draft'});const foreign=JSON.parse(JSON.stringify(p));foreign.scope=c.scope;assert.throws(()=>applyResidualPacket(a,foreign,expected(a),expected(b)))
 const wrongOwner=make(1,next,{...scope,owner:'different-owner'});assert.throws(()=>restoreResidualSnapshot(wrongOwner,expected(b)))
 const wrongProject=make(1,next,{...scope,project:'different-project'});assert.throws(()=>restoreResidualSnapshot(wrongProject,expected(b)))
 const first=applyResidualPacket(a,JSON.parse(JSON.stringify(p)),expected(a),expected(b));same(first,b);assert.throws(()=>applyResidualPacket(first,p,expected(first),expected(b)))
 const bTamper=JSON.parse(JSON.stringify(b));bTamper.state['service.external-response'].bytesB64=Buffer.from('altered fixture response').toString('base64');assert.throws(()=>restoreResidualSnapshot(bTamper,expected(b)))
 // Even if an untrusted sender recomputes its own consistent hashes, independent target identity cannot be substituted.
 const rewritten={...next,'service.external-response':opaque(Buffer.from('rewritten synthetic response'),'application/json')},forged=make(1,rewritten);assert.throws(()=>restoreResidualSnapshot(forged,expected(b)));assert.throws(()=>applyResidualPacket(a,chooseResidualPacket(a,forged),expected(a),expected(b)))
 const missing:ResidualState={...next};delete missing['asset.original-image'];const incomplete=make(1,missing);assert.throws(()=>chooseResidualPacket(a,incomplete));assert.throws(()=>applyResidualPacket(a,{schema:RESIDUAL_SCHEMA,scope,kind:'snapshot',baseDigest:a.digest,snapshot:incomplete},expected(a),expected(incomplete)))
 same(a,make(0,project()))
})
test('malformed accessor and noncanonical packet array cannot invoke property getter or accept an executable object',()=>{
 let invoked=0;const accessor=[1];Object.defineProperty(accessor,0,{enumerable:true,get(){invoked++;return 1}});assert.throws(()=>make(0,{x:{kind:'value',value:accessor}}));assert.equal(invoked,0)
 const a=make(0,project()),n={...a.state,'page.home.hero.copy':{kind:'value' as const,value:'synthetic edit'}},b=make(1,n),p=chooseResidualPacket(a,b);assert(p.kind==='delta');const malicious=p.edits.slice();Object.defineProperty(malicious,0,{enumerable:true,get(){invoked++;return p.edits[0]}});assert.throws(()=>applyResidualPacket(a,{...p,edits:malicious},expected(a),expected(b)));assert.equal(invoked,0)
})
