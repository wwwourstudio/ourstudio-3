import {applyProjectGraphCommand,validateProjectGraphDraft,type ProjectGraphDraft} from './draft'
import type {ProjectGraphIdentity} from './identity'
import type {MatrixGraphCommand} from '../matrixGraphDraft'
type Input={identity:ProjectGraphIdentity;draft:ProjectGraphDraft;command:MatrixGraphCommand;ids:string[]}
self.onmessage=(event:MessageEvent<Input>)=>{try{
 const {identity,draft,command,ids}=event.data
 if(!validateProjectGraphDraft(draft,identity)||!Array.isArray(ids)||ids.length!==200||new Set(ids).size!==200)throw Error('Invalid assigned project graph draft.')
 self.postMessage({kind:'started'})
 let i=0;const result=applyProjectGraphCommand(draft,identity,command,()=>{const id=ids[i++];if(!id)throw Error('Assigned project IDs exhausted.');return id})
 self.postMessage({kind:'proposal',result})
}catch(error){self.postMessage({kind:'error',message:error instanceof Error?error.message:'Project graph worker error'})}}
