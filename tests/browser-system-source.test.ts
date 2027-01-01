import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {gitSourceBlob,readBrowserSourceSnapshot,readBrowserSourceSnapshotAt,readBrowserSourceFile,verifyBrowserSourceCandidate} from '../src/browserSystemSource'
const revision='a'.repeat(40),tree='b'.repeat(40),path='src/components/Example.tsx',text='export function Example(){return <button>Before</button>}\n',request={path,before:'Before',after:'After'}
const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
const blob=createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0${text}`).digest('hex')
const response=(x:unknown)=>new Response(JSON.stringify(x),{headers:{'Content-Type':'application/json'}})
const signal=new AbortController().signal
const fixture=(override?:Record<string,unknown>)=>async(input:RequestInfo|URL,init?:RequestInit)=>{
 const url=new URL(String(input));assert.equal(url.origin,'https://api.github.com');assert.equal(init?.credentials,'omit');assert.equal(init?.redirect,'error');assert.equal(init?.referrerPolicy,'no-referrer');assert.equal(new Headers(init?.headers).get('Authorization'),null);assert.equal(init?.method,undefined)
 const suffix=url.pathname.replace('/repos/wwwourstudio/ourstudio-3','')
 if(suffix==='/git/ref/heads/main')return response({ref:'refs/heads/main',object:{type:'commit',sha:revision}})
 if(suffix==='/git/commits/'+revision)return response({sha:revision,tree:{sha:tree}})
 if(suffix==='/git/trees/'+tree)return response({sha:tree,truncated:false,tree:[{type:'blob',mode:'100644',path,sha:blob,size:Buffer.byteLength(text)},{type:'blob',mode:'120000',path:'src/components/Symlink.tsx',sha:blob,size:4},{type:'blob',mode:'100644',path:'src/private.ts',sha:blob,size:8}],...override})
 if(suffix==='/git/blobs/'+blob)return response({sha:blob,size:Buffer.byteLength(text),encoding:'base64',content:Buffer.from(text).toString('base64'),...override})
 throw Error('Unexpected URL '+url)
}
test('public immutable read binds canonical main commit, tree, component and exact Git blob without credentials',async()=>{
 const s=await readBrowserSourceSnapshot(signal,fixture() as typeof fetch);assert.deepEqual(s,{revision,tree,files:[{path,blob}]});const f=await readBrowserSourceFile(s,path,signal,fixture() as typeof fetch);assert.equal(f.text,text);assert.equal(await gitSourceBlob(text),blob)
 await assert.rejects(readBrowserSourceSnapshot(signal,fixture({truncated:true}) as typeof fetch),/tree unavailable/)
 await assert.rejects(readBrowserSourceFile(s,'src/components/Symlink.tsx',signal,fixture() as typeof fetch),/not in the pinned/)
 await assert.rejects(readBrowserSourceFile(s,path,signal,fixture({content:Buffer.from(text.replace('Before','Broken')).toString('base64')}) as typeof fetch),/digest mismatch/)
 const duplicate=fixture({content:'***'}) as typeof fetch;await assert.rejects(readBrowserSourceFile(s,path,signal,duplicate),/encoding/)
})
test('independent verifier rejects forged Neo digest, changed unrelated code and unsafe/ambiguous labels',async()=>{
 const s=await readBrowserSourceSnapshot(signal,fixture() as typeof fetch),f=await readBrowserSourceFile(s,path,signal,fixture() as typeof fetch),candidate=text.replace('Before','After'),worker='neo-source-00000000-0000-4000-8000-000000000000',r={candidate,beforeSha256:sha(text),candidateSha256:sha(candidate)}
 const receipt=await verifyBrowserSourceCandidate(f,request,r,worker);assert.equal(receipt.status,'candidate-verified-not-compiled');assert.equal(receipt.candidate,candidate)
 await assert.rejects(verifyBrowserSourceCandidate(f,request,{...r,candidate:'malicious'},worker),/verification failed/)
 await assert.rejects(verifyBrowserSourceCandidate(f,{...request,after:'<script>'},r,worker),/static label/)
 await assert.rejects(verifyBrowserSourceCandidate(f,request,{...r,candidateSha256:'0'.repeat(64)},worker),/verification failed/)
 await assert.rejects(verifyBrowserSourceCandidate({...f,text:text+text},request,r,worker),/invalid/)
})

test('modular inventory above the obsolete 1000-file browser cap remains exact and bounded',async()=>{
 const large=Array.from({length:1200},(_,i)=>({type:'blob',mode:'100644',path:'src/modules/Module'+i+'.ts',sha:blob,size:Buffer.byteLength(text)}))
 const exact={type:'blob',mode:'100644',path,sha:blob,size:Buffer.byteLength(text)}
 const fetcher=fixture({tree:[...large,exact]}) as typeof fetch
 const snapshot=await readBrowserSourceSnapshot(signal,fetcher)
 assert.equal(snapshot.files.length,1201);assert.equal((await readBrowserSourceFile(snapshot,path,signal,fixture() as typeof fetch)).text,text)
 assert.deepEqual(await readBrowserSourceSnapshotAt(revision,tree,signal,fetcher),snapshot)
 await assert.rejects(readBrowserSourceSnapshotAt(revision,'c'.repeat(40),signal,fetcher),/do not match/)
 await assert.rejects(readBrowserSourceSnapshot(signal,fixture({tree:[...large,exact,exact]}) as typeof fetch),/Duplicate source paths/)
 const over=Array.from({length:1501},(_,i)=>({...exact,path:'src/modules/Module'+i+'.ts'}))
 await assert.rejects(readBrowserSourceSnapshot(signal,fixture({tree:over}) as typeof fetch),/bounded module limit/)
})
