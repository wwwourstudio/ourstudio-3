import type { User } from 'firebase/auth'
import type { Site, Version } from './builderData'
import { revisionDigest, sha256, canonicalJson, releaseVersionSnapshot } from './releaseProtocol'
import { auth } from './firebase'

export type PublishedSiteRecord = { slug: string; title: string; versionLabel: string; html: string; artifactDigest: string }
export type PublishedSiteSummary = { slug: string; title: string; versionLabel: string; updatedAtLabel: string; url: string }
export function sanitizeSlug(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64) || 'site-'+Date.now().toString(36)
}
function previewUrl(slug: string) { return window.location.origin + '/?preview=' + encodeURIComponent(slug) }
async function request(path: string, init: RequestInit = {}, user?: User) {
  let headers: HeadersInit = init.headers ?? {}
  if(user) {
    if(auth.currentUser?.uid!==user.uid) throw new Error('Account changed. Reopen the project.')
    headers = {...headers, Authorization:'Bearer '+await user.getIdToken()}
    if(auth.currentUser?.uid!==user.uid) throw new Error('Account changed. Reopen the project.')
  }
  const response=await fetch('/api/release'+path,{...init,headers,cache:'no-store',signal:init.signal??AbortSignal.timeout(30000)})
  if(user && auth.currentUser?.uid!==user.uid) throw new Error('Account changed. Reopen the project.')
  if(response.status===404 && path.startsWith('/public/')) return null
  const payload=await response.json().catch(()=>null)
  if(!response.ok || !payload) throw new Error(typeof payload?.error==='string'?payload.error:'Release authority unavailable.')
  return payload
}
export async function checkReleaseAuthority():Promise<{configured:boolean;reason:string}>{
  try{
    const response=await fetch('/api/release/status',{cache:'no-store',signal:AbortSignal.timeout(8000)})
    const result=await response.json()
    if(response.ok&&result.status==='available')return {configured:true,reason:''}
    return {configured:false,reason:typeof result.error==='string'?result.error:'Release authority unavailable.'}
  }catch{return {configured:false,reason:'Release authority unavailable.'}}
}
/** Only exact private revision identity goes to the authority. Never send author state or client evidence. */
export async function publishSiteToCloud(user: User, rawSlug: string, projectId: string, versionIndex: number, site: Site, versionSnapshot?:Version, onReceipt?:()=>void) {
  const slug=sanitizeSlug(rawSlug)
  if(!versionSnapshot||canonicalJson(versionSnapshot.site)!==canonicalJson(site))throw new Error("Exact saved revision unavailable.")
  const digest=await revisionDigest(projectId,versionIndex,releaseVersionSnapshot(versionSnapshot))
  const data=await request('/publish',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug,projectId,versionIndex,revisionDigest:digest})},user)
  if(data.status!=='confirmed'||data.slug!==slug||data.revisionDigest!==digest||typeof data.releaseId!=='string'||!(/^[a-f0-9]{64}$/).test(data.releaseId)||!(/^[a-f0-9]{64}$/).test(data.artifactDigest)||!(/^[a-f0-9]{64}$/).test(data.provenanceDigest)) throw new Error('Exact release confirmation was not received.')
  onReceipt?.()
  const artifact=await loadPublishedSite(slug)
  if(!artifact||artifact.artifactDigest!==data.artifactDigest||auth.currentUser?.uid!==user.uid)throw new Error('Exact public artifact readback failed.')
  return {slug,url:previewUrl(slug),compressedCount:0,savedBytes:0}
}
export async function listPublishedSites(user: User): Promise<PublishedSiteSummary[]> {
  const data=await request('/owned',{},user)
  if(!Array.isArray(data)) throw new Error('Owned release list unavailable.')
  return data.filter(row=>row && typeof row.slug==='string' && sanitizeSlug(row.slug)===row.slug &&
    typeof row.title==='string' && typeof row.versionLabel==='string' && typeof row.updatedAtLabel==='string')
    .map(row=>({slug:row.slug,title:row.title,versionLabel:row.versionLabel,updatedAtLabel:row.updatedAtLabel,url:previewUrl(row.slug)}))
}
export async function unpublishSiteFromCloud(user: User, rawSlug: string): Promise<void> {
  const data=await request('/owned/'+encodeURIComponent(sanitizeSlug(rawSlug)),{method:'DELETE'},user)
  if(data.status!=='removed') throw new Error('Release removal confirmation unavailable.')
}
export async function loadPublishedSite(rawSlug: string): Promise<PublishedSiteRecord | null> {
  if(!(/^[a-z0-9][a-z0-9_-]{0,63}$/).test(rawSlug)) return null
  const data=await request('/public/'+encodeURIComponent(rawSlug))
  if(!data) return null
  if(data.slug!==rawSlug||typeof data.title!=='string'||typeof data.versionLabel!=='string'||typeof data.html!=='string'||
    typeof data.artifactDigest!=='string'||await sha256(data.html)!==data.artifactDigest) throw new Error('Published artifact integrity check failed.')
  return {slug:data.slug,title:data.title,versionLabel:data.versionLabel,html:data.html,artifactDigest:data.artifactDigest}
}
