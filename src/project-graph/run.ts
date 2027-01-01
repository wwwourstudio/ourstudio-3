import {applyProjectGraphCommand,validateProjectGraphDraft,projectGraphNodeId,type ProjectGraphDraft} from './draft'
import {assertProjectGraphAccess,type ProjectGraphAccess} from './identity'
import type {MatrixGraphCommand} from '../matrixGraphDraft'
import {sha256} from '../releaseProtocol'
export async function runNeoProjectGraphDraft(access:ProjectGraphAccess,draft:ProjectGraphDraft,command:MatrixGraphCommand,signal:AbortSignal,onStart?:(id:string)=>void){
 assertProjectGraphAccess(access)
 const {identity}=access;if(signal.aborted||!validateProjectGraphDraft(draft,identity))throw Error('Project graph worker request denied.')
 const pinned=structuredClone(draft),request=structuredClone(command),ids=Array.from({length:200},()=>projectGraphNodeId(identity)),workerId='neo-'+crypto.randomUUID();let i=0
 const expected=applyProjectGraphCommand(pinned,identity,request,()=>ids[i++])
 const worker=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'})
 try{
  let observed=false
  const proposal=await new Promise<unknown>((resolve,reject)=>{
   let done=false
   const finish=(error?:Error,result?:unknown)=>{if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',abort);if(error)reject(error);else resolve(result)}
   const abort=()=>finish(Error('Project graph request cancelled.'))
   const timer=window.setTimeout(()=>finish(Error('Project graph worker timed out.')),10000)
   signal.addEventListener('abort',abort,{once:true})
   worker.onmessage=e=>{if(e.data?.kind==='started'){if(observed){finish(Error('Duplicate project graph worker start.'));return}observed=true;try{assertProjectGraphAccess(access);if(signal.aborted)throw Error('Project graph request cancelled.');onStart?.(workerId)}catch(error){finish(error instanceof Error?error:Error('Project graph scope changed.'))}return}
    if(e.data?.kind==='proposal'&&observed)finish(undefined,e.data.result);else finish(Error(e.data?.message??'Project graph worker failed.'))
   }
   worker.onerror=()=>finish(Error('Project graph worker failed.'))
   worker.postMessage({identity,draft:pinned,command:request,ids})
   if(signal.aborted)abort()
  })
  assertProjectGraphAccess(access)
  if(signal.aborted||JSON.stringify(proposal)!==JSON.stringify(expected)||!validateProjectGraphDraft(expected.draft,identity))throw Error('Independent project graph worker verification failed.')
  const receiptDigest=await sha256(JSON.stringify({scope:identity.scopeDigest,workerId,base:pinned.revision,command:request,result:expected}))
  assertProjectGraphAccess(access);if(signal.aborted)throw Error('Project graph request cancelled.')
  return {...expected,workerId,receiptDigest}
 }finally{worker.terminate()}
}
