import {PRIVATE_MAX_VERSIONS,PRIVATE_MAX_MESSAGES,PRIVATE_MAX_SNAPSHOT_BYTES,PRIVATE_MAX_MANIFEST_BYTES,PRIVATE_MAX_HISTORY_BYTES} from './privateProjectLimits.ts'
import type { ProjectRecord } from './projectStorage'
import type { Message, Version } from './builderData'
import { canonicalJson, sha256 } from './releaseProtocol'
import { elementGraphReference } from './elementGraph'

export type PrivateSnapshot = {digest:string;kind:'version'|'message';body:string}
export type PrivateManifest = {
  name:string; current:number; versionRefs:string[]; messageRefs:string[];
  initialPrompt?:string; homePlanning?:boolean
}
/** Exact persisted version payload, shared with read-only site operation qualification. */
export function privateVersionSnapshot({site,label,time,elementGraph,capabilityBindings}:Version){
 return {site,label,time,elementGraph:elementGraph?elementGraphReference():undefined,capabilityBindings}
}
export async function privateVersionSnapshotDigest(version:Version){return sha256('version:'+canonicalJson(privateVersionSnapshot(version)))}
export async function preparePrivateProject(project: ProjectRecord) {
  if(typeof project.name!=='string'||!project.name.length||project.name.length>100)throw new Error('Private project name must contain 1–100 characters.')
  if(!project.versions.length || project.versions.length>PRIVATE_MAX_VERSIONS || project.messages.length>PRIVATE_MAX_MESSAGES ||
    !Number.isSafeInteger(project.current)||project.current<0||project.current>=project.versions.length)
    throw new Error('Private history exceeds supported storage limits; export a backup. No versions were discarded.')
  const snapshots:PrivateSnapshot[]=[]
  async function add(kind:PrivateSnapshot['kind'],payload:unknown){
    const body=canonicalJson(payload)
    if(new TextEncoder().encode(body).length>PRIVATE_MAX_SNAPSHOT_BYTES) throw new Error('A private snapshot is too large for the configured database. Export a backup; nothing was truncated.')
    const digest=await sha256(kind+':'+body)
    snapshots.push({digest,kind,body})
    return digest
  }
  const versionRefs:string[]=[]
  for(const version of project.versions) versionRefs.push(await add('version',privateVersionSnapshot(version)))
  const messageRefs:string[]=[]
  for(const message of project.messages) messageRefs.push(await add('message',message))
  // No publish status, owner credentials, or account ID are accepted from the client project.
  const manifest:PrivateManifest={name:project.name,current:project.current,versionRefs,messageRefs,initialPrompt:project.initialPrompt,homePlanning:project.homePlanning}
  const body=canonicalJson(manifest)
  if(new TextEncoder().encode(body).length>PRIVATE_MAX_MANIFEST_BYTES || snapshots.reduce((n,s)=>n+new TextEncoder().encode(s.body).length,0)>PRIVATE_MAX_HISTORY_BYTES) throw new Error('Private history exceeds the atomic transaction limit. Export a backup; nothing was truncated.')
  return {manifest:body,revision:await sha256(body),snapshots:[...new Map(snapshots.map(s=>[s.digest,s])).values()]}
}
export async function restorePrivateProject(id:string,body:string,revision:string,load:(digest:string)=>Promise<PrivateSnapshot>,updatedAt:string):Promise<ProjectRecord>{
  if(await sha256(body)!==revision)throw new Error('Private project manifest integrity failed.')
  const m=JSON.parse(body) as PrivateManifest
  if(!m||typeof m.name!=='string'||!Array.isArray(m.versionRefs)||!m.versionRefs.length||m.versionRefs.length>PRIVATE_MAX_VERSIONS||
    !Array.isArray(m.messageRefs)||m.messageRefs.length>PRIVATE_MAX_MESSAGES||!Number.isSafeInteger(m.current)||m.current<0||m.current>=m.versionRefs.length)
    throw new Error('Private history manifest is incomplete.')
  async function read(digest:string,kind:PrivateSnapshot['kind']) {
    if(!(/^[a-f0-9]{64}$/).test(digest))throw new Error('Invalid private snapshot identity.')
    const item=await load(digest)
    if(!item||item.digest!==digest||item.kind!==kind||await sha256(kind+':'+item.body)!==digest)
      throw new Error('Private history snapshot is missing or corrupted.')
    return JSON.parse(item.body)
  }
  const versions:Version[]=[]
  for(const ref of m.versionRefs)versions.push(await read(ref,'version'))
  const messages:Message[]=[]
  for(const ref of m.messageRefs)messages.push(await read(ref,'message'))
  return {id,name:m.name,updatedAt,current:m.current,versions,messages,initialPrompt:m.initialPrompt,homePlanning:m.homePlanning,cloudRevision:revision}
}
