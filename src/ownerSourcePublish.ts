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
