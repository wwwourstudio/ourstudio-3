import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {lstatSync,openSync,closeSync,writeFileSync,readFileSync,realpathSync,fsyncSync,constants} from 'node:fs'
import {join,sep} from 'node:path'
import {readDojoSourceReceipt,type DojoSourceReceipt} from '../dojoSourceContract.ts'
import {MAX_SYSTEM_SOURCE_FILES,SYSTEM_PROJECT_ID,SYSTEM_PROJECT_REPO,MAX_SYSTEM_SOURCE_BYTES,allowedSystemSource,applyScopedSourceChange,gitHash,type SourceChange,type SystemProject,type SourceFile,type SourceProposal} from '../protectedSystemProject.ts'
export type StagedSourceRecord={receipt:SourceProposal;change:SourceChange;candidate:string;neoReceipt?:DojoSourceReceipt}
export type ProtectedSourcePort={project():SystemProject;file(revision:string,path:string):SourceFile|null;stage(uid:string,change:SourceChange,neoReceipt?:DojoSourceReceipt):SourceProposal|null;readStaged?(uid:string,id:string):StagedSourceRecord|null}
export type AsyncProtectedSourcePort={project():Promise<SystemProject>;file(revision:string,path:string):Promise<SourceFile|null>;stage(uid:string,change:SourceChange,neoReceipt?:DojoSourceReceipt):Promise<SourceProposal|null>}
export type AnyProtectedSourcePort=ProtectedSourcePort|AsyncProtectedSourcePort
const digest=(content:string|Buffer)=>createHash('sha256').update(content).digest('hex')
const sourceBlob=(content:Buffer)=>createHash('sha1').update(`blob ${content.byteLength}\0`).update(content).digest('hex')
const canonicalRemotes=new Set(['https://github.com/wwwourstudio/ourstudio-3','https://github.com/wwwourstudio/ourstudio-3.git','git@github.com:wwwourstudio/ourstudio-3.git','ssh://git@github.com/wwwourstudio/ourstudio-3.git'])
/** Read actual immutable Git objects from a server-provisioned canonical checkout.
 * No user-provided path, URL, shell, Git mutation, build or publication. Stage a
 * private compare-and-swap proposal separately from source. No role provision. */
