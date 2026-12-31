import {workerAuditReceipt,type AuditInput} from './ownerGraphAuditContract'
import {neoAuditTopology} from './ownerGraphAuditNeo'
self.onmessage=async(e:MessageEvent<{requestId:string;input:AuditInput}>)=>{const port=e.ports[0];if(!port)return;const {requestId,input}=e.data;try{port.postMessage({requestId,result:await workerAuditReceipt(input,input.leafIds[0],requestId,neoAuditTopology(input.topology))})}catch{port.postMessage({requestId,blocked:true})}finally{port.close()}}
