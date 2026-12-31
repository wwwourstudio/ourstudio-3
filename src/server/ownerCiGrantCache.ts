/** Per configured authority instance, memory-only; never persist installation tokens. */
export const OWNER_CI_READ_GRANT_TTL_MS=45_000
const EXPIRY_MARGIN_MS=15_000
type Grant={token:string;expiresAt:number}
export type ScopedGrantProvider<G extends Grant>=((purpose?:'read'|'write')=>Promise<G|null>)&{invalidate:(token?:string)=>void}

/**
 * Mint is the existing complete app/installation/repository/permissions check.
 * Reads may reuse a short-lived exact grant; writes must mint afresh. Revocation
 * or denied transport invalidates the matching cached grant. A racing refresh
 * cannot install stale authorization after a subsequent invalidation.
 */
export function scopedOwnerCiGrantCache<G extends Grant>(mint:()=>Promise<G|null>,now=Date.now):ScopedGrantProvider<G>{
 let epoch=0,cached:{grant:G;receivedAt:number}|null=null,pending:{epoch:number;promise:Promise<G|null>}|null=null
 const valid=(g:G|null):g is G=>!!g&&typeof g.token==='string'&&g.token.length>0&&Number.isFinite(g.expiresAt)&&g.expiresAt-now()>EXPIRY_MARGIN_MS
 const invalidate=(token?:string)=>{if(token!==undefined&&cached&&cached.grant.token!==token)return;epoch++;cached=null;pending=null}
 const refresh=(generation:number)=>{
  const promise=Promise.resolve().then(mint).then(g=>{if(generation!==epoch||!valid(g))return null;cached={grant:g,receivedAt:now()};return g},()=>null)
  return promise
 }
 const startRefresh=async()=>{
  const generation=epoch,promise=refresh(generation);pending={epoch:generation,promise}
  try{return await promise}finally{if(pending?.promise===promise)pending=null}
 }
 const get=async(purpose:'read'|'write'='read')=>{
  if(purpose==='write'){invalidate();return startRefresh()}
  if(cached&&valid(cached.grant)&&now()-cached.receivedAt>=0&&now()-cached.receivedAt<OWNER_CI_READ_GRANT_TTL_MS)return cached.grant
  if(pending&&pending.epoch===epoch)return pending.promise
  cached=null;return startRefresh()
 }
 return Object.assign(get,{invalidate})
}
