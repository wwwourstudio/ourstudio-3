/** Bounded dispatcher intended solely for an existing Dojo foreground action. Not a security/auth grant. */
import type {BrowserAxiomRequest} from './runtime'
export type ScopedBrowserDojoTask={nodeId:string;request:BrowserAxiomRequest}
export async function runBrowserDojoTasks(tasks:readonly ScopedBrowserDojoTask[],options:{deviceConsent:boolean;preferGpu:boolean;isCurrent:()=>boolean}){
 if(!options.deviceConsent||document.visibilityState!=='visible'||!options.isCurrent()||!navigator.userActivation?.isActive)throw Error('Explicit foreground device permission required');
 if(!Array.isArray(tasks)||tasks.length<1||tasks.length>4||tasks.some(t=>!t||!/^[-a-zA-Z0-9_:]{1,100}$/.test(t.nodeId))||new Set(tasks.map(t=>t.nodeId)).size!==tasks.length)throw Error('Bounded distinct Dojo task nodes required');
 const {installBrowserAxiom}=await import('./runtime');const model=await installBrowserAxiom(options.preferGpu);
 try{const receipts=[];for(const task of tasks){if(!options.isCurrent()||document.visibilityState!=='visible')throw Error('Task scope changed');const result=await model.dispatch(task.request);if(!options.isCurrent()||document.visibilityState!=='visible')throw Error('Task scope changed');receipts.push({nodeId:task.nodeId,result,authority:'proposal-only' as const,productionAuthorized:false as const})}return receipts}finally{model.close()}
}
