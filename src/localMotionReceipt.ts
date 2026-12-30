/** Browser-side independent local recipe verification. Not remote attestation. */
export const localMotionSha=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('')
const canonical=(x:unknown):string=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
export type LocalMotionRevision={projectId:string;version:number;serializedSite:string}
export async function verifyLocalMotionReceipt(raw:unknown,revision:LocalMotionRevision):Promise<{replayed:boolean}>{
 const {projectId,version,serializedSite}=revision
 const sha=localMotionSha
 const siteDigest=await sha(serializedSite)
 const x=raw as any,receipt=x?.receipt,graph=x?.graph
   if(!graph||!receipt)throw Error('Missing local receipt.')
   const {digest:graphDigest,...graphBody}=graph,{receiptHash,...body}=receipt
   const exactResults=[{progress:1,phase:'after',gain:0,shift:-12,mask:0},{progress:1,phase:'after',gain:1,shift:0,mask:0},{progress:.5,phase:'center',gain:1,shift:0,mask:0},{progress:.5,phase:'center',gain:1,shift:0,mask:0},{progress:0,phase:'before',gain:0,shift:12,mask:0},{progress:0,phase:'before',gain:1,shift:0,mask:0}]
   if(receipt.sourceRevision!==graphDigest||receipt.requestId!=='motion-'+graphDigest.slice(0,56)||receipt.nodeId!=='motion:hero-decoration'||receipt.recipeId!=='ourstudio-original-hero-motion-v1'||receipt.sourcePin!=='1820ba6076fbced51219de429920b4bb03b48b8ed5743fc722d9669359b3d557'||receipt.workerPin!=='16f460f65c8555595b7b4eaa87bfb8208d6e9a1dc0132df3746c0e2fe963e555'||! /^[a-f0-9]{64}$/.test(receipt.neoId)||graph.schema!=='ourstudio.local-motion-graph.v1'||! /^local-[a-f0-9]{32}$/.test(graph.ownerId)||x.scope!=='owner-local-operator-only'||x.productionAuthorized!==false||graph.projectId!==projectId||graph.version!==version||graph.siteDigest!==siteDigest||graph.releaseAuthorized!==false||graphDigest!==await sha(canonical(graphBody))||receipt.siteId!==projectId||receipt.principalId!==graph.ownerId||receipt.graphDigest!==graphDigest||receipt.siteDigest!==siteDigest||receipt.baseVersion!==version||receipt.taskKind!=='ourstudio-scoped-project-motion-v1'||receipt.outcome!=='project_motion_verified'||receipt.productionAuthorized!==false||receipt.physicalGPUVerified!==false||receipt.renderVerified!==false||receiptHash!==await sha(canonical(body))||receipt.resultHash!==await sha(canonical(x.result))||canonical(x.result)!==canonical(exactResults))throw Error('The local receipt did not match this draft.')
 return {replayed:x.replayed===true}
}
