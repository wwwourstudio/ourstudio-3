import {bindSourceLabelRequest,type SourceLabelRequest} from './dojoSourceLabelRequest'
import {applyScopedSourceChange,type SourceFile} from './protectedSystemProject'
const encode=new TextEncoder()
async function sha(text:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encode.encode(text)))).map(n=>n.toString(16).padStart(2,'0')).join('')}
self.onmessage=async(event:MessageEvent<{requestId:string;file:SourceFile;request:SourceLabelRequest}>)=>{
 const port=event.ports[0];if(!port)return
 const {requestId,file,request}=event.data
 try{const change=bindSourceLabelRequest(file,request),candidate=change?applyScopedSourceChange(file.text,change):null;if(candidate===null)throw Error('Exact static label required.');port.postMessage({requestId,result:{candidate,beforeSha256:await sha(file.text),candidateSha256:await sha(candidate)}})}catch{port.postMessage({requestId,blocked:true})}finally{port.close()}
}
