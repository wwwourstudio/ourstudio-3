import {validOwnerGraphUid} from '../ownerGraphIdentifiers'
import {sha256} from '../releaseProtocol'

export type ProjectGraphIdentity=Readonly<{ownerScope:string;projectId:string;scopeDigest:string;rootId:string}>
export type SavedSiteVersionProof=Readonly<{index:number;digest:string}>
export type ProjectGraphProof=Readonly<{ownerUid:string;providerNamespace:string;projectId:string;revision:string;siteVersion?:SavedSiteVersionProof}>
export type ProjectGraphOwnershipPort={current:()=>boolean;readProof:()=>Promise<ProjectGraphProof|null>}
const hash=/^[a-f0-9]{64}$/
export const validProjectGraphId=(value:unknown):value is string=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(value)&&!['system','ourstudio','site-root'].includes(value.toLowerCase())
const validNamespace=(s:unknown):s is string=>typeof s==='string'&&s.length>0&&s.length<=400&&!/[\x00-\x1f\x7f]/.test(s)
function validProof(p:ProjectGraphProof|null):p is ProjectGraphProof{
 return !!p&&(p.siteVersion===undefined||!!p.siteVersion&&Object.keys(p.siteVersion).sort().join(',')==='digest,index'&&Number.isSafeInteger(p.siteVersion.index)&&p.siteVersion.index>=0&&typeof p.siteVersion.digest==='string'&&hash.test(p.siteVersion.digest))&&validOwnerGraphUid(p.ownerUid)&&validNamespace(p.providerNamespace)&&validProjectGraphId(p.projectId)&&typeof p.revision==='string'&&hash.test(p.revision)
}
const sameProof=(a:ProjectGraphProof,b:ProjectGraphProof)=>a.ownerUid===b.ownerUid&&a.providerNamespace===b.providerNamespace&&a.projectId===b.projectId&&a.revision===b.revision&&a.siteVersion?.index===b.siteVersion?.index&&a.siteVersion?.digest===b.siteVersion?.digest
export function validProjectGraphIdentity(x:unknown):x is ProjectGraphIdentity{
 if(!x||typeof x!=='object'||Array.isArray(x))return false
 const v=x as ProjectGraphIdentity
 return Object.keys(v).sort().join(',')==='ownerScope,projectId,rootId,scopeDigest'&&typeof v.ownerScope==='string'&&hash.test(v.ownerScope)&&typeof v.scopeDigest==='string'&&hash.test(v.scopeDigest)&&validProjectGraphId(v.projectId)&&v.rootId==='project-root:'+v.scopeDigest
}
export function sameProjectGraphIdentity(a:ProjectGraphIdentity,b:ProjectGraphIdentity){return validProjectGraphIdentity(a)&&validProjectGraphIdentity(b)&&a.ownerScope===b.ownerScope&&a.projectId===b.projectId&&a.scopeDigest===b.scopeDigest&&a.rootId===b.rootId}
export async function projectGraphIdentity(p:ProjectGraphProof):Promise<ProjectGraphIdentity>{
 if(!validProof(p))throw Error('Exact owner project identity required.')
 const ownerScope=await sha256(JSON.stringify(['ourstudio.project-graph.owner.v1',p.providerNamespace,p.ownerUid]))
 const scopeDigest=await sha256(JSON.stringify(['ourstudio.project-graph.scope.v1',ownerScope,p.projectId]))
 return Object.freeze({ownerScope,projectId:p.projectId,scopeDigest,rootId:'project-root:'+scopeDigest})
}
const actualGrants=new WeakSet<object>()
export type ProjectGraphAccess=Readonly<{identity:ProjectGraphIdentity;ownerUid:string;cloudRevision:string;siteVersion?:SavedSiteVersionProof;assertCurrent:()=>void;revalidate:()=>Promise<void>}>
/** Port must be the actual owner authority (not a caller-supplied project label).
 * The synthetic port is for local fixtures; production adapter re-reads exact owner metadata. */
export async function admitProjectGraphAccess(port:ProjectGraphOwnershipPort,requestedProjectId:string):Promise<ProjectGraphAccess>{
 if(!validProjectGraphId(requestedProjectId)||!port.current())throw Error('Owner project scope unavailable.')
 const p=await port.readProof();if(!port.current()||!validProof(p)||p.projectId!==requestedProjectId)throw Error('Exact owner project authority unavailable.')
 const proof=Object.freeze({...p,...(p.siteVersion?{siteVersion:Object.freeze({...p.siteVersion})}:{})}),identity=await projectGraphIdentity(proof)
 const assertCurrent=()=>{if(!port.current())throw Error('Owner or active project changed. Reopen its graph.')}
 assertCurrent()
 const access=Object.freeze({identity,ownerUid:proof.ownerUid,cloudRevision:proof.revision,siteVersion:proof.siteVersion,assertCurrent,async revalidate(){assertCurrent();const next=await port.readProof();assertCurrent();if(!validProof(next)||!sameProof(proof,next))throw Error('Exact owner project authority or revision changed. Reopen its graph.')}})
 actualGrants.add(access);return access
}
export function assertProjectGraphAccess(access:ProjectGraphAccess){if(!actualGrants.has(access))throw Error('Unadmitted project graph authority.');access.assertCurrent()}
