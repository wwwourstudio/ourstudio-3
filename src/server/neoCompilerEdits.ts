import {createHash} from 'node:crypto'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve,relative,sep} from 'node:path'
import {MAX_SYSTEM_SOURCE_FILES,allowedSystemSource,gitHash,MAX_SYSTEM_SOURCE_BYTES} from '../protectedSystemProject.ts'

/** Compiler-generated edits, represented as inert text until an independently
 * qualified exact candidate. This is not a learned source model or write grant. */
export type CompilerSourceFile = {path:string;blob:string;text:string}
export type CompilerSnapshot = {revision:string;tree:string;files:CompilerSourceFile[]}
type Position = {line:number;character:number}
type Range = {start:Position;end:Position}
type Edit = {range:Range;newText:string}
export type CompilerEditLeaf = {path:string;blob:string;beforeSha256:string;afterSha256:string;edits:{start:number;end:number;newText:string}[];candidate:string}
export type CompilerEditPlan = {schema:'ourstudio.compiler-edit-graph.v1';revision:string;tree:string;title:string;diagnosticCode:number;leaves:CompilerEditLeaf[];status:'candidate-not-applied';id:string}
const sha=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex')
const blob=(s:string)=>{const b=Buffer.from(s);return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')}
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
const limit=(s:unknown,n:number):s is string=>typeof s==='string'&&!s.includes('\0')&&Buffer.byteLength(s)<=n&&Buffer.from(s).toString('utf8')===s
const keyset=(x:Record<string,unknown>,k:string)=>Object.keys(x).sort().join(',')===k
const coord=(x:unknown):x is Position=>record(x)&&keyset(x,'character,line')&&Number.isSafeInteger(x.line)&&Number(x.line)>=0&&Number.isSafeInteger(x.character)&&Number(x.character)>=0
function offset(text:string,p:Position):number|null{
 const lines=text.split('\n');if(p.line>=lines.length)return null
 const line=lines[p.line].endsWith('\r')?lines[p.line].slice(0,-1):lines[p.line]
 if(p.character>line.length)return null
 const i=lines.slice(0,p.line).reduce((n,s)=>n+s.length+1,0)+p.character
 // LSP offsets are UTF-16, never split a surrogate pair.
 if(i>0&&i<text.length&&/[\uD800-\uDBFF]/.test(text[i-1])&&/[\uDC00-\uDFFF]/.test(text[i]))return null
 return i
}
function sourcePath(root:string,uri:unknown):string|null{
 if(typeof uri!=='string'||!uri.startsWith('file:///')||uri.length>4096)return null
 try{const absolute=fileURLToPath(uri);if(pathToFileURL(absolute).href!==uri)return null
 const p=relative(root,absolute).split(sep).join('/')
 return resolve(root,p)===absolute&&allowedSystemSource(p)&&/\.tsx?$/.test(p)?p:null
 }catch{return null}
}
function admittedSnapshot(s:CompilerSnapshot){
 return gitHash(s.revision)&&gitHash(s.tree)&&s.files.length>0&&s.files.length<=MAX_SYSTEM_SOURCE_FILES&&new Set(s.files.map(f=>f.path)).size===s.files.length&&s.files.every(f=>allowedSystemSource(f.path)&&gitHash(f.blob)&&limit(f.text,MAX_SYSTEM_SOURCE_BYTES)&&blob(f.text)===f.blob)
}
/** Rebind all compiler WorkspaceEdit spans to exact tracked blobs. Refuse
 * commands, resources, cross-root paths, overlapping/same-point edits and
 * untracked files. No file I/O and no code execution. */
export function bindCompilerEditGraph(root:string,snapshot:CompilerSnapshot,action:unknown,diagnosticCode:number):CompilerEditPlan|null{
 if(!admittedSnapshot(snapshot)||resolve(root)!==root||!Number.isSafeInteger(diagnosticCode)||diagnosticCode<=0||!record(action)||!limit(action.title,200)||action.kind!=='quickfix'||!record(action.edit)||!keyset(action.edit,'changes')||!record(action.edit.changes)||'command'in action||'disabled'in action)return null
 if(!Array.isArray(action.diagnostics)||action.diagnostics.length!==1||!record(action.diagnostics[0])||action.diagnostics[0].code!==diagnosticCode||action.diagnostics[0].source!=='ts'||action.diagnostics[0].severity!==1)return null
 const changes=Object.entries(action.edit.changes);if(changes.length<1||changes.length>8)return null
 const leaves:CompilerEditLeaf[]=[]
 for(const [uri,raw] of changes){
  const p=sourcePath(root,uri),file=snapshot.files.find(f=>f.path===p);if(!file||!Array.isArray(raw)||raw.length<1||raw.length>32)return null
  const edits:CompilerEditLeaf['edits']=[]
  for(const e of raw){
   if(!record(e)||!keyset(e,'newText,range')||!limit(e.newText,16384)||!record(e.range)||!keyset(e.range,'end,start')||!coord(e.range.start)||!coord(e.range.end))return null
   const start=offset(file.text,e.range.start),end=offset(file.text,e.range.end);if(start===null||end===null||start>end||file.text.slice(start,end)===e.newText)return null
   edits.push({start,end,newText:e.newText})
  }
  edits.sort((a,b)=>a.start-b.start||a.end-b.end)
  if(edits.some((e,i)=>i>0&&(e.start<edits[i-1].end||e.start===edits[i-1].start)))return null
  let candidate=file.text
  for(const e of [...edits].reverse())candidate=candidate.slice(0,e.start)+e.newText+candidate.slice(e.end)
  if(!limit(candidate,MAX_SYSTEM_SOURCE_BYTES)||candidate===file.text)return null
  leaves.push({path:file.path,blob:file.blob,beforeSha256:sha(file.text),afterSha256:sha(candidate),edits,candidate})
 }
 leaves.sort((a,b)=>a.path.localeCompare(b.path));if(new Set(leaves.map(l=>l.path)).size!==leaves.length)return null
 const core={schema:'ourstudio.compiler-edit-graph.v1' as const,revision:snapshot.revision,tree:snapshot.tree,title:action.title,diagnosticCode,leaves,status:'candidate-not-applied' as const}
 return {...core,id:sha(JSON.stringify(core))}
}
/** Independent forward reconstruction; do not trust the worker's candidate. */
export function verifyCompilerEditGraph(snapshot:CompilerSnapshot,plan:CompilerEditPlan):boolean{
 if(!admittedSnapshot(snapshot)||plan.revision!==snapshot.revision||plan.tree!==snapshot.tree||plan.status!=='candidate-not-applied'||plan.leaves.length<1||plan.leaves.length>8)return false
 const {id,...core}=plan
 if(sha(JSON.stringify(core))!==id)return false
 const seen=new Set<string>()
 for(const l of plan.leaves){
  const f=snapshot.files.find(x=>x.path===l.path)
  if(!f||f.blob!==l.blob||seen.has(l.path)||sha(f.text)!==l.beforeSha256||!l.edits.length||l.edits.length>32)return false
  seen.add(l.path)
  let cursor=0,previous=-1,text=''
  for(const e of l.edits){
   if(!Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<cursor||e.start===previous||e.end<e.start||e.end>f.text.length||!limit(e.newText,16384))return false
   text+=f.text.slice(cursor,e.start)+e.newText;cursor=e.end;previous=e.start
  }
  text+=f.text.slice(cursor)
  if(text!==l.candidate||sha(text)!==l.afterSha256||!limit(text,MAX_SYSTEM_SOURCE_BYTES)||text===f.text)return false
 }
 return true
}
