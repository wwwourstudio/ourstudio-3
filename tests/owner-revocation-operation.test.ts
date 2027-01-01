import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createServer} from 'node:net'
import {localOwnerCiApp} from '../src/server/localOwnerCi'
import {createOwnerRevocationPort,OwnerAuthDecisionError,verifySelfLookupAccount} from '../src/server/ownerRevocationPort'
import type {DecodedIdToken} from 'firebase-admin/auth'
import {OWNER_REVOCATION_TARGET,OWNER_REVOCATION_INPUT,OWNER_REVOCATION_OPERATION,readOwnerRevocationReceipt,sealOwnerRevocationReceipt,type OwnerRevocationRequest} from '../src/ownerRevocationContract'
import {runGraphBoundOwnerRevocation} from '../src/runGraphBoundOwnerRevocation'
import {parseGraphOperationRequest,graphOperationFor} from '../src/graphOperationCatalog'
import {admitGraphExecutionClosure} from '../src/graphExecutionAdmission'
import {EMPTY_MATRIX_DRAFT,validateMatrixDraft} from '../src/matrixGraphDraft'
import {MATRIX_SEED} from '../src/matrixGraphSeed'
import {OWNER_REVOCATION_POLICY_ROOT,ownerRevocationPolicyRows,ownerRevocationPolicyContract} from '../src/graphs/owner-revocation-policy'
const owner='fixture-owner',project='fixture-project',intent={schema:OWNER_REVOCATION_INPUT},challenge={schema:'ourstudio.owner-revocation-request.v1',challenge:'a'.repeat(64)} as const
const auth=(uid=owner):DecodedIdToken=>({uid,aud:project,iss:'https://securetoken.google.com/'+project,email_verified:true,platformAdmin:true,auth_time:100,sub:uid,iat:100,exp:200,firebase:{identities:{},sign_in_provider:'custom'}} as DecodedIdToken)
test('current lookup distinguishes revoked, denied, and missing authority without trusting client claims',()=>{
 const lookup={users:[{localId:owner,validSince:'100',emailVerified:true,disabled:false,customAttributes:'{"platformAdmin":true}'}]}
 assert.doesNotThrow(()=>verifySelfLookupAccount(lookup,owner,100))
 assert.throws(()=>verifySelfLookupAccount(lookup,owner,99),(e:unknown)=>e instanceof OwnerAuthDecisionError&&e.decision==='revoked')
 assert.throws(()=>verifySelfLookupAccount({...lookup,users:[{...lookup.users[0],disabled:true}]},owner,100),(e:unknown)=>e instanceof OwnerAuthDecisionError&&e.decision==='denied')
 assert.throws(()=>verifySelfLookupAccount({...lookup,users:[{...lookup.users[0],validSince:''}]},owner,100),/unavailable/)
 assert.throws(()=>verifySelfLookupAccount({users:[]},owner,100),/unavailable/)
})
async function fixture(fn:()=>Promise<DecodedIdToken>,enabled=true){
 const free=createServer();await new Promise<void>(r=>free.listen(0,'127.0.0.1',r));const port=(free.address() as {port:number}).port;await new Promise<void>(r=>free.close(()=>r()))
 let checks=0,dispatches=0
 const revocation=createOwnerRevocationPort({ownerUid:owner,projectId:project,async verifyIdToken(token,revoked){assert.equal(token,'fixture-token');assert.equal(revoked,true);checks++;return fn()}})
 const authority={mode:'fixture' as const,dedicatedAdminUid:owner,readPlatformEvidence:async()=>[],authenticate:async()=>null,ownerCi:{base:async()=>null,dispatch:async()=>{dispatches++;return null},status:async()=>null}}
 const app=localOwnerCiApp(authority,port,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,enabled?revocation:undefined)
 const server=app.listen(port,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r))
 const request=(body:unknown=challenge,origin='https://ourstudio.world',method='POST',token='fixture-token')=>fetch('http://127.0.0.1:'+port+'/api/admin/source-ci/revocation',{method,headers:{origin,Authorization:'Bearer '+token,'Content-Type':'application/json'},...(method==='POST'?{body:JSON.stringify(body)}:{})})
 return {request,checks:()=>checks,dispatches:()=>dispatches,close:()=>new Promise<void>(r=>server.close(()=>r()))}
}
test('actual loopback typed route default-off and rejects forged owner fields / origin / method',async()=>{
 const disabled=await fixture(async()=>auth(),false)
 try{assert.equal((await disabled.request()).status,403);assert.equal(disabled.checks(),0)}finally{await disabled.close()}
 const f=await fixture(async()=>auth())
 try{assert.equal((await f.request({...challenge,owner,revoked:false})).status,400);assert.equal((await f.request(challenge,'https://foreign.invalid')).status,403);assert.equal((await f.request(challenge,'https://ourstudio.world','GET')).status,403);assert.equal((await f.request(challenge,'https://ourstudio.world','POST','')).status,401);assert.equal(f.checks(),0);assert.equal(f.dispatches(),0)}finally{await f.close()}
})
test('actual atomic graph request uses two fresh authenticated provider reads and independently verifies exact scoped receipt',async()=>{
 const f=await fixture(async()=>auth())
 try{
  const result=await runGraphBoundOwnerRevocation(intent,{owner,current:()=>true,signal:new AbortController().signal,readDraft:async()=>EMPTY_MATRIX_DRAFT,check:async input=>{const r=await f.request(input);assert.equal(r.status,200);return r.json()}})
  assert.equal(result.providerReceipt.providerChecks,2);assert.equal(result.providerReceipt.authorityGranted,false);assert.equal(result.matrixRevision,0);assert.equal(result.project,'system:ourstudio');assert.equal(result.compileAuthorized,false);assert.equal(f.checks(),2);assert.equal(f.dispatches(),0)
  const actual={schema:'ourstudio.owner-revocation-request.v1',challenge:result.providerReceipt.challenge} as OwnerRevocationRequest
  assert(await readOwnerRevocationReceipt(owner,actual,result.providerReceipt));assert.equal(await readOwnerRevocationReceipt(owner,challenge,result.providerReceipt),null);assert.equal(await readOwnerRevocationReceipt('foreign',actual,result.providerReceipt),null);assert.equal(await readOwnerRevocationReceipt(owner,actual,{...result.providerReceipt,authorityGranted:true}),null);assert.equal(await readOwnerRevocationReceipt(owner,actual,result.providerReceipt,result.providerReceipt.expiresAt),null)
 }finally{await f.close()}
})
test('actual HTTP route refuses foreign role, revoked and unavailable, including revocation between provider reads',async()=>{
 const cases=[{fn:async()=>auth('foreign'),status:403,state:'denied',checks:1},{fn:async()=>{throw new OwnerAuthDecisionError('revoked')},status:403,state:'revoked',checks:1},{fn:async()=>{throw Error('network unavailable')},status:503,state:'unavailable',checks:1}]
 let count=0;cases.push({fn:async()=>{if(++count===1)return auth();throw new OwnerAuthDecisionError('revoked')},status:403,state:'revoked',checks:2})
 for(const c of cases){const f=await fixture(c.fn);try{const r=await f.request();assert.equal(r.status,c.status);assert.deepEqual(await r.json(),{status:c.state});assert.equal(f.checks(),c.checks);assert.equal(f.dispatches(),0)}finally{await f.close()}}
})
test('canonical design-635 is still atomic and seven-layer policy graph remains planned; stale Matrix rejects receipt',async()=>{
 const by=new Map(MATRIX_SEED.map(r=>[r[0],r]));assert.deepEqual(by.get(OWNER_REVOCATION_TARGET)?.[3],[]);assert(by.get('design-630')?.[3].includes(OWNER_REVOCATION_POLICY_ROOT));assert(validateMatrixDraft(EMPTY_MATRIX_DRAFT));assert.equal(ownerRevocationPolicyRows.length,46)
 let terminals=0;function walk(id:string,depth:number){assert(ownerRevocationPolicyContract(id));const row=by.get(id)!;if(!row[3].length){terminals++;assert.equal(depth,7);assert.equal(graphOperationFor(id),undefined)}for(const child of row[3])walk(child,depth+1)}walk(OWNER_REVOCATION_POLICY_ROOT,0);assert.equal(terminals,15)
 const a=admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,OWNER_REVOCATION_TARGET,new Map([[OWNER_REVOCATION_TARGET,intent]]));assert(a.admitted);assert.equal(a.operations[0].id,OWNER_REVOCATION_OPERATION);assert.equal(admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,OWNER_REVOCATION_TARGET,new Map()).admitted,false)
 assert.deepEqual(parseGraphOperationRequest('fix design-635 [unbound-leaf]'),{kind:'graph-operation-run',leaf:OWNER_REVOCATION_TARGET,input:intent})
 let revision=0;await assert.rejects(runGraphBoundOwnerRevocation(intent,{owner,current:()=>true,signal:new AbortController().signal,readDraft:async()=>({...EMPTY_MATRIX_DRAFT,revision}),check:async req=>{revision++;return sealOwnerRevocationReceipt(owner,req,Date.now())}}),/revision changed/)
})
