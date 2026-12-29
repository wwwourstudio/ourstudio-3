import type { User } from 'firebase/auth'
import type { Site, Version } from './builderData'
import { revisionDigest, sha256, canonicalJson, releaseVersionSnapshot, isHostedPublicUrl } from './releaseProtocol'
import { auth } from './firebase'

export type PublishedSiteRecord = { slug: string; title: string; versionLabel: string; html: string; artifactDigest: string }
export type PublishedSiteSummary = { slug: string; title: string; versionLabel: string; updatedAtLabel: string; url: string }
export function sanitizeSlug(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64) || 'site-'+Date.now().toString(36)
}
function abortable<T>(promise:Promise<T>,signal:AbortSignal):Promise<T>{
  return new Promise((resolve,reject)=>{
    const abort=()=>{cleanup();reject(signal.reason??new DOMException('Aborted','AbortError'))}
    const cleanup=()=>signal.removeEventListener('abort',abort)
    if(signal.aborted){abort();return}
    signal.addEventListener('abort',abort,{once:true})
    promise.then(v=>{cleanup();resolve(v)},e=>{cleanup();reject(e)})
  })
}
async function request(path: string, init: RequestInit = {}, user?: User) {
  const signal=AbortSignal.any([AbortSignal.timeout(30000),...(init.signal?[init.signal]:[])])
  signal.throwIfAborted()
  let headers: HeadersInit = init.headers ?? {}
  if(user) {
    if(auth.currentUser?.uid!==user.uid) throw new Error('Account changed. Reopen the project.')
    headers = {...headers, Authorization:'Bearer '+await abortable(user.getIdToken(),signal)}
    if(auth.currentUser?.uid!==user.uid) throw new Error('Account changed. Reopen the project.')
  }
  signal.throwIfAborted()
  const response=await fetch('/api/release'+path,{...init,headers,cache:'no-store',signal})
  if(user && auth.currentUser?.uid!==user.uid) throw new Error('Account changed. Reopen the project.')
  if(response.status===404 && path.startsWith('/public/')) return null
  const payload=await response.json().catch(()=>null)
  if(!response.ok || !payload) throw new Error(typeof payload?.error==='string'?payload.error:'Release authority unavailable.')
  return payload
}
export async function checkReleaseAuthority(callerSignal?:AbortSignal):Promise<{configured:boolean;reason:string}>{
  try{
    const response=await fetch('/api/release/status',{cache:'no-store',signal:AbortSignal.any([AbortSignal.timeout(8000),...(callerSignal?[callerSignal]:[])])})
    const result=await response.json()
    if(response.ok&&result.status==='available'&&result.mode==='hosted')return {configured:true,reason:''}
    return {configured:false,reason:'Release connection unavailable. No provider is verified.'}
  }catch(err){return {configured:false,reason:err instanceof Error&&err.name==='TimeoutError'?'Release connection timed out. No new release was requested.':'Release connection unavailable. No provider is verified.'}}
}
/** Only exact private revision identity goes to the authority. Never send author state or client evidence. */
export async function publishSiteToCloud(user: User, rawSlug: string, projectId: string, versionIndex: number, site: Site, versionSnapshot?:Version, onReceipt?:()=>void,signal?:AbortSignal) {
  const slug=sanitizeSlug(rawSlug)
  if(!versionSnapshot||canonicalJson(versionSnapshot.site)!==canonicalJson(site))throw new Error("Exact saved revision unavailable.")
  const digest=await revisionDigest(projectId,versionIndex,releaseVersionSnapshot(versionSnapshot))
  signal?.throwIfAborted()
  const stage=await request('/stage',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({slug,projectId,versionIndex,revisionDigest:digest})},user)
  const hash=(value:unknown)=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)
  if(!(stage.status==='awaiting-confirmation'||stage.status==='readback-only')||stage.slug!==slug||stage.revisionDigest!==digest||![stage.runId,stage.releaseId,stage.artifactDigest,stage.provenanceDigest].every(hash)||!isHostedPublicUrl(stage.url))throw new Error('Exact staged hosting revision was not verified.')
  // This function is only invoked by the explicit Publish action; stage is
  // not live and cannot be displayed as successfully published.
  onReceipt?.()
  signal?.throwIfAborted()
  const data=stage.status==='readback-only'
    ?await request('/hosted/'+stage.runId,{signal},user)
    :await request('/publish',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({runId:stage.runId})},user)
  if(data.status!=='confirmed'||data.hostingVerified!==true||data.slug!==slug||data.revisionDigest!==digest||data.runId!==stage.runId||
    data.releaseId!==stage.releaseId||data.artifactDigest!==stage.artifactDigest||data.provenanceDigest!==stage.provenanceDigest||
    data.url!==stage.url||!isHostedPublicUrl(data.url))throw new Error('Exact provider HTTPS artifact was not confirmed.')
  // Additional own-server record check alone is insufficient for a live claim.
  const artifact=await loadPublishedSite(slug,signal)
  if(!artifact||artifact.artifactDigest!==data.artifactDigest||auth.currentUser?.uid!==user.uid)throw new Error('Exact release record readback failed.')
  return {slug,url:data.url,compressedCount:0,savedBytes:0}
}
export async function listPublishedSites(user: User): Promise<PublishedSiteSummary[]> {
  const data=await request('/owned',{},user)
  if(!Array.isArray(data)) throw new Error('Owned release list unavailable.')
  return data.filter(row=>row && typeof row.slug==='string' && sanitizeSlug(row.slug)===row.slug &&
    typeof row.title==='string' && typeof row.versionLabel==='string' && typeof row.updatedAtLabel==='string' && isHostedPublicUrl(row.url))
    .map(row=>({slug:row.slug,title:row.title,versionLabel:row.versionLabel,updatedAtLabel:row.updatedAtLabel,url:row.url}))
}
export async function unpublishSiteFromCloud(user: User, rawSlug: string): Promise<void> {
  const data=await request('/owned/'+encodeURIComponent(sanitizeSlug(rawSlug)),{method:'DELETE'},user)
  if(data.status!=='removed') throw new Error('Release removal confirmation unavailable.')
}
export async function loadPublishedSite(rawSlug: string,signal?:AbortSignal): Promise<PublishedSiteRecord | null> {
  if(!(/^[a-z0-9][a-z0-9_-]{0,63}$/).test(rawSlug)) return null
  const data=await request('/public/'+encodeURIComponent(rawSlug),{signal})
  if(!data) return null
  if(data.slug!==rawSlug||typeof data.title!=='string'||typeof data.versionLabel!=='string'||typeof data.html!=='string'||
    typeof data.artifactDigest!=='string'||await sha256(data.html)!==data.artifactDigest) throw new Error('Published artifact integrity check failed.')
  return {slug:data.slug,title:data.title,versionLabel:data.versionLabel,html:data.html,artifactDigest:data.artifactDigest}
}
