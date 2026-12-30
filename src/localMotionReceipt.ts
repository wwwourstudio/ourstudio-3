import {CAPABILITIES,capability,MOTION} from '../kits/axiom-site-dojo-scoped-companion-v1/capability-catalog.mjs'
/** Browser-side independent local recipe verification. Not remote attestation. */
export const localMotionSha=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('')
const canonical=(x:unknown):string=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
const digest=(v:unknown)=>localMotionSha(canonical(v))
export type LocalMotionRevision={projectId:string;version:number;serializedSite:string;capability?:string}
export async function verifyLocalMotionReceipt(raw:unknown,revision:LocalMotionRevision,pairedOwner:string):Promise<{replayed:boolean}>{
 const {projectId,version,serializedSite}=revision
 const selected=capability(revision.capability??MOTION)
 if(!selected||! /^local-[a-f0-9]{32}$/.test(pairedOwner))throw Error('Unknown local paired capability.')
 const siteDigest=await localMotionSha(serializedSite)
 const x=raw as any,receipt=x?.receipt,graph=x?.graph
 if(!graph||!receipt)throw Error('Missing local receipt.')
 const expectedGraph={schema:'ourstudio.local-motion-graph.v1',ownerId:pairedOwner,projectId,version,siteDigest,nodes:[{id:'project:revision',deps:[],state:'owner-declared',digest:siteDigest},...CAPABILITIES.map(c=>({id:c.node,deps:['project:revision'],state:'qualified-original-local-recipe',recipe:c.recipe,sourceSha:c.sourceSha,workerSha:c.workerSha}))],releaseAuthorized:false}
 const graphDigest=await digest(expectedGraph)
 const manifest={version:'axiom.site.v1',siteId:projectId,sourceRevision:graphDigest,components:CAPABILITIES.map(c=>({page:'home',component:c.node,capabilities:[{id:c.id,kinds:['status','proposal'],inputs:[{name:'graph',kind:'reference',required:true,values:[]}],evidenceKinds:[],availability:'qualified'}]}))}
 const request={version:'axiom.site.v1',requestId:selected.prefix+'-'+graphDigest.slice(0,56),siteId:projectId,sourceRevision:graphDigest,page:'home',component:selected.node,capability:selected.id,kind:'proposal',inputs:{graph:graphDigest},evidence:[]}
 const requestDigest=await digest(request),runtimeVersion='axiom.site-dojo-runtime.offline.v1'
 const dojoId=await digest({version:runtimeVersion,site:projectId,ownerId:pairedOwner,manifestDigest:await digest(manifest)})
 const neoId=await digest({kind:'one-site-assigned-neo-v1',dojoId,siteId:projectId,ownerId:pairedOwner})
 const instanceId=await digest({version:runtimeVersion,dojoId,requestId:request.requestId,requestDigest})
 const expectedReceipt={version:runtimeVersion,checkerId:selected.checker,dojoId,neoId,siteId:projectId,principalId:pairedOwner,sourceRevision:graphDigest,requestId:request.requestId,requestDigest,instanceId,taskKind:selected.taskKind,graphDigest,siteDigest,baseVersion:version,nodeId:selected.node,recipeId:selected.id,sourcePin:selected.sourceSha,workerPin:selected.workerSha,outcome:selected.outcome,resultHash:await digest(selected.expected),renderVerified:false,physicalGPUVerified:false,learnedModel:false,productionAuthorized:false}
 if(x.scope!=='owner-local-operator-only'||x.productionAuthorized!==false||typeof x.replayed!=='boolean'||canonical(graph)!==canonical({...expectedGraph,digest:graphDigest})||canonical(receipt)!==canonical({...expectedReceipt,receiptHash:await digest(expectedReceipt)})||canonical(x.result)!==canonical(selected.expected))throw Error('The local receipt did not match this paired draft.')
 return {replayed:x.replayed===true}
}
