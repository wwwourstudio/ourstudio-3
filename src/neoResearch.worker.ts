import {retrieveResearch,type ResearchIntent} from './neoResearch'
self.onmessage=async(event:MessageEvent<{requestId:string;intent:ResearchIntent}>)=>{const port=event.ports[0];if(!port)return;const {requestId,intent}=event.data;try{port.postMessage({requestId,result:await retrieveResearch(intent)})}catch{port.postMessage({requestId,blocked:true})}finally{port.close()}}
