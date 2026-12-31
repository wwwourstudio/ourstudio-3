import {workerAuditReceipt,type AuditInput} from './ownerGraphAuditContract'
import {independentlyAuditTopology} from './ownerGraphAuditVerifier'
self.onmessage=async(e:MessageEvent<{requestId:string;input:AuditInput}>)=>{const port=e.ports[0];if(!port)return;const {requestId,input}=e.data;try{port.postMessage({requestId,result:await workerAuditReceipt(input,input.leafIds[1],requestId,independentlyAuditTopology(input.topology))})}catch{port.postMessage({requestId,blocked:true})}finally{port.close()}}
