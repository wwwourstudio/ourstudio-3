import React from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {AdminDojoChat} from '../src/components/AdminDojoChat'
import {openOwnerDojoTranscript} from '../src/ownerDojoTranscript'
import {leafCandidateIdentity,type LeafCandidate,type LeafCompileReceipt} from '../src/dojoSourceLeafPlan'
import {digestSource} from '../src/browserSystemSource'
import '../src/index.css'
const sha=(s:string)=>digestSource('SHA-256',new TextEncoder().encode(s)),mode=new URLSearchParams(location.search).get('mode')??'failed',revision='a'.repeat(40),tree='b'.repeat(40),path='src/fixture.ts',before='const first=1',id='source-region:'+path+':0'
const candidate:LeafCandidate={schema:'ourstudio.source-leaf-candidate.v1',revision,tree,edits:[{id,path,blob:'c'.repeat(40),start:0,end:before.length,beforeSha256:await sha(before),replacement:'const first="candidate"'}]}
const receipt:LeafCompileReceipt={schema:'ourstudio.source-leaf-compile.v1',revision,tree,candidateDigest:await sha(leafCandidateIdentity(candidate)),status:mode==='clean'?'clean':'diagnostics',outputDigest:await sha('compiler receipt'),diagnostics:mode==='clean'?[]:[{path,line:1,column:7,code:2362,repair:'review'},{path,line:1,column:10,code:2304,repair:'review'}],total:mode==='clean'?0:2,sourceChanged:false}
const store=await openOwnerDojoTranscript(auth.currentUser!.uid,()=>true);await store.saveCandidate({candidate,before:{[id]:before},...(mode==='pending'?{}:{receipt})});store.close()
createRoot(document.getElementById('root')!).render(<main className="h-dvh w-[320px] bg-panel"><AdminDojoChat embedded ownerGraphUser={auth.currentUser!} getToken={async()=>''} onClose={()=>{}} onInspectSourceLeaf={leaf=>{document.querySelector('#chosen')!.textContent=leaf;return true}}/></main>)
