import {applyMatrixCommand,validateMatrixDraft,type MatrixDraft,type MatrixGraphCommand} from './matrixGraphDraft'
type Input={draft:MatrixDraft;command:MatrixGraphCommand;ids:string[]}
self.onmessage=(event:MessageEvent<Input>)=>{try{const {draft,command,ids}=event.data;if(!validateMatrixDraft(draft)||!Array.isArray(ids)||ids.length>200)throw Error('Invalid assigned draft.');self.postMessage({kind:'started'});let i=0;const result=applyMatrixCommand(draft,command,()=>{const id=ids[i++];if(!id)throw Error('Assigned IDs exhausted.');return id});self.postMessage({kind:'proposal',result})}catch(e){self.postMessage({kind:'error',message:e instanceof Error?e.message:'Graph worker error'})}}

