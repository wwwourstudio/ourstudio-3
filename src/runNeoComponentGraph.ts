import {bindAxiomInstancePair} from './axiomSiteInstance'
import {copyScope} from './localCopyEdit'
import {runNeoDependencyDag,type NeoDagAdapter} from './neoDependencyDag'
import {runDisposableNeoWorker} from './neoWorkerPool'
import {componentGraphPlan,type DojoComponentGraph,type ComponentCodeLeafInput,type ComponentCodeArtifact} from './dojoComponentGraph'
import type {Site} from './builderData'
export type ComponentAgentEvent={speaker:string;message:string}
/** Independent expected-source check from the graph; the worker can only emit
 * its assigned module and cannot choose a path, imports, sibling or raw code. */
function verifyLeaf(input:ComponentCodeLeafInput,artifact:ComponentCodeArtifact){
 const {component,root,leaf}=input,name=leaf.id===root?component:component+leaf.id,child=(id:string)=>id===root?component:component+id
 if(artifact.leafId!==leaf.id||artifact.path!=='src/components/generated/'+component+'/'+name+'.tsx'||typeof artifact.code!=='string'||artifact.code.length>16000)return false
 let expected=''
 for(const id of leaf.children)expected+='import { '+child(id)+' } from "./'+child(id)+'";\n'
 expected+='export function '+name+'() {\n  return (<'+leaf.tag
 for(const [key,value] of Object.entries({className:leaf.className,'aria-label':leaf.ariaLabel,href:leaf.href,type:leaf.tag==='button'?'button':undefined}))if(value)expected+=' '+key+'={'+JSON.stringify(value)+'}'
 if(leaf.tag==='input')expected+=' />'
 else{expected+='>';if(leaf.text!==undefined)expected+='{'+JSON.stringify(leaf.text)+'}';for(const id of leaf.children)expected+='<'+child(id)+' />';expected+='</'+leaf.tag+'>'}
 expected+=');\n}\n'
 return artifact.code===expected
}
export async function runNeoComponentGraph(site:Site,projectId:string,version:number,owner:string|null,graph:DojoComponentGraph,isCurrent:()=>boolean,signal:AbortSignal,sourceRevision?:string,onEvent?:(event:ComponentAgentEvent)=>void){
 const scope=await copyScope(site,projectId,version,owner),pair=await bindAxiomInstancePair('site',owner?'private:'+owner:'guest',projectId)
 const plan={scope:{...scope,dojoInstanceId:pair.dojoInstanceId,siteNeoInstanceId:pair.neoInstanceId},nodes:componentGraphPlan(graph,sourceRevision)}
 const adapter:NeoDagAdapter<ComponentCodeLeafInput,ComponentCodeArtifact>={run:async(action,ctx)=>{
  const requestId=crypto.randomUUID(),result=await runDisposableNeoWorker<ComponentCodeArtifact>({createWorker:()=>{const worker=new Worker(new URL('./neoComponentCode.worker.ts',import.meta.url),{type:'module',name:'Neo component code leaf'});ctx.observeWorkerStart();return worker},requestId,payload:{requestId,input:action.node.input},deadlineMs:ctx.deadlineMs,signal:ctx.signal,errorMessage:'Neo component code leaf unavailable.',extractResult:r=>r.result as ComponentCodeArtifact|undefined})
  return {status:'verified',note:result}
 },verify:(action,result)=>result.status==='verified'&&verifyLeaf(action.node.input,result.note)}
 onEvent?.({speaker:'Dojo',message:'Admitted '+plan.nodes.length+' component code leaves. Only ready dependencies will receive Neo workers.'})
 const report=await runNeoDependencyDag(plan,adapter,{isCurrent,signal,onWorkerStart:(nodeId,neoId)=>onEvent?.({speaker:'Neo '+neoId.slice(-8),message:'Started assigned code leaf '+nodeId+'. No sibling or project-wide write authority.'}),onOutcome:outcome=>onEvent?.({speaker:outcome.status==='verified'||outcome.status==='reused'?'Verifier':'Dojo',message:outcome.nodeId+' · '+outcome.status+(outcome.status==='verified'||outcome.status==='reused'?' · receipt '+outcome.receipt.digest.slice(0,16):' · '+('code' in outcome?outcome.code:'unavailable'))})})
 if(!report.complete||!isCurrent()||signal.aborted)throw Error('A component dependency did not qualify. No files or release changed.')
 const files=report.outcomes.flatMap(o=>o.status==='verified'||o.status==='reused'?[o.receipt.note]:[])
 if(files.length!==graph.leaves.length||new Set(files.map(f=>f.path)).size!==files.length)throw Error('Component source graph incomplete.')
 return {files,report,status:'source-candidate-not-compiled' as const}
}
