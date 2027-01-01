// A leaf adapter for the existing disposable Neo worker host, not a new
// learned model or arbitrary execution engine. Code is data; never eval it.
const enc=new TextEncoder()
async function sha(text:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(text))),n=>n.toString(16).padStart(2,'0')).join('')}
self.onmessage=async(event:MessageEvent<{requestId:string;id:string;before:string;replacement:string;beforeSha256:string}>)=>{
 const port=event.ports[0];if(!port)return
 const {requestId,id,before,replacement,beforeSha256}=event.data
 try{if(typeof replacement!=='string'||replacement.length>16000||await sha(before)!==beforeSha256)throw Error();port.postMessage({requestId,progress:{phase:'started',id}});port.postMessage({requestId,result:{id,code:replacement,beforeSha256,afterSha256:await sha(replacement)}})}catch{port.postMessage({requestId,blocked:true})}finally{port.close()}
}
