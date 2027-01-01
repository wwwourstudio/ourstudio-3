import type {openProjectGraphStore} from './store'
import type {SavedSiteDescriptor,SiteOperationRequest} from './site-operation-contract'
type Store=Awaited<ReturnType<typeof openProjectGraphStore>>
type Snapshot=Awaited<ReturnType<Store['read']>>
/** Ordinary Admin's existing graph chat handles only explicit typed candidate operations. */
export async function handleProjectSiteOperation(request:Extract<SiteOperationRequest,{kind:'site-operation-invalid'|'site-operation-list'|'site-operation-run'}>,store:Store,selected:SavedSiteDescriptor|undefined,current:()=>boolean,signal:AbortSignal,report:(message:string,speaker?:'Dojo'|'Neo')=>void,onSaved:(value:Snapshot)=>void){
 if(request.kind==='site-operation-invalid'){report('Use Show site graph operations, then Run site graph operation: with the exact typed project, revision, leaf and color. No operation started.');return}
 if(!selected)throw Error('No exact saved site descriptor. Open a verified cloud-owned site.')
 if(request.kind==='site-operation-list'){
  const entries=await store.listSiteOperations(selected,current)
  if(current())report(entries.length?entries.map(({label,...input})=>label+' · '+input.leafId+'\nRun site graph operation: '+JSON.stringify({...input,color:'#RRGGBB'})).join('\n')+'\nReplace #RRGGBB with your desired hex color. Candidate only; no source, website or provider will change.':'No qualified rendered color leaf in the current saved site. No operation started.')
  return
 }
 const saved=await store.runSiteOperation(request.input,selected,current,signal,id=>{if(current())report('Dispatched exact rendered site leaf to Neo · '+id,'Neo')})
 if(current()&&saved.receipt?.kind==='neo-site-color-candidate'){
  onSaved(saved)
  report('Neo verified the exact site color candidate for '+saved.receipt.request.leafId+' ('+saved.receipt.edit.value+'). Candidate receipt '+saved.receipt.receiptDigest+' saved and read back. No website, executable source or provider changed. To apply this exact candidate to the draft, send Adopt site candidate '+saved.receipt.receiptDigest+'. This does not publish.')
 }
}
