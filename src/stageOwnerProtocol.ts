import {PRIVATE_MAX_VERSIONS,PRIVATE_MAX_MESSAGES,PRIVATE_MAX_SNAPSHOTS,PRIVATE_MAX_SNAPSHOT_BYTES,PRIVATE_MAX_MANIFEST_BYTES,PRIVATE_MAX_HISTORY_BYTES} from './privateProjectLimits.ts'
// Private storage protocol for standalone owner-only staging. No runtime authorization.
import {canonicalJson,sha256} from './releaseProtocol.ts'
import type {PrivateSnapshot,PrivateManifest} from './privateProjectManifest'
export type StageBundle={manifest:string;revision:string;snapshots:PrivateSnapshot[]}
export const STAGE_PROJECT=/^proj-[a-z0-9-]{4,80}$/
export const STAGE_UID=/^[A-Za-z0-9_-]{1,128}$/
export const STAGE_HASH=/^[a-f0-9]{64}$/
const bytes=(s:string)=>new TextEncoder().encode(s).length
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
const keys=(x:Record<string,unknown>,required:string[],optional:string[]=[])=>required.every(k=>Object.hasOwn(x,k))&&Object.keys(x).every(k=>required.includes(k)||optional.includes(k))
function fail():never{throw Error('Invalid exact private revision.')}
export function checkedStageManifest(body:unknown):PrivateManifest {
 if(typeof body!=='string'||bytes(body)>PRIVATE_MAX_MANIFEST_BYTES)fail()
 const m=JSON.parse(body) as Record<string,unknown>
 if(!obj(m)||!keys(m,['name','current','versionRefs','messageRefs'],['initialPrompt','homePlanning'])||canonicalJson(m)!==body||typeof m.name!=='string'||m.name.length<1||m.name.length>100||
 !Array.isArray(m.versionRefs)||m.versionRefs.length<1||m.versionRefs.length>PRIVATE_MAX_VERSIONS||!Array.isArray(m.messageRefs)||m.messageRefs.length>PRIVATE_MAX_MESSAGES||
 ![...m.versionRefs,...m.messageRefs].every(x=>typeof x==='string'&&STAGE_HASH.test(x))||!Number.isSafeInteger(m.current)||Number(m.current)<0||Number(m.current)>=m.versionRefs.length||
 (m.initialPrompt!==undefined&&typeof m.initialPrompt!=='string')||(m.homePlanning!==undefined&&typeof m.homePlanning!=='boolean'))fail()
 return m as unknown as PrivateManifest
}
export async function checkedStageBundle(raw:unknown):Promise<StageBundle>{
 if(!obj(raw)||!keys(raw,['manifest','revision','snapshots'])||typeof raw.manifest!=='string'||typeof raw.revision!=='string'||!STAGE_HASH.test(raw.revision)||!Array.isArray(raw.snapshots)||raw.snapshots.length>PRIVATE_MAX_SNAPSHOTS)fail()
 const m=checkedStageManifest(raw.manifest)
 if(await sha256(raw.manifest)!==raw.revision)fail()
 const expected=new Map<string,'version'|'message'>()
 for(const [kind,refs] of [['version',m.versionRefs],['message',m.messageRefs]] as const)for(const ref of refs){if(expected.has(ref)&&expected.get(ref)!==kind)fail();expected.set(ref,kind)}
 const snapshots:PrivateSnapshot[]=[];const seen=new Set<string>();let total=0
 for(const s of raw.snapshots){
  if(!obj(s)||!keys(s,['digest','kind','body'])||typeof s.digest!=='string'||!STAGE_HASH.test(s.digest)||typeof s.body!=='string'||(s.kind!=='version'&&s.kind!=='message')||expected.get(s.digest)!==s.kind||seen.has(s.digest))fail()
  const size=bytes(s.body);if(size>PRIVATE_MAX_SNAPSHOT_BYTES||(total+=size)>PRIVATE_MAX_HISTORY_BYTES||await sha256(s.kind+':'+s.body)!==s.digest)fail()
  const payload=JSON.parse(s.body)
  if(!obj(payload)||canonicalJson(payload)!==s.body)fail()
  if(s.kind==='version'){
   if(!keys(payload,['site','label'],['time','elementGraph','capabilityBindings'])||typeof payload.label!=='string'||!obj(payload.site)||typeof payload.site.title!=='string'||!Array.isArray(payload.site.sections)||!Array.isArray(payload.site.journeys)||!obj(payload.site.styles)||!obj(payload.site.textOverrides)||!obj(payload.site.mediaOverrides))fail()
  }else if(typeof payload.prompt!=='string'||typeof payload.reply!=='string')fail()
  seen.add(s.digest);snapshots.push({digest:s.digest,kind:s.kind,body:s.body})
 }
 if(seen.size!==expected.size)fail()
 return {manifest:raw.manifest,revision:raw.revision,snapshots}
}
export function sameStageBundle(a:StageBundle,b:StageBundle){const sorted=(x:StageBundle)=>[x.manifest,x.revision,[...x.snapshots].sort((i,j)=>i.digest.localeCompare(j.digest))];return canonicalJson(sorted(a))===canonicalJson(sorted(b))}
