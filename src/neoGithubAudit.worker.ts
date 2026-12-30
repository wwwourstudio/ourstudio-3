import {snapshotGithub,inspectGithubCI,type AuditTask} from './neoGithubAudit'
self.onmessage=async(e:MessageEvent<{requestId:string;task:AuditTask}>)=>{
 const port=e.ports[0];if(!port)return
 try{const {requestId,task}=e.data;const result=task.kind==='snapshot'?await snapshotGithub(task.intent):await inspectGithubCI(task.intent,task.pin);port.postMessage({requestId,result})}
 catch{port.postMessage({requestId:e.data?.requestId,blocked:true})}
}
