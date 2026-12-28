import type { User } from 'firebase/auth'
import { auth } from './firebase'
import type { GithubRepoMetadata } from './server/githubRepositoryRoutes'
export type { GithubRepoMetadata }
const base='/api/github-connection'
const validId=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x)
async function ownerRequest(user:User,path:string,init:RequestInit={}){
  if(auth.currentUser?.uid!==user.uid)throw new Error('Account changed. Reopen the project.')
  const token=await user.getIdToken()
  if(auth.currentUser?.uid!==user.uid)throw new Error('Account changed. Reopen the project.')
  const response=await fetch(base+path,{...init,headers:{...init.headers,Authorization:'Bearer '+token},cache:'no-store'})
  const data=await response.json().catch(()=>null)
  if(auth.currentUser?.uid!==user.uid)throw new Error('Account changed. Reopen the project.')
  if(!response.ok||!data)throw new Error(typeof data?.error==='string'?data.error:'Repository authorization unavailable.')
  return data
}
export async function githubConnectionStatus():Promise<'available'|'unavailable'>{
  try {
    const response=await fetch(base+'/status',{cache:'no-store'})
    const data=await response.json()
    return response.ok&&data.status==='available'&&data.scope==='metadata:read'?'available':'unavailable'
  }catch{return 'unavailable'}
}
export async function listGitHubRepos(user:User,projectId:string):Promise<GithubRepoMetadata[]>{
  if(!validId(projectId))throw new Error('Invalid project identity.')
  const data=await ownerRequest(user,'/repos/'+encodeURIComponent(projectId))
  if(data.scope!=='metadata:read'||!Array.isArray(data.repositories))throw new Error('Unverified repository metadata.')
  return data.repositories
}
export async function selectGitHubRepo(user:User,projectId:string,installationId:number,repositoryId:number):Promise<{repository:GithubRepoMetadata;attestation:string}>{
  if(!validId(projectId)||!Number.isSafeInteger(installationId)||installationId<=0||!Number.isSafeInteger(repositoryId)||repositoryId<=0)throw new Error('Invalid repository identity.')
  const data=await ownerRequest(user,'/select',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({projectId,installationId,repositoryId})})
  if(data.status!=='selected'||data.scope!=='metadata:read'||data.repository?.installationId!==installationId||data.repository?.id!==repositoryId||!/^[a-f0-9]{64}$/.test(data.attestation))throw new Error('Repository selection could not be confirmed.')
  return {repository:data.repository,attestation:data.attestation}
}
