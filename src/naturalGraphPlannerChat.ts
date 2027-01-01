import {parseMatrixGraphCommand} from './matrixGraphDraft'
import {parseNaturalGraphRequest} from './naturalGraphPlanner'
import type {MatrixGraphRequest,MatrixGraphResponse} from './naturalGraphPlanner'
export type OwnerMatrixGraphCallback=(command:MatrixGraphRequest,signal:AbortSignal,onStart?:(id:string)=>void)=>Promise<MatrixGraphResponse>
export function matrixRequestOpening(command:MatrixGraphRequest){
 return command.kind==='natural-plan'||command.kind==='natural-help'||command.kind==='natural-site-suggestion'?'I am finding authorized graph references and preparing a review. No graph change is being made.':'Dojo is preparing the scoped graph change. No executable source is being changed.'
}
export async function sendOwnerMatrixRequest(command:MatrixGraphRequest,handler:OwnerMatrixGraphCallback,signal:AbortSignal,report:(reply:string,speaker?:string)=>void){
 const r=await handler(command,signal,id=>report('Observed graph-record worker start · '+id+'. Checking the assigned record proposal.','Neo'))
 if('message' in r){report(r.message,'Dojo');return}
 report((r.created?'Created '+r.created+' planned graph records'+(r.rootIds?' across '+r.rootIds.length+' branches':''):'Updated a planned component record')+' in independently checked Neo proposal '+r.workerId+'. Encrypted owner-local draft revision '+r.revision+' was saved and read back. '+(r.rootIds?'Components '+r.rootIds.join(', '):'Component '+r.id)+'. Graph-record receipt '+r.receiptDigest+'. No source or live release changed.','Dojo')
}

export const parseOwnerMatrixRequest=(text:string)=>parseMatrixGraphCommand(text)??parseNaturalGraphRequest(text)
