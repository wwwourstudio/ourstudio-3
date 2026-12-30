import {lookupSiteEvidence,type SiteEvidenceSnapshot} from './dojoEvidenceQuestion'
self.onmessage=(event:MessageEvent<{requestId:string;question:string;snapshot:SiteEvidenceSnapshot;selection:string[]}>)=>{
 const port=event.ports[0];if(!port)return
 const {requestId,question,snapshot,selection}=event.data
 try{port.postMessage({requestId,result:lookupSiteEvidence(question,snapshot,selection)})}catch{port.postMessage({requestId,blocked:true})}finally{port.close()}
}
