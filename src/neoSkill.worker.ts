import {executeSkill} from './neoSkillKernels'
self.onmessage=(event:MessageEvent<{requestId:string;request:unknown}>)=>{
 const port=event.ports[0];if(!port)return
 const {requestId,request}=event.data
 try{port.postMessage({requestId,result:executeSkill(request as never)})}catch{port.postMessage({requestId,blocked:true})}finally{port.close()}
}
