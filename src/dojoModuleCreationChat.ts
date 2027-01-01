import type {GraphOperationChatOptions} from './dojoGraphOperationChat'
import type {User} from 'firebase/auth'
import type {SourceModuleGraph} from './sourceModuleGraph'
import {parseModuleOrGraphOperationCommand} from './sourceModuleCreation'
import {runNeoComponentModel} from './runNeoComponentModel'
import {runDojoModuleCreation} from './runDojoModuleCreation'
import {openOwnerModuleCreationArchive} from './ownerModuleCreationArchive'
import {qualifyOwnerModuleCreation} from './ownerSourceCiClient'
export async function executeModuleCreationChat(command:NonNullable<ReturnType<typeof parseModuleOrGraphOperationCommand>>,user:User,graph:SourceModuleGraph|null,current:()=>boolean,signal:AbortSignal,report:(message:string,speaker?:string)=>void,candidateReady=true,options:GraphOperationChatOptions={}){
 if(command.kind==='graph-operation-list'||command.kind==='graph-operation-check'||command.kind==='graph-operation-help'||command.kind==='graph-operation-invalid'||command.kind==='graph-operation-run'||command.kind==='graph-operation-compile-source'||command.kind==='graph-operation-review-assembly'||command.kind==='graph-operation-confirm-assembly'||command.kind==='graph-operation-repair-source'){if((command.kind==='graph-operation-run'||command.kind==='graph-operation-compile-source'||command.kind==='graph-operation-review-assembly'||command.kind==='graph-operation-confirm-assembly'||command.kind==='graph-operation-repair-source')&&!candidateReady)throw Error('Protected source and encrypted owner archive must be ready.');return import('./dojoGraphOperationChat').then(m=>m.executeGraphOperationChat(command,user,graph,current,signal,report,options))}
 if(!candidateReady)throw Error('Protected source and encrypted owner archive must be ready.')
 if(command.kind==='invalid'){report('Use Synthesize component module: with a typed component-model goal and first importer range, Create source module: {"path":"src/components/NewModule.ts","content":"exact TypeScript","importer":{"id":"source-region:...","code":"exact replacement"}} or Compile source module: followed by its reviewed digest.');return}
 if(!current()||signal.aborted)throw Error('Owner session unavailable.')
 const archive=await openOwnerModuleCreationArchive(user.uid,current)
 try{
 if(command.kind==='prepare'||command.kind==='synthesize'){
  if(!graph)throw Error('Audit source code first to load the exact importer graph.')
  const artifact=command.kind==='synthesize'?await runNeoComponentModel(user.uid,graph,command.intent,current,signal,(id,role)=>report('Neo started the assigned '+role+' worker '+id+'.','Neo')):await runDojoModuleCreation(user.uid,graph,command.intent,current,signal,id=>report('Neo started the assigned module artifact worker '+id+'.','Neo'))
  await archive.save(artifact)
  if(current())report((artifact.synthesis?'Neo generated new TypeScript from your typed component goal. Three observed workers and an independent exact-source check verified the candidate.':'I prepared the new module and importer as one exact encrypted candidate. Two observed workers independently verified.')+' No source was published. Review '+artifact.candidate.creation.path+' and the original request, then, if the owner-local module compiler is enabled, send Compile source module: '+artifact.candidateDigest)
 }else{
  const record=await archive.read(command.digest);if(!record)throw Error('Exact reviewed owner-local module candidate unavailable.')
  const graphBoundCheck=record.binding?await import('./graphBoundCompileAdmission').then(m=>m.openGraphBoundCompileAdmission(user.uid,record,graph,current,signal)):null
  try{if(record.receipt){report('This exact candidate already has a saved compiler receipt: '+record.receipt.status+'. No new compile was requested.');return}
  const receipt=await qualifyOwnerModuleCreation(user,record.candidate,command.digest,signal)
  if(!current()||signal.aborted)throw Error('Owner scope changed.')
  await graphBoundCheck?.verify();await archive.save({...record,receipt})
  report(receipt.status==='clean'?'The exact new-module candidate passed the confined TypeScript check. Main and hosting are unchanged; this candidate has no publication capability.':'The new-module candidate has '+receipt.total+' compiler errors. No publication or source change occurred. '+receipt.diagnostics.map(d=>d.path+':'+d.line+' TS'+d.code).join('; '))
 }finally{graphBoundCheck?.close()}
 }
 }finally{archive.close()}
}
