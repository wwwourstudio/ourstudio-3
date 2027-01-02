import {useEffect,useState,useRef} from 'react'
import type {AxiomInstancePair} from '../axiomSiteInstance'
import {sha256} from '../releaseProtocol'
import {demoSkillRequest,SKILL_NOTES} from '../neoSkillRegistry'
import {runDojoSkillGraph,discoverDojoSkill} from '../neoSkillClient'
import {loadSkillStudyQueue,saveSkillStudyQueue,startSkillJob,completeSkillJob,addSkillReference,importSkillReferences,type SkillStudyQueue} from '../neoSkillStudyQueue'
export function NeoSkillLibraryPanel({pair}:{pair:AxiomInstancePair}){
 const [queue,setQueue]=useState<SkillStudyQueue|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[reference,setReference]=useState('')
 const revision=useRef(0),glslRequest=useRef(0),glslIndex=useRef<import('../glslStudyIndex').GlslStudyIndex|null>(null)
 const [glslGroups,setGlslGroups]=useState<{id:string;label:string;count:number;pages:number}[]>([]),[glslGroup,setGlslGroup]=useState(''),[glslPage,setGlslPage]=useState(0),[glslRows,setGlslRows]=useState<import('../glslStudyIndex').IndexedGlslStudy[]>([]),[glslPlan,setGlslPlan]=useState<import('../glslStudyIndex').GlslStudyReadPlan|null>(null),[glslStatus,setGlslStatus]=useState(''),[glslBusy,setGlslBusy]=useState(false)
 useEffect(()=>{
  const token=++revision.current;glslRequest.current++;glslIndex.current=null;setGlslGroups([]);setGlslGroup('');setGlslPage(0);setGlslRows([]);setGlslPlan(null);setGlslStatus('');setGlslBusy(false);setQueue(null);setBusy(false);setMessage('')
  sha256(JSON.stringify([pair.ownerScope,pair.subjectId])).then(scope=>loadSkillStudyQueue(scope,localStorage)).then(value=>{if(token===revision.current)setQueue(value)}).catch(()=>{if(token===revision.current)setMessage('Local skill library could not be restored.')})
  return ()=>{revision.current++;glslRequest.current++}
 },[pair.ownerScope,pair.subjectId])
 const persist=(q:SkillStudyQueue,token:number)=>{saveSkillStudyQueue(q,localStorage);if(token===revision.current)setQueue(q)}
 const action=async(fn:(token:number)=>Promise<void>)=>{if(!queue||busy)return;const token=revision.current;setBusy(true);setMessage('');try{await fn(token)}catch(error){if(token===revision.current)setMessage(error instanceof Error?error.message:'Skill work unavailable.')}finally{if(token===revision.current)setBusy(false)}}
 const run=()=>action(async token=>{
  if(!queue)return
  const jobs=queue.jobs.filter(j=>j.state==='queued-numeric'&&j.primitiveId),requests=jobs.map(j=>demoSkillRequest(j.primitiveId!))
  if(!jobs.length)return
  let current=queue
  for(const j of jobs)current=startSkillJob(current,j.id)
  persist(current,token)
  try{
   const result=await runDojoSkillGraph(requests,queue.scopeDigest)
   for(const [i,j] of jobs.entries()){const outcome=result.outcomes[i];current=await completeSkillJob(current,j.id,outcome.status==='fulfilled'?outcome.value:null);persist(current,token)}
  }catch(error){for(const j of jobs)if(current.jobs.find(x=>x.id===j.id)?.state==='running-numeric')current=await completeSkillJob(current,j.id,null);persist(current,token);throw error}
 })
 const add=(raw=reference)=>action(async token=>{
  if(!queue)return
  const url=new URL(raw.trim())
  if(url.protocol!=='https:'||url.username||url.password||url.port||url.search||url.hash)throw Error('Enter a public HTTPS reference.')
  if(url.hostname==='github.com'&&url.pathname.split('/').filter(Boolean).length===2){
   const note=await discoverDojoSkill(url.pathname.replace(/^\/|\/$/g,''))
   persist(await addSkillReference(queue,note),token)
  }else if(url.hostname==='tympanus.net'&&url.pathname.startsWith('/codrops/')){
   const id=await sha256(url.href)
   persist(await importSkillReferences(queue,[{cardId:id,title:url.pathname.split('/').filter(Boolean).at(-1)!.slice(0,180),tutorialUrl:url.href}]),token)
  }else throw Error('This version accepts a Codrops tutorial link or public GitHub repository root.')
  if(token===revision.current){setReference('');setMessage('Reference retained; executable reconstruction is pending.')}
 })
 const showCurated=pair.subjectId==='system:ourstudio'&&pair.ownerScope.startsWith('private:')
 const glslCurrent=(ownerToken:number,requestToken:number)=>showCurated&&revision.current===ownerToken&&glslRequest.current===requestToken
 const openGlslCatalog=async()=>{if(!showCurated)return;const ownerToken=revision.current,requestToken=++glslRequest.current;setGlslBusy(true);setGlslStatus('');try{const {loadBundledGlslStudyIndex}=await import('../glslStudyPageReader'),index=await loadBundledGlslStudyIndex();if(!glslCurrent(ownerToken,requestToken))return;glslIndex.current=index;setGlslGroups(index.listGlslStudyCollections(pair));setGlslStatus('1,000 exact reference studies. Choose a collection.')}catch{if(glslCurrent(ownerToken,requestToken))setGlslStatus('Verified GLSL catalog unavailable. No source loaded.')}finally{if(glslCurrent(ownerToken,requestToken))setGlslBusy(false)}}
 const readGlslPage=async(group:string,page:number)=>{const index=glslIndex.current;if(!showCurated||!index)return;const ownerToken=revision.current,requestToken=++glslRequest.current;setGlslGroup(group);setGlslPage(page);setGlslRows([]);setGlslPlan(null);setGlslStatus('');if(!group)return;setGlslBusy(true);try{const rows=await index.readGlslStudyPage(pair,group,page*25);if(glslCurrent(ownerToken,requestToken)){setGlslRows(rows);setGlslStatus(rows.length+' indexed studies on this page.')}}catch{if(glslCurrent(ownerToken,requestToken))setGlslStatus('This metadata page could not be verified.')}finally{if(glslCurrent(ownerToken,requestToken))setGlslBusy(false)}}
 const selectGlsl=async(id:string)=>{const index=glslIndex.current;if(!showCurated||!index||!glslGroup)return;const ownerToken=revision.current,requestToken=++glslRequest.current;setGlslBusy(true);setGlslPlan(null);setGlslStatus('');try{const plan=await index.selectGlslStudy(pair,glslGroup,glslPage*25,id);if(glslCurrent(ownerToken,requestToken)){setGlslPlan(plan);setGlslStatus('Exact reference selected. Source and rights review pending.')}}catch{if(glslCurrent(ownerToken,requestToken))setGlslStatus('Exact study reference could not be verified.')}finally{if(glslCurrent(ownerToken,requestToken))setGlslBusy(false)}}
 const glslSelectedGroup=glslGroups.find(g=>g.id===glslGroup)
 const glslIndexed=queue?.jobs.some(j=>j.note?.repository.toLowerCase()==='gokayfem/glsl-studies')??false
 const verified=queue?.jobs.filter(j=>j.state==='numeric-verified').length??0
 return <details className="border-t border-line px-4 py-2 text-xs text-muted">
  <summary className="cursor-pointer font-medium text-white">Dojo tutorial library · {queue?.jobs.length??0} studies · {verified} verified primitives</summary>
  <p className="mt-2">Numeric proofs are reusable. Tutorial reconstruction and rendering require separate checks.</p>
  <div className="mt-2 flex flex-wrap items-center gap-2">
   <button type="button" disabled={busy||!queue?.jobs.some(j=>j.state==='queued-numeric')} onClick={run} className="rounded border border-line px-2 py-1 text-white disabled:opacity-50">Verify original primitives</button>
   <label className="rounded border border-line px-2 py-1">Import reference manifest
   <input type="file" accept=".json,application/json" disabled={!queue||busy} className="sr-only" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void action(async token=>{if(!queue)return;if(file.size>1_000_000)throw Error('Manifest exceeds 1 MB.');persist(await importSkillReferences(queue,JSON.parse(await file.text())),token)})}}/></label>
   <input type="url" value={reference} onChange={e=>setReference(e.target.value)} placeholder="Public tutorial or repository URL" aria-label="Tutorial reference URL" className="min-w-0 grow rounded border border-line bg-panel px-2 py-1 text-white"/>
   <button type="button" onClick={()=>void add()} disabled={busy||!queue||!reference.trim()} className="rounded border border-line px-2 py-1 text-white disabled:opacity-50">Add reference</button>
  </div>
  {showCurated&&<section aria-label="Curated shader tutorial library" className="mt-3 space-y-2 rounded-lg border border-line p-3">
   <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-medium text-white">GLSL Studies</h3><span>GLSL · WebGL2 · Reference only</span></div>
   <p>Animated shader studies and showcases by Gökay Aydoğan. Explore the gallery for research and original reconstruction; external shaders have not been executed or qualified by Neo.</p>
   <p>MIT license · Copyright © 2026 Gökay Aydoğan</p>
   <div className="flex flex-wrap items-center gap-3"><a className="text-white underline" href="https://gokayfem.github.io/glsl-studies/" target="_blank" rel="noreferrer">Browse gallery</a><a className="text-white underline" href="https://github.com/gokayfem/glsl-studies/tree/main" target="_blank" rel="noreferrer">Repository</a><a className="text-white underline" href="https://github.com/gokayfem/glsl-studies/blob/main/LICENSE" target="_blank" rel="noreferrer">License</a><button type="button" disabled={busy||!queue||glslIndexed} onClick={()=>void add('https://github.com/gokayfem/glsl-studies')} className="rounded border border-line px-2 py-1 text-white disabled:opacity-50">{glslIndexed?'Revision indexed':'Index reference'}</button></div>
   <div className="space-y-2 border-t border-line pt-2">
    {!glslGroups.length?<button type="button" onClick={()=>void openGlslCatalog()} disabled={glslBusy} className="rounded border border-line px-2 py-1 text-white disabled:opacity-50">Browse 1,000 studies</button>:<>
     <label className="block">Collection<select aria-label="GLSL collection" disabled={glslBusy} value={glslGroup} onChange={e=>void readGlslPage(e.target.value,0)} className="mt-1 w-full rounded border border-line bg-panel p-2 text-white"><option value="">Choose collection</option><optgroup label="Original studies">{glslGroups.filter(g=>g.id.startsWith('original:')).map(g=><option key={g.id} value={g.id}>{g.label} · {g.count}</option>)}</optgroup><optgroup label="Adapted showcases">{glslGroups.filter(g=>g.id.startsWith('showcase:')).map(g=><option key={g.id} value={g.id}>{g.label} · {g.count}</option>)}</optgroup></select></label>
     {glslSelectedGroup&&<><div className="flex items-center justify-between gap-2"><button type="button" disabled={glslBusy||glslPage===0} onClick={()=>void readGlslPage(glslGroup,glslPage-1)} className="rounded border border-line px-2 py-1 disabled:opacity-40">Previous</button><span>Page {glslPage+1} of {glslSelectedGroup.pages}</span><button type="button" disabled={glslBusy||glslPage+1>=glslSelectedGroup.pages} onClick={()=>void readGlslPage(glslGroup,glslPage+1)} className="rounded border border-line px-2 py-1 disabled:opacity-40">Next</button></div><ul aria-label="Indexed GLSL studies" className="max-h-56 space-y-1 overflow-y-auto">{glslRows.map(row=><li key={row.id}><button type="button" disabled={glslBusy} aria-pressed={glslPlan?.study.id===row.id} onClick={()=>void selectGlsl(row.id)} className="w-full rounded px-2 py-1 text-left text-white hover:bg-white/5">{row.title}</button></li>)}</ul></>}
     {glslPlan&&<details className="rounded border border-line p-2"><summary className="cursor-pointer text-white">{glslPlan.study.title} · Reference selected</summary><p className="mt-1 break-all">{glslPlan.study.id}</p><p className="break-all">Source: {glslPlan.study.path}</p><p className="break-all">Revision: {glslPlan.revision}</p><p className="break-all">Git blob: {glslPlan.study.blob}</p><p>Rights review and renderer qualification pending. {glslPlan.study.runtime==='multipass-review'?'Separate multipass support required.':''}</p><p className="mt-1 break-all">Dojo: Select GLSL study {glslPlan.study.id} page {glslPage+1}</p></details>}
    </>}
    <p role="status">{glslBusy?'Reading verified metadata…':glslStatus}</p>
   </div>
  </section>}
  <p role="status" className="mt-2">{busy?'Neo working…':message}</p>
  <ul className="mt-2 max-h-52 space-y-2 overflow-y-auto">
   {queue?.jobs.map(j=><li key={j.id}><a href={j.reference} target="_blank" rel="noreferrer" className="text-white underline">{j.title}</a> · {j.state.replaceAll('-',' ')}{j.receipt&&j.primitiveId&&<p>{SKILL_NOTES[j.primitiveId]} · receipt {j.receipt.receiptHash.slice(0,12)}</p>}</li>)}
  </ul>
 </details>
}
