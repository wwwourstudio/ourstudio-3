import {applyMatrixCommand,validateMatrixDraft,verifyBindingDeclarationDelta,type MatrixDraft,type MatrixGraphCommand} from './matrixGraphDraft'
export async function runNeoMatrixGraphDraft(draft:MatrixDraft,command:MatrixGraphCommand,current:()=>boolean,signal:AbortSignal,onStart?:(id:string)=>void){
 if(!current()||signal.aborted||!validateMatrixDraft(draft))throw Error('Graph authoring not admitted.')
 const pinnedDraft=structuredClone(draft),pinnedCommand=structuredClone(command)
 if(pinnedCommand.kind==='declare-bindings'){if(await import('./releaseProtocol').then(m=>m.sha256(JSON.stringify(pinnedDraft)))!==pinnedCommand.graphDigest||!current()||signal.aborted)throw Error('Exact binding graph digest or scope changed. No graph changed.')}
 const ids=Array.from({length:200},()=> 'matrix-draft-'+crypto.randomUUID()),workerId='neo-'+crypto.randomUUID()
 let i=0;const expected=applyMatrixCommand(pinnedDraft,pinnedCommand,()=>ids[i++]);const worker=new Worker(new URL('./neoMatrixGraphDraft.worker.ts',import.meta.url),{type:'module'})
 try{
  let observedStart=false;const proposal=await new Promise<unknown>((resolve,reject)=>{const timer=window.setTimeout(()=>reject(Error('Neo graph proposal timed out.')),10000);const cancel=()=>{clearTimeout(timer);reject(Error('Graph request cancelled.'))};signal.addEventListener('abort',cancel,{once:true});worker.onmessage=e=>{if(e.data?.kind==='started'){if(observedStart){clearTimeout(timer);reject(Error('Duplicate Neo graph worker start.'));return}observedStart=true;if(current()&&!signal.aborted)onStart?.(workerId);return}clearTimeout(timer);signal.removeEventListener('abort',cancel);if(e.data?.kind==='proposal'&&observedStart)resolve(e.data.result);else reject(Error(e.data?.message??'Neo graph proposal failed.'))};worker.onerror=()=>{clearTimeout(timer);signal.removeEventListener('abort',cancel);reject(Error('Neo graph worker failed.'))};worker.postMessage({draft:pinnedDraft,command:pinnedCommand,ids})})
  if(!current()||signal.aborted)throw Error('Graph request is no longer current.')
  if(JSON.stringify(proposal)!==JSON.stringify(expected)||!validateMatrixDraft(expected.draft)||pinnedCommand.kind==='declare-bindings'&&!verifyBindingDeclarationDelta(pinnedDraft,expected.draft,pinnedCommand))throw Error('Independent graph record verification did not agree.')
  const bytes=new TextEncoder().encode(JSON.stringify({workerId,base:pinnedDraft.revision,command:pinnedCommand,result:expected}));const receiptDigest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');return {...expected,workerId,receiptDigest}
 }finally{worker.terminate()}
}

