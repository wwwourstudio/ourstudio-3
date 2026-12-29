// Private descriptor only. No runtime registration, package fork, owner
// authentication, authorization, capability discovery, or render/export tag.
// IDs are explicitly supplied from the existing immutable private site scope.
import {AXIOM_SOURCE_PIN} from './dojoCapabilities.ts'
import {canonicalJson,sha256} from './releaseProtocol.ts'
export const SITE_DOJO_INSTANCE_SCHEMA='axiom.site-dojo-instance-descriptor.v2' as const
export type SiteDojoScope={readonly ownerId:string;readonly projectId:string;readonly siteId:string;readonly dojoId:string;readonly neoId:string;readonly revisionDigest:string}
export type SiteDojoInstanceDescriptor={
 readonly schema:typeof SITE_DOJO_INSTANCE_SCHEMA;readonly scope:SiteDojoScope;readonly axiomSourcePin:typeof AXIOM_SOURCE_PIN
 readonly bindingDigest:string;readonly instanceState:'descriptor-only';readonly runtime:'unqualified';readonly isolation:'unverified'
 readonly execution:'none';readonly operations:readonly [];readonly productionAuthorized:false
}
const scopeKeys=['ownerId','projectId','siteId','dojoId','neoId','revisionDigest'] as const
const opaque=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x)
function validScope(x:unknown):x is SiteDojoScope{
 if(!x||typeof x!=='object'||Array.isArray(x))return false
 const s=x as Record<string,unknown>
 return Object.keys(s).length===scopeKeys.length&&scopeKeys.every(k=>Object.hasOwn(s,k))
  &&[s.ownerId,s.siteId,s.dojoId,s.neoId].every(opaque)&&s.dojoId!==s.neoId
  &&typeof s.projectId==='string'&&/^proj-[a-z0-9-]{4,80}$/.test(s.projectId)
  &&typeof s.revisionDigest==='string'&&/^[a-f0-9]{64}$/.test(s.revisionDigest)
}
/** Binds exact declared references (not verified identities) and the current
 * private revision with existing canonical SHA-256. Never call this authority.
 * Do not embed the private descriptor in a public document. */
export async function createSiteDojoInstanceDescriptor(scope:SiteDojoScope):Promise<SiteDojoInstanceDescriptor>{
 if(!validScope(scope))throw Error('Exact immutable scoped references required.')
 const copied=Object.freeze({...scope})
 const basis={schema:SITE_DOJO_INSTANCE_SCHEMA,scope:copied,axiomSourcePin:AXIOM_SOURCE_PIN,instanceState:'descriptor-only',runtime:'unqualified',isolation:'unverified',execution:'none',operations:Object.freeze([] as const),productionAuthorized:false} as const
 return Object.freeze({...basis,bindingDigest:await sha256(canonicalJson(basis))})
}
/** Structural integrity and exact reference comparison only. A matching
 * digest does not grant owner rights or prove a running paired instance. */
export async function verifySiteDojoInstanceDescriptor(expected:SiteDojoScope,value:unknown):Promise<boolean>{
 try{
  if(!value||typeof value!=='object'||Array.isArray(value))return false
  const descriptor=await createSiteDojoInstanceDescriptor(expected)
  const keys=Object.keys(descriptor)
  if(Object.keys(value).length!==keys.length||keys.some(k=>!Object.hasOwn(value,k)))return false
  return canonicalJson(value)===canonicalJson(descriptor)
 }catch{return false}
}
