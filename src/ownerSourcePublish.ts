import {SYSTEM_PROJECT_REPO,gitHash} from './protectedSystemProject.ts'
export type OwnerSourcePublishRequest={base:string;requestId:string;runId:number;branch:string;commit:string;explicit:true}
export const ownerSourcePublishWorkflow='publish-owner-source.yml'
export function validOwnerSourcePublishRequest(x:unknown):x is OwnerSourcePublishRequest{
 if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!=='base,branch,commit,explicit,requestId,runId')return false
 const r=x as OwnerSourcePublishRequest
 return r.explicit===true&&gitHash(r.base)&&gitHash(r.commit)&&r.base!==r.commit&&typeof r.requestId==='string'&&/^[a-f0-9]{64}$/.test(r.requestId)&&r.branch==='dojo/source-'+r.requestId.slice(0,32)&&Number.isSafeInteger(r.runId)&&r.runId>0
}
export function ownerSourcePublishIdentity(r:OwnerSourcePublishRequest){
 if(!validOwnerSourcePublishRequest(r))throw Error('Exact explicit source publication required.')
 return JSON.stringify([SYSTEM_PROJECT_REPO,'publish-exact-candidate',r.base,r.requestId,r.runId,r.branch,r.commit])
}
export type OwnerSourcePublishRun={schema:'ourstudio.owner-source-publish.v1';publishId:string;request:OwnerSourcePublishRequest;state:'reserved'|'accepted-not-confirmed'|'unknown'|'queued'|'running'|'checks-failed'|'main-verified';runId?:number;url?:string}

export async function sourcePublishId(r:OwnerSourcePublishRequest){const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ownerSourcePublishIdentity(r)));return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')}
export async function readExactSourcePublish(raw:unknown,r:OwnerSourcePublishRequest):Promise<OwnerSourcePublishRun|null>{
 if(!raw||typeof raw!=='object'||!validOwnerSourcePublishRequest(r))return null;const x=raw as OwnerSourcePublishRun
 if(x.schema!=='ourstudio.owner-source-publish.v1'||!validOwnerSourcePublishRequest(x.request)||ownerSourcePublishIdentity(x.request)!==ownerSourcePublishIdentity(r)||x.publishId!==await sourcePublishId(r)||!['reserved','accepted-not-confirmed','unknown','queued','running','checks-failed','main-verified'].includes(x.state))return null
 const proved=['queued','running','checks-failed','main-verified'].includes(x.state)||x.state==='unknown'&&x.runId!==undefined;if(proved?(!Number.isSafeInteger(x.runId)||Number(x.runId)<=0||x.url!=='https://github.com/wwwourstudio/ourstudio-3/actions/runs/'+x.runId):x.runId!==undefined||x.url!==undefined)return null;return x
}
