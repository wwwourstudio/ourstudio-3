import type {GraphCompileResult} from './graphSiteCompiler'
export type StageScope='verified-staging'|'local-qualification-fixture'
export type StageStatus={state:'available',scope:StageScope,projectId:string,revision:string,index:number,planSeal:string,productionAuthorized:false,operations:['build','repair']}
export type StageRequest={projectId:string,revision:string,index:number,planSeal:string,requestId:string,operation:'build'|'repair',leaf:'about-body'|'footer-tagline'|null,explicit:true}
const SHA=/^[a-f0-9]{64}$/
async function digest(x:unknown){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x)))),b=>b.toString(16).padStart(2,'0')).join('')}
export async function discoverPrivateDojoStage(projectId:string,getToken:()=>Promise<string>,scope:StageScope='verified-staging'):Promise<StageStatus|null>{
 const token=await getToken();const res=await fetch('/api/private-dojo/status?projectId='+encodeURIComponent(projectId),{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'same-origin'})
 if(res.status===503||res.status===403||res.status===401)return null
 if(!res.ok)throw Error('Private staging discovery failed.')
 const x=await res.json();if(x?.state!=='available'||x.scope!==scope||x.projectId!==projectId||x.productionAuthorized!==false||!SHA.test(x.revision)||!Number.isSafeInteger(x.index)||!SHA.test(x.planSeal)||JSON.stringify(x.operations)!=='["build","repair"]')throw Error('Private staging evidence does not match this workspace.')
 return x as StageStatus
}
/** No prompt, image, site, plan or foreign project can be submitted. Server must read saved current owner graph. */
export async function executePrivateDojoStage(status:StageStatus,getToken:()=>Promise<string>,operation:'build'|'repair',leaf:'about-body'|'footer-tagline'|null,explicit:boolean):Promise<GraphCompileResult>{
 if(explicit!==true||operation==='build'&&leaf!==null||operation==='repair'&&!leaf)throw Error('Explicit scoped approval required.')
 const basis={projectId:status.projectId,revision:status.revision,index:status.index,planSeal:status.planSeal,operation,leaf,explicit:true as const}
 const request:StageRequest={...basis,requestId:await digest(basis)}
 const token=await getToken();const response=await fetch('/api/private-dojo/execute',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(request),cache:'no-store',credentials:'same-origin'})
 if(!response.ok)throw Error('Private staging execution is unresolved or stale; no result applied.')
 const x=await response.json(),r=x?.receipt
 if(x?.state!=='completed'||x.scope!==status.scope||x.productionAuthorized!==false||!r||r.productionAuthorized!==false||r.independentlyVerified!==true||r.project!==request.projectId||r.revision!==request.revision||r.index!==request.index||r.planSeal!==request.planSeal||r.requestId!==request.requestId||r.operation!==operation||r.leaf!==leaf||!SHA.test(r.receiptHash)||!SHA.test(r.resultHash)||r.axiom!=='c2cbb6109e4cbb66a634839ea9ac7df28638344c'||r.source!=='f17c0129764fd426407f593f61ce966f6f8d9fcf'||r.workerSha!=='b81e610999ca6852f044da6d7955d8febb729e1944fa171801386c0b3d37e81f'||r.verifierSha!=='5e9261f47ad5bdcda57e87c11adc77a1c36f1107cfbe9c63996afec8500bd70d')throw Error('Private staging receipt scope mismatch.')
 const {receiptHash,...evidence}=r;if(await digest(evidence)!==receiptHash||await digest(x.result)!==r.resultHash||x.result?.receipt?.projectId!==request.projectId||x.result?.receipt?.planSeal!==request.planSeal)throw Error('Private staging result verification failed.')
 return x.result as GraphCompileResult
}