export function createProtectedGitSource(config:{checkout:string;revision:string;proposalDirectory:string;mode:'fixture'|'runtime'}):ProtectedSourcePort{
 if(!gitHash(config.revision))throw Error('Invalid source pin.')
 const root=realpathSync(config.checkout),dir=realpathSync(config.proposalDirectory)
 const dirStat=lstatSync(config.proposalDirectory)
 if(!dirStat.isDirectory()||dirStat.isSymbolicLink()||(dirStat.mode&0o077)!==0||dir===root||dir.startsWith(root+sep))throw Error('Private proposal directory required.')
 const git=(args:string[],maxBuffer=1_000_000)=>execFileSync('git',['-C',root,...args],{maxBuffer,timeout:5000,stdio:['ignore','pipe','pipe']})
 const command=(args:string[])=>git(args).toString('utf8').trim()
 const sources=()=>{
  if(command(['rev-parse','--show-toplevel'])!==root||!canonicalRemotes.has(command(['remote','get-url','origin']))||command(['rev-parse','HEAD^{commit}'])!==config.revision)throw Error('Canonical source pin changed.')
  const tree=command(['rev-parse',config.revision+'^{tree}']);if(!gitHash(tree))throw Error('Invalid source tree.')
  const files=git(['ls-tree','-r','-z',config.revision]).toString('utf8').split('\0').filter(Boolean).flatMap(line=>{const m=/^100(?:644|755) blob ([0-9a-f]{40})\t(.+)$/.exec(line);return m&&allowedSystemSource(m[2])?[{path:m[2],blob:m[1]}]:[]})
  if(!files.length)throw Error('Pinned source inventory is empty.')
  if(files.length>MAX_SYSTEM_SOURCE_FILES)throw Error('Pinned source inventory exceeds the '+MAX_SYSTEM_SOURCE_FILES+'-file capacity.')
  if(new Set(files.map(f=>f.path)).size!==files.length)throw Error('Pinned source inventory contains duplicate paths.')
  return {schema:'ourstudio.protected-source-project.v1',id:SYSTEM_PROJECT_ID,name:'OurStudio',repository:SYSTEM_PROJECT_REPO,revision:config.revision,tree,protected:true,files,mode:config.mode} as const satisfies SystemProject
 }
 const file=(revision:string,path:string):SourceFile|null=>{
  const project=sources();if(revision!==project.revision||!allowedSystemSource(path))return null
  const ref=project.files.find(f=>f.path===path);if(!ref)return null
  const size=Number(command(['cat-file','-s',ref.blob]));if(!Number.isSafeInteger(size)||size<0||size>MAX_SYSTEM_SOURCE_BYTES)return null
  const bytes=git(['cat-file','blob',ref.blob],MAX_SYSTEM_SOURCE_BYTES+1),text=bytes.toString('utf8')
  if(!Buffer.from(text,'utf8').equals(bytes)||bytes.byteLength!==size||sourceBlob(bytes)!==ref.blob||text.includes('\0'))return null
  return {schema:'ourstudio.protected-source-file.v1',revision,tree:project.tree,path,blob:ref.blob,text}
 }
 function readProposal(path:string){const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);try{return readFileSync(fd,'utf8')}finally{closeSync(fd)}}
 function stage(uid:string,change:SourceChange,neoReceipt?:DojoSourceReceipt):SourceProposal|null{
  const base=file(change.revision,change.path)
  if(!base||base.tree!==change.tree||base.blob!==change.blob)return null
  const candidate=applyScopedSourceChange(base.text,change);if(candidate===null)return null
  const ownerKey=digest(uid),candidateSha256=digest(candidate);if(neoReceipt&&(!readDojoSourceReceipt(neoReceipt,change)||neoReceipt.beforeSha256!==digest(base.text)||neoReceipt.afterSha256!==candidateSha256))return null
  const id=digest(JSON.stringify({ownerKey,change,candidateSha256,...(neoReceipt?{neoReceiptId:neoReceipt.id}:{})}))
  const receipt:SourceProposal={schema:'ourstudio.protected-source-proposal.v1',id,revision:base.revision,tree:base.tree,path:base.path,blob:base.blob,candidateSha256,status:'staged-not-applied',next:'compile-and-review'}
  const record=JSON.stringify({receipt,ownerKey,change,candidate,...(neoReceipt?{neoReceipt}:{})}),path=join(dir,id+'.json')
  try{const fd=openSync(path,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);try{writeFileSync(fd,record,'utf8');fsyncSync(fd)}finally{closeSync(fd)}}catch(e){if((e as NodeJS.ErrnoException).code!=='EEXIST')throw e}
  if(readProposal(path)!==record)throw Error('Source proposal readback does not match.')
  // Recheck source binding after persistence. A historical proposal never claims an applied change.
  if(sources().tree!==base.tree)throw Error('Source pin changed.')
  return receipt
 }
 function readStaged(uid:string,id:string):StagedSourceRecord|null{
  if(!/^[a-f0-9]{64}$/.test(id))return null
  try{const raw=JSON.parse(readProposal(join(dir,id+'.json'))),ownerKey=digest(uid),change=raw.change as SourceChange;if(raw.ownerKey!==ownerKey||raw.receipt?.id!==id)return null
   const base=file(change.revision,change.path);if(!base||base.tree!==change.tree||base.blob!==change.blob)return null
   const candidate=applyScopedSourceChange(base.text,change);if(candidate===null||raw.candidate!==candidate||digest(candidate)!==raw.receipt.candidateSha256||digest(JSON.stringify({ownerKey,change,candidateSha256:digest(candidate),...(raw.neoReceipt?{neoReceiptId:raw.neoReceipt.id}:{})}))!==id)return null
   const expected=stage(uid,change,raw.neoReceipt);if(!expected||JSON.stringify(expected)!==JSON.stringify(raw.receipt))return null
   return {receipt:expected,change,candidate,...(raw.neoReceipt?{neoReceipt:raw.neoReceipt}:{})}
  }catch{return null}
 }
 return {project:sources,file,stage,readStaged}
}
