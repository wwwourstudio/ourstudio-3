import {inspectPublicSkillRepo} from './neoSkillDiscovery'
self.onmessage=async(event:MessageEvent<{requestId:string;repository:string}>)=>{
 const port=event.ports[0];if(!port)return
 const {requestId,repository}=event.data
 try{port.postMessage({requestId,result:await inspectPublicSkillRepo(repository)})}catch{port.postMessage({requestId,blocked:true})}finally{port.close()}
}
