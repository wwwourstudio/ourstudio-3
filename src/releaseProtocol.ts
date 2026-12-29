/** Canonical JSON shared by browser and server. No client assertions are release receipts. */
export function canonicalJson(value: unknown): string {
  const sort = (x: unknown): unknown => {
    if (Array.isArray(x)) return x.map(item => item === undefined ? null : sort(item))
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([k, v]) => [k, sort(v)]))
    return x
  }
  const result = JSON.stringify(sort(value))
  if (typeof result !== 'string') throw new Error('Revision must be JSON.')
  return result
}

export async function sha256(value: string): Promise<string> {
  const hashed = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(hashed), b => b.toString(16).padStart(2, '0')).join('')
}
export function revisionDigest(projectId: string, index: number, snapshot: unknown): Promise<string> {
  return sha256(canonicalJson({ schema: 2, projectId, index, snapshot }))
}

/** Exactly the immutable version fields stored in private-project-v2; published UI metadata is excluded. */
export function releaseVersionSnapshot(version: {site:unknown;label:string;time?:string;elementGraph?:unknown;capabilityBindings?:unknown}) {
  return {site:version.site,label:version.label,time:version.time,elementGraph:version.elementGraph,capabilityBindings:version.capabilityBindings}
}

export const RELEASE_UNAVAILABLE = 'Live publishing is unavailable until an authenticated release authority, private revision store, qualification compiler, and hosting adapter are connected. HTML download is still available.'
export const REQUIRED_RELEASE_WIDTHS = [320, 390, 768, 1440] as const

/** Only Firebase's provider-assigned Hosting root may be advertised as live by
 * this static pilot. Custom domains require separate verified DNS/TLS authority. */
export function isHostedPublicUrl(value:unknown):value is string {
  if(typeof value!=='string')return false
  try{
    const u=new URL(value)
    return u.protocol==='https:'&&/^[a-z][a-z0-9-]{2,62}\.web\.app$/.test(u.hostname)&&
      u.pathname==='/'&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&u.href===value
  }catch{return false}
}
