import {runDojoModuleCreation} from '../src/runDojoModuleCreation'
import {openOwnerModuleCreationArchive} from '../src/ownerModuleCreationArchive'
import {gitSourceBlob,digestSource} from '../src/browserSystemSource'
import {parseNewModuleCommand} from '../src/sourceModuleCreation'
import type {SourceModuleGraph} from '../src/sourceModuleGraph'
const out=document.querySelector('output')!,source='export const old=1\n',path='src/components/Existing.ts',revision='a'.repeat(40),tree='b'.repeat(40),owner='fixture-owner',sha=(s:string)=>digestSource('SHA-256',new TextEncoder().encode(s))
document.querySelector('#run')!.addEventListener('click',async()=>{try{
 const blob=await gitSourceBlob(source),beforeSha256=await sha(source)
 const graph:SourceModuleGraph={schema:'ourstudio.source-module-graph.v1',revision,tree,files:[{path,blob,imports:[],unresolved:[],functions:[],syntax:'parsed',regions:[{start:0,end:source.length,kind:'statement',sha256:beforeSha256}],sourceLength:source.length}],edgeCount:0,functionCount:0,regionCount:1,complete:true}
 const ports={snapshot:async()=>({revision,tree,files:[{path,blob}]}),file:async()=>({schema:'ourstudio.protected-source-file.v1' as const,revision,tree,path,blob,text:source})}
 const parsed=parseNewModuleCommand('Create source module: '+JSON.stringify({path:'src/components/Generated.ts',content:'export const generated=2\n',importer:{id:'source-region:'+path+':0',code:"import {generated} from './Generated'\n"+source}}))
 if(parsed?.kind!=='prepare')throw Error('Parser failed')
 let starts=0;const signal=new AbortController().signal
 const result=await runDojoModuleCreation(owner,graph,parsed.intent,()=>true,signal,()=>{starts++},ports)
 const archive=await openOwnerModuleCreationArchive(owner,()=>true);await archive.save(result);const checked=await archive.read(result.candidateDigest);archive.close()
 if(!checked||starts!==2||checked.workers.length!==2)throw Error('Worker/archive verification failed')
 const other=await openOwnerModuleCreationArchive('other-owner',()=>true);if(await other.read(result.candidateDigest))throw Error('Owner isolation failed');other.close()
 sessionStorage.setItem('digest',result.candidateDigest)
 out.textContent='PASS two actual workers and encrypted owner checkpoint '+result.candidateDigest
 }catch(e){out.textContent='FAIL '+String(e)}})
document.querySelector('#read')!.addEventListener('click',async()=>{try{const digest=sessionStorage.getItem('digest')!,a=await openOwnerModuleCreationArchive(owner,()=>true),r=await a.read(digest);a.close();if(!r||r.receipt)throw Error('Wrong archived state');out.textContent='PASS exact draft recovered after reload'}catch(e){out.textContent='FAIL '+String(e)}})
