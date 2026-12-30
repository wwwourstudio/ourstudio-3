import {normalizeTutorialReference} from './neoTutorialReference'
self.onmessage=async(e:MessageEvent<{requestId:string;url:string}>)=>{const port=e.ports[0];if(!port)return;try{port.postMessage({requestId:e.data.requestId,result:await normalizeTutorialReference(e.data.url)})}catch{port.postMessage({requestId:e.data.requestId,blocked:true})}finally{port.close()}}
