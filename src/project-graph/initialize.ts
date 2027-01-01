import type {Site} from '../builderData'
import type {openProjectGraphStore} from './store'
import {projectBlueprintCommand} from './blueprint'
type Store=Awaited<ReturnType<typeof openProjectGraphStore>>
type Snapshot=Awaited<ReturnType<Store['read']>>
/** First graph access: one real Neo worker and one CAS save, only with a
 * verified active owner/store. Existing graph revisions are never changed. */
export async function initializeProjectBaseline(store:Store,value:Snapshot,site:Site|undefined,current:()=>boolean,onStart:(id:string)=>void){
 if(!site||value.draft.revision!==0||value.draft.records.length)return {value,initialized:false}
 if(!current()||document.visibilityState!=='visible')throw Error('Active project changed or is hidden. Reopen its graph.')
 const controller=new AbortController(),command=projectBlueprintCommand(value.draft,site)
 const abort=()=>{if(document.visibilityState!=='visible')controller.abort()}
 document.addEventListener('visibilitychange',abort)
 try{
  await store.apply(0,command,controller.signal,id=>{if(!current())throw Error('Active project changed.');onStart(id)})
  const saved=await store.read()
  if(!current())throw Error('Active project changed. Reopen its graph.')
  return {value:saved,initialized:true}
 }finally{document.removeEventListener('visibilitychange',abort)}
}
