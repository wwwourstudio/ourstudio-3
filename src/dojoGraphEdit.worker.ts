import {proposeDojoGraphEdit,type GraphEditAction} from './dojoGraphEdit'
self.onmessage=async(event:MessageEvent<{requestId:string;action:GraphEditAction}>)=>{
 const port=event.ports[0];if(!port)return
 try{port.postMessage({requestId:event.data.requestId,result:await proposeDojoGraphEdit(event.data.action)})}catch{port.postMessage({requestId:event.data.requestId,blocked:true})}finally{port.close()}
}
