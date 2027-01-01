/** Distinct platform identity: never serialize this as an ordinary ProjectRecord. */
export const SYSTEM_PROJECT_ID='system:ourstudio' as const
export const SYSTEM_PROJECT_REPO='wwwourstudio/ourstudio-3' as const
export const MAX_SYSTEM_SOURCE_BYTES=512_000
/** Shared bounded source inventory capacity; never a write grant. */
export const MAX_SYSTEM_SOURCE_FILES=1500
export type SystemFile={path:string;blob:string}
export type SystemProject={schema:'ourstudio.protected-source-project.v1';id:typeof SYSTEM_PROJECT_ID;name:'OurStudio';repository:typeof SYSTEM_PROJECT_REPO;revision:string;tree:string;protected:true;files:SystemFile[];mode:'fixture'|'runtime'}
export type SourceFile={schema:'ourstudio.protected-source-file.v1';revision:string;tree:string;path:string;blob:string;text:string}
export type SourceChange={revision:string;tree:string;path:string;blob:string;before:string;after:string}
export type SourceProposal={schema:'ourstudio.protected-source-proposal.v1';id:string;revision:string;tree:string;path:string;blob:string;candidateSha256:string;status:'staged-not-applied';next:'compile-and-review'}
export const gitHash=(s:unknown):s is string=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s)
const sha256=(s:unknown):s is string=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s)
/** No arbitrary system paths, hidden files, binaries, secrets or deployment credentials. */
export function allowedSystemSource(path:unknown):path is string{return typeof path==='string'&&path.length<=220&&/^src\/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:tsx?|css|mjs|js)$/.test(path)&&!path.split('/').some(p=>/^(?:\.\.?|\.env.*|secrets?|credentials?|private[-_]keys?)$/i.test(p))}
function keys(x:unknown,expected:string[]){return x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===expected.slice().sort().join(',')}
export function readSystemProject(raw:unknown):SystemProject|null{
 if(!keys(raw,['schema','id','name','repository','revision','tree','protected','files','mode']))return null
 const x=raw as SystemProject
 if(x.schema!=='ourstudio.protected-source-project.v1'||x.id!==SYSTEM_PROJECT_ID||x.name!=='OurStudio'||x.repository!==SYSTEM_PROJECT_REPO||x.protected!==true||!gitHash(x.revision)||!gitHash(x.tree)||!['fixture','runtime'].includes(x.mode)||!Array.isArray(x.files)||x.files.length>MAX_SYSTEM_SOURCE_FILES||x.files.some(f=>!keys(f,['path','blob'])||!allowedSystemSource(f.path)||!gitHash(f.blob))||new Set(x.files.map(f=>f.path)).size!==x.files.length)return null
 return x
}
export function readSystemFile(raw:unknown,project:SystemProject,file:SystemFile):SourceFile|null{
 if(!keys(raw,['schema','revision','tree','path','blob','text']))return null
 const x=raw as SourceFile
 return x.schema==='ourstudio.protected-source-file.v1'&&x.revision===project.revision&&x.tree===project.tree&&x.path===file.path&&x.blob===file.blob&&typeof x.text==='string'&&new TextEncoder().encode(x.text).byteLength<=MAX_SYSTEM_SOURCE_BYTES&&!x.text.includes('\0')?x:null
}
export function validSourceChange(raw:unknown):raw is SourceChange{
 if(!keys(raw,['revision','tree','path','blob','before','after']))return false
 const x=raw as SourceChange
 return gitHash(x.revision)&&gitHash(x.tree)&&allowedSystemSource(x.path)&&gitHash(x.blob)&&typeof x.before==='string'&&x.before.length>0&&x.before.length<=4000&&!x.before.includes('\0')&&typeof x.after==='string'&&x.after.length<=8000&&!x.after.includes('\0')&&x.before!==x.after
}
export function applyScopedSourceChange(source:string,change:SourceChange):string|null{
 if(!validSourceChange(change)||typeof source!=='string'||new TextEncoder().encode(source).byteLength>MAX_SYSTEM_SOURCE_BYTES)return null
 const first=source.indexOf(change.before)
 if(first<0||source.indexOf(change.before,first+1)>=0)return null
 const candidate=source.slice(0,first)+change.after+source.slice(first+change.before.length)
 return new TextEncoder().encode(candidate).byteLength<=MAX_SYSTEM_SOURCE_BYTES?candidate:null
}
export function readSystemProposal(raw:unknown,change:SourceChange):SourceProposal|null{
 if(!keys(raw,['schema','id','revision','tree','path','blob','candidateSha256','status','next']))return null
 const x=raw as SourceProposal
 return x.schema==='ourstudio.protected-source-proposal.v1'&&sha256(x.id)&&x.revision===change.revision&&x.tree===change.tree&&x.path===change.path&&x.blob===change.blob&&sha256(x.candidateSha256)&&x.status==='staged-not-applied'&&x.next==='compile-and-review'?x:null
}
