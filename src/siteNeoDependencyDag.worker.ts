import type {ContrastGpuEvidence} from './foregroundContrastGpu'
import {evaluateSiteNeoLeaf,type SiteNeoInput,type SiteNeoNote,type SiteNeoLeafSnapshot} from './siteNeoDagRecipes'
import type {NeoDagAction} from './neoDependencyDag'
self.onmessage=(event:MessageEvent<{requestId:string;leaf:SiteNeoLeafSnapshot|null;action:NeoDagAction<SiteNeoInput,SiteNeoNote>;compute?:ContrastGpuEvidence}>)=>{const port=event.ports[0];if(!port)return;const {requestId,leaf,action,compute}=event.data;try{port.postMessage({requestId,progress:{phase:'started',nodeId:action.node.id,neoId:action.neoId,executionId:requestId}});port.postMessage({requestId,result:evaluateSiteNeoLeaf(leaf,action,compute)})}catch{port.postMessage({requestId,blocked:true})}finally{port.close()}}
