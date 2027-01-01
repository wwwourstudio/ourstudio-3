import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {AdminDojoCandidateEvidence} from '../src/components/AdminDojoCandidateEvidence'
import {CandidateSourceDiagnosticViewer} from '../src/components/CandidateSourceDiagnosticViewer'
import {auth} from '../src/firebase'
import {gitSourceBlob} from '../src/browserSystemSource'
import {sha256} from '../src/releaseProtocol'
import {leafCandidateIdentity,type LeafCandidate} from '../src/dojoSourceLeafPlan'
import type {CandidateDiagnosticSelection} from '../src/sourceCandidateDiagnostic'
const path='src/components/Fixture.tsx',revision='a'.repeat(40),tree='b'.repeat(40),text='export function Example(){\n return 1\n}\n',before='return 1',start=text.indexOf(before)
function Fixture(){
 const [value,setValue]=useState<CandidateDiagnosticSelection|null>(null),[active,setActive]=useState<CandidateDiagnosticSelection|null>(null)
 useEffect(()=>{void (async()=>{
  const candidate:LeafCandidate={schema:'ourstudio.source-leaf-candidate.v2',repository:'wwwourstudio/ourstudio-3',ownerScope:await sha256('fixture-owner'),revision,tree,edits:[{id:'source-region:'+path+':'+start,path,blob:await gitSourceBlob(text),start,end:start+before.length,beforeSha256:await sha256(before),replacement:'return missingSymbol'}]}
  setValue({candidate,index:0,receipt:{schema:'ourstudio.source-leaf-compile.v1',revision,tree,candidateDigest:await sha256(leafCandidateIdentity(candidate)),status:'diagnostics',outputDigest:'c'.repeat(64),total:1,sourceChanged:false,diagnostics:[{path,line:2,column:9,code:2304,repair:'review'}]}})
 })()},[])
 if(!value)return null
 return <><AdminDojoCandidateEvidence leafCandidate={value.candidate} leafCompile={value.receipt} leafBefore={{[value.candidate.edits[0].id]:before}} archivedCandidate onInspectSourceLeaf={(id,diagnostic)=>{if(id!=='source-module:'+path||!diagnostic)return false;setActive(diagnostic);return true}}/>{active&&<CandidateSourceDiagnosticViewer user={auth.currentUser!} selection={active}/>}</>
}
createRoot(document.getElementById('root')!).render(<Fixture/>)
