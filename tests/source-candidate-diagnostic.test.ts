import test from 'node:test'
import assert from 'node:assert/strict'
import {readCandidateDiagnostic,type CandidateDiagnosticSelection} from '../src/sourceCandidateDiagnostic'
import {leafCandidateIdentity,type LeafCandidate} from '../src/dojoSourceLeafPlan'
import {sha256} from '../src/releaseProtocol'
import {gitSourceBlob} from '../src/browserSystemSource'

test('candidate diagnostic reconstructs exact historical source, never substitutes current main',async()=>{
 const owner='verified-owner',revision='a'.repeat(40),tree='b'.repeat(40),path='src/components/Fixture.tsx'
 const text='export function Example(){\n return 1\n}\n',before='return 1',start=text.indexOf(before),replacement='return missingSymbol',blob=await gitSourceBlob(text)
 const candidate:LeafCandidate={schema:'ourstudio.source-leaf-candidate.v2',repository:'wwwourstudio/ourstudio-3',ownerScope:await sha256(owner),revision,tree,edits:[{id:'source-region:'+path+':'+start,path,blob,start,end:start+before.length,beforeSha256:await sha256(before),replacement}]}
 const selected:CandidateDiagnosticSelection={candidate,index:0,receipt:{schema:'ourstudio.source-leaf-compile.v1',revision,tree,candidateDigest:await sha256(leafCandidateIdentity(candidate)),status:'diagnostics',outputDigest:'c'.repeat(64),total:1,sourceChanged:false,diagnostics:[{path,line:2,column:9,code:2304,repair:'review'}]}}
 const calls:string[]=[],fetcher=async(input:RequestInfo|URL,init?:RequestInit)=>{
  const url=new URL(String(input)),suffix=url.pathname.replace('/repos/wwwourstudio/ourstudio-3','')
  assert.equal(url.origin,'https://api.github.com');assert.equal(init?.credentials,'omit');assert.equal(new Headers(init?.headers).get('Authorization'),null);calls.push(suffix)
  const response=(v:unknown)=>new Response(JSON.stringify(v))
  if(suffix==='/git/commits/'+revision)return response({sha:revision,tree:{sha:tree}})
  if(suffix==='/git/trees/'+tree)return response({sha:tree,truncated:false,tree:[{path,type:'blob',mode:'100644',sha:blob,size:Buffer.byteLength(text)},...Array.from({length:1200},(_,i)=>({path:'src/modules/File'+i+'.ts',type:'blob',mode:'100644',sha:blob,size:Buffer.byteLength(text)}))]})
  if(suffix==='/git/blobs/'+blob)return response({sha:blob,size:Buffer.byteLength(text),encoding:'base64',content:Buffer.from(text).toString('base64')})
  throw Error('Unexpected source request')
 }
 const signal=new AbortController().signal
 const result=await readCandidateDiagnostic(owner,selected,signal,fetcher as typeof fetch)
 assert.equal(result.lines.find(r=>r.number===2)?.text,' return missingSymbol')
 assert.equal(result.line,2);assert.equal(result.column,9);assert.equal(result.code,2304);assert.equal(result.revision,revision)
 assert.deepEqual(calls,['/git/commits/'+revision,'/git/trees/'+tree,'/git/blobs/'+blob])
 await assert.rejects(readCandidateDiagnostic('other-owner',selected,signal,fetcher as typeof fetch),/receipt is unavailable/)
 await assert.rejects(readCandidateDiagnostic(owner,{...selected,receipt:{...selected.receipt,candidateDigest:'d'.repeat(64)}},signal,fetcher as typeof fetch),/receipt is unavailable/)
 await assert.rejects(readCandidateDiagnostic(owner,{...selected,receipt:{...selected.receipt,diagnostics:[{...selected.receipt.diagnostics[0],line:100}]}},signal,fetcher as typeof fetch),/position/)
 assert(!calls.includes('/git/ref/heads/main'))
})
