import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,readFileSync,realpathSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import {createLocalCiReservationStore,localOwnerCiApp,recentOwnerCandidatePointers,independentlyReadRecentCandidates} from '../src/server/localOwnerCi'
import type {PrivateDocument} from '../src/server/firebasePrivateAdmin'
import type {OwnerCiRun} from '../src/server/githubOwnerCi'
const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
const owner='fixture-owner',base='a'.repeat(40),pointer=(i:number)=>({base,requestId:sha('request'+i)})
const row=(i:number,uid=owner):PrivateDocument=>({...pointer(i),ownerKey:sha(uid),candidateBranch:true,state:'accepted-not-confirmed',label:{before:'Never retained',after:'Never retained'}})
const key=(i:number)=>'local-owner-ci/sourceCiJobs/'+pointer(i).requestId
const run=(i:number):OwnerCiRun=>({schema:'ourstudio.owner-ci-run.v1',...pointer(i),recipe:'account-history-label',candidateBranch:true,state:'candidate-branch-verified',runId:100+i,url:'https://github.com/wwwourstudio/ourstudio-3/actions/runs/'+(100+i),branch:'dojo/source-'+pointer(i).requestId.slice(0,32),commit:'b'.repeat(40)})
test('owner reservation enumeration newest ten only; independent status never dispatches nor accepts mismatched/unconfirmed result',async()=>{
 const value:Record<string,PrivateDocument>={};for(let i=0;i<12;i++)value[key(i)]=row(i);value[key(12)]=row(12,'foreign');value[key(13)]={...row(13),candidateBranch:false}
 const pointers=recentOwnerCandidatePointers(value,owner);assert.deepEqual(pointers,Array.from({length:10},(_,i)=>pointer(11-i)));assert(!JSON.stringify(pointers).includes('Never retained'))
 let count=0;const result=await independentlyReadRecentCandidates(pointers,async(b,id)=>{count++;if(id===pointer(11).requestId)return run(11);if(id===pointer(10).requestId)return {...run(10),state:'running'};if(id===pointer(9).requestId)return run(2);throw Error('provider unavailable')},()=>true)
 assert.equal(count,10);assert.deepEqual(result,[run(11)])
 count=0;await independentlyReadRecentCandidates(pointers,async()=>{count++;return null},()=>count<1);assert.equal(count,1)
})
test('actual loopback read-only recent endpoint uses owner role before/after, preserves reservation bytes, refuses POST and foreign',async t=>{
 const d=realpathSync(mkdtempSync(join(tmpdir(),'ourstudio-candidate-history-')));const local=createLocalCiReservationStore(d);t.after(()=>{local.close();rmSync(d,{recursive:true,force:true})})
 await local.store.transaction(async tx=>{tx.create(key(1),row(1));tx.create(key(2),row(2));tx.create(key(3),row(3,'foreign'))})
 const state=join(d,'source-ci-jobs.json'),before=readFileSync(state,'utf8')
 let reads=0,auths=0,dispatches=0
 const ownerCi={async base(){return base},async dispatch(){dispatches++;return null},async status(b:string,id:string){reads++;return id===pointer(1).requestId?run(1):id===pointer(2).requestId?run(2):null}}
 const authority={mode:'runtime' as const,dedicatedAdminUid:owner,readPlatformEvidence:async()=>[],ownerCi,async authenticate(token:string){auths++;return token==='owner'?{uid:owner,verified:true,platformAdmin:true}:token==='foreign'?{uid:'foreign',verified:true,platformAdmin:true}:null}}
 const free=createServer();await new Promise<void>(r=>free.listen(0,'127.0.0.1',r));const port=(free.address() as {port:number}).port;await new Promise<void>(r=>free.close(()=>r()))
 const app=localOwnerCiApp(authority,port,async current=>independentlyReadRecentCandidates(await local.recentCandidatePointers(owner),(b,id)=>ownerCi.status(b,id),current))
 const server=app.listen(port,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));t.after(()=>new Promise<void>(r=>server.close(()=>r())))
 const url='http://127.0.0.1:'+port+'/api/admin/source-ci/recent',request=(token='owner',method='GET',origin='https://ourstudio.world')=>fetch(url,{method,headers:{origin,authorization:'Bearer '+token}})
 assert.equal((await request('foreign')).status,403);assert.equal((await request('owner','POST')).status,403);assert.equal((await request('owner','GET','https://evil.test')).status,403);assert.equal(reads,0)
 const res=await request();assert.equal(res.status,200);assert.deepEqual(await res.json(),{schema:'ourstudio.owner-ci-recent.v1',runs:[run(2),run(1)]});assert.equal(reads,2);assert(auths>=3);assert.equal((await request()).status,429);assert.equal(reads,2);assert.equal(dispatches,0);assert.equal(readFileSync(state,'utf8'),before)
})
