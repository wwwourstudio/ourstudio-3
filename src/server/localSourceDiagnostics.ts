import {bindSourceLabelRequest,uiSourcePath,validSourceLocatorRequest,validSourceLocatorResult,sourceLocatorIdentity,type SourceLocatorRequest,type SourceLocatorResult} from '../dojoSourceLabelRequest.ts'
import {verifyStaticJsxSourceLabel} from './staticJsxSourceLabel.ts'
import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {lstatSync,readFileSync,readdirSync,realpathSync,mkdtempSync,mkdirSync,rmSync,symlinkSync,existsSync} from 'node:fs'
import {join,basename,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {MAX_SYSTEM_SOURCE_FILES,gitHash,allowedSystemSource,SYSTEM_PROJECT_ID,SYSTEM_PROJECT_REPO,type SystemProject,type SourceFile} from '../protectedSystemProject.ts'
import {ownerCiImportPath,validOwnerCiImportProof} from '../ownerCiImport.ts'
import {planUnresolvedImport} from './dojoImportRepair.ts'
import {validSourceDiagnostics,sourceDiagnosticPath,type OwnerSourceDiagnostics,type SourceDiagnostic,type DiagnosticRepairProposal} from '../ownerSourceDiagnostics.ts'
export type ExactSourceManifest={revision:string;tree:string;files:{path:string;sha:string;mode:'100644'|'100755'}[]}
const safePath=(p:unknown):p is string=>typeof p==='string'&&p.length<256&&/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(p)&&p.split('/').every(x=>x!=='.'&&x!=='..'&&x!=='node_modules')
const blob=(b:Buffer)=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const digest=(s:string)=>createHash('sha256').update(s).digest('hex')
export function parseSourceCompilerOutput(code:number,stdout:string,stderr:string):{status:'clean'|'diagnostics';total:number;diagnostics:SourceDiagnostic[]}|null{
 if(code===0)return stdout.trim()||stderr.trim()?null:{status:'clean',total:0,diagnostics:[]}
 if(code!==2&&code!==1||stderr.trim())return null
 const diagnostics:SourceDiagnostic[]=[];for(const line of stdout.split(/\r?\n/)){if(!line.trim())continue;const m=/^([^\s(]+)\((\d+),(\d+)\): error TS(\d+): (.*)$/.exec(line);if(!m){if(/^\s/.test(line))continue;return null}const path=m[1],n=Number(m[4]);if(!sourceDiagnosticPath(path)||!Number.isSafeInteger(n))return null;diagnostics.push({path,line:Number(m[2]),column:Number(m[3]),code:n,repair:n===2307&&ownerCiImportPath(path)&&/^Cannot find module ['"]\.\.?\//.test(m[5])?'relative-import':'review'})}
 return diagnostics.length?{status:'diagnostics',total:diagnostics.length,diagnostics:diagnostics.slice(0,12)}:null
}
export function verifyExactLocalSource(root:string,manifest:ExactSourceManifest){
 if(!gitHash(manifest.revision)||!gitHash(manifest.tree)||!Array.isArray(manifest.files)||manifest.files.length<1||manifest.files.length>3000||new Set(manifest.files.map(f=>f.path)).size!==manifest.files.length||!manifest.files.every(f=>safePath(f.path)&&gitHash(f.sha)&&['100644','100755'].includes(f.mode)))return false
 try{if(realpathSync(root)!==root)return false;const expected=new Map(manifest.files.map(f=>[f.path,f]));let total=0;const seen=new Set<string>();function scan(rel:string){for(const e of readdirSync(join(root,rel),{withFileTypes:true})){const p=rel?rel+'/'+e.name:e.name;if(p==='node_modules'){if(!e.isSymbolicLink())throw Error('Expected isolated dependency link');continue}if(!safePath(p)||e.isSymbolicLink())throw Error('Unexpected source path');if(e.isDirectory()){scan(p);continue}const f=expected.get(p),st=lstatSync(join(root,p));if(!f||!e.isFile()||!st.isFile()||st.size>16_000_000||Boolean(st.mode&0o111)!==(f.mode==='100755')||(total+=st.size)>64_000_000)throw Error('Unexpected source bytes');if(blob(readFileSync(join(root,p)))!==f.sha)throw Error('Source byte mismatch');seen.add(p)}}scan('');return seen.size===expected.size}catch{return false}
}
/** Read-only public canonical source materialization only when the installed runner is older.
 * No owner credentials or browser-selected command/path; exact remote tree and bytes independently checked. */
export async function materializeCanonicalSource(manifest:ExactSourceManifest,dependencyRoot:string,signal:AbortSignal):Promise<{root:string;close:()=>void}|null>{
 if(signal.aborted||!gitHash(manifest.revision)||!gitHash(manifest.tree)||manifest.files.length<1||manifest.files.length>3000||new Set(manifest.files.map(f=>f.path)).size!==manifest.files.length||!manifest.files.every(f=>safePath(f.path)&&gitHash(f.sha)&&['100644','100755'].includes(f.mode)))return null
 const folder=realpathSync(mkdtempSync(join(tmpdir(),'ourstudio-compiler-snapshot-'))),repo=join(folder,'repo.git'),root=join(folder,manifest.revision),tar=join(folder,'snapshot.tar'),close=()=>rmSync(folder,{recursive:true,force:true});
 const env={PATH:dirname(process.execPath)+':/usr/bin:/bin',HOME:folder,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_TERMINAL_PROMPT:'0',GIT_ALLOW_PROTOCOL:'https',LANG:'C',LC_ALL:'C'}
 const run=(cmd:string,args:string[],timeout=10000)=>new Promise<Buffer>((resolve,reject)=>execFile(cmd,args,{cwd:folder,env,signal,timeout,maxBuffer:2_000_000,encoding:'buffer'},(e,stdout)=>e?reject(Error('Exact source snapshot unavailable.')):resolve(stdout)))
 try{await run('/usr/bin/git',['init','--bare','--template=',repo]);await run('/usr/bin/git',['--git-dir='+repo,'-c','core.hooksPath=/dev/null','-c','protocol.allow=never','-c','protocol.https.allow=always','fetch','--depth=1','--no-tags','https://github.com/wwwourstudio/ourstudio-3.git',manifest.revision],15000);const git=(...args:string[])=>run('/usr/bin/git',['--git-dir='+repo,'-c','core.hooksPath=/dev/null',...args]);if((await git('rev-parse','FETCH_HEAD')).toString().trim()!==manifest.revision||(await git('rev-parse',manifest.revision+'^{tree}')).toString().trim()!==manifest.tree)throw Error('Git source pin mismatch');const raw=(await git('ls-tree','-r','-z',manifest.revision)).toString('utf8').split('\0').filter(Boolean);const rows=raw.map(row=>{const [meta,path]=row.split('\t'),[mode,type,sha]=meta.split(' ');return {path,sha,mode,type}});const pins=new Map(manifest.files.map(f=>[f.path,f]));if(rows.length!==pins.size||rows.some(row=>row.type!=='blob'||!safePath(row.path)||pins.get(row.path)?.sha!==row.sha||pins.get(row.path)?.mode!==row.mode))throw Error('Git source tree does not match owner manifest');await git('archive','--format=tar','--output='+tar,manifest.revision);if(lstatSync(tar).size>64_000_000)throw Error('Archive budget reached');mkdirSync(root,{mode:0o700});await run('/usr/bin/tar',['-xf',tar,'-C',root]);symlinkSync(dependencyRoot,join(root,'node_modules'));if(!verifyExactLocalSource(root,manifest)||signal.aborted)throw Error('Exact source extraction failed');return {root,close}
 }catch{close();return null}
}
/** Derive a real Neo source proposal only after one exact TypeScript import diagnostic.
 * Pinned tracked source reads only, no stage/write port; independently resolve and compare exact target. */
export async function proposeLocalDiagnosticImport(root:string,manifest:ExactSourceManifest,d:SourceDiagnostic,owner:string):Promise<DiagnosticRepairProposal|null>{
 if(d.repair!=='relative-import'||!ownerCiImportPath(d.path))return null;const files=manifest.files.filter(f=>allowedSystemSource(f.path)).map(f=>({path:f.path,blob:f.sha}));if(!files.length||files.length>MAX_SYSTEM_SOURCE_FILES)return null;const project:SystemProject={schema:'ourstudio.protected-source-project.v1',id:SYSTEM_PROJECT_ID,name:'OurStudio',repository:SYSTEM_PROJECT_REPO,revision:manifest.revision,tree:manifest.tree,protected:true,files,mode:'runtime'};const port={async project(){return project},async file(revision:string,path:string):Promise<SourceFile|null>{const f=files.find(x=>x.path===path);if(!f||revision!==manifest.revision)return null;try{const bytes=readFileSync(join(root,path)),text=bytes.toString('utf8');if(bytes.length>512000||!Buffer.from(text).equals(bytes)||blob(bytes)!==f.blob)return null;return {schema:'ourstudio.protected-source-file.v1',revision,tree:manifest.tree,path,blob:f.blob,text}}catch{return null}},async stage(){return null}}
 const p=await planUnresolvedImport(port,owner,{action:'repair-import',question:'Fix the unresolved import',revision:manifest.revision,tree:manifest.tree,path:d.path});if(!p.ok)return null;const r=p.result,proof={before:r.change.before,after:r.change.after,targetPath:r.evidence.target.path,targetBlob:r.evidence.target.blob,compiler:r.evidence.compiler,diagnostic:r.evidence.diagnostic,line:r.evidence.line,column:r.evidence.column,resolution:r.evidence.resolution};if(!validOwnerCiImportProof(proof,d.path)||r.result.status!=='checked-not-applied'||r.change.path!==d.path||r.change.revision!==manifest.revision||r.change.tree!==manifest.tree)return null;return {path:d.path,blob:r.change.blob,proof,neoReceiptId:r.result.id,candidateSha256:r.result.afterSha256,status:'module-verified-not-published'}
}
/** Mac production compiler confinement: source/deps read-only, disposable temp only writes, no network. */
type LocalCompilerRelease=()=>void
let localCompilerActive=false
const localCompilerWaiters:Array<()=>boolean>=[]
function localCompilerRelease():LocalCompilerRelease{
 let released=false
 return ()=>{if(released)return;released=true
  while(localCompilerWaiters.length){if(localCompilerWaiters.shift()!())return}
  localCompilerActive=false
 }
}
/** One active native compiler per runtime process; bounded FIFO wait is separate
 * from execution timeout. Abort or overload grants no compiler receipt. */
export async function reserveLocalCompiler(signal:AbortSignal):Promise<LocalCompilerRelease|null>{
 if(signal.aborted)return null
 if(!localCompilerActive){localCompilerActive=true;return localCompilerRelease()}
 if(localCompilerWaiters.length>=3)return null
 return new Promise(resolve=>{
  let done=false;const deadline=performance.now()+20000
  const settle=(release:LocalCompilerRelease|null)=>{
   if(done)return false;done=true;clearTimeout(timer);signal.removeEventListener('abort',cancel)
   const index=localCompilerWaiters.indexOf(admit);if(index!==-1)localCompilerWaiters.splice(index,1)
   resolve(release);return Boolean(release)
  }
  const cancel=()=>{settle(null)}
  const admit=()=>signal.aborted||performance.now()>=deadline?(cancel(),false):settle(localCompilerRelease())
  const timer=setTimeout(cancel,20000)
  localCompilerWaiters.push(admit);signal.addEventListener('abort',cancel,{once:true})
  if(signal.aborted)cancel()
 })
}
export async function runLocalNoEmit(root:string,dependencyRoot:string,tsc:string,signal:AbortSignal):Promise<{code:number;stdout:string;stderr:string}|null>{
 const {reserveSharedLocalCompiler,runReservedLocalCompiler}=await import('./confinedHomeSsr.ts');const lease=await reserveSharedLocalCompiler(dependencyRoot,signal);if(!lease)return null
 let temp:string|undefined;try{if(signal.aborted)return null;temp=realpathSync(mkdtempSync(join(tmpdir(),'ourstudio-noemit-')));const node=realpathSync(process.execPath),deps=realpathSync(dependencyRoot),home=join(temp,'home');mkdirSync(home,{mode:0o700});const args=[tsc,'--pretty','false','--noEmit','--project','tsconfig.json'],env={PATH:dirname(node)+':/usr/bin:/bin',HOME:home,TMPDIR:temp,TMP:temp,TEMP:temp,XDG_CACHE_HOME:temp,LANG:'C',LC_ALL:'C',NO_COLOR:'1',CI:'1'};let command=node,parameters=args
 if(process.platform==='darwin'){if(!existsSync('/usr/bin/sandbox-exec'))return null;const ancestors=new Set<string>();for(const item of [node,root,temp,deps])for(let p=dirname(item);;p=dirname(p)){ancestors.add(p);if(p==='/')break}const q=JSON.stringify,reads=[...ancestors].map(p=>'(literal '+q(p)+')').join(' '),profile=`(version 1) (deny default) (allow process-fork) (allow process-exec) (allow sysctl-read) (allow signal (target self)) (allow mach-lookup (global-name "com.apple.system.logger")) (allow file-read-metadata) (allow file-read-data ${reads} (subpath ${q(root)}) (subpath ${q(deps)}) (subpath ${q(temp)}) (literal ${q(node)}) (subpath "/System/Library") (subpath "/usr/lib") (subpath "/usr/share/icu") (literal "/dev/null") (literal "/dev/urandom") (literal "/dev/random")) (allow file-write* (subpath ${q(temp)}) (literal "/dev/null")) (deny network*)`;command='/usr/bin/sandbox-exec';parameters=['-p',profile,node,...args]}
 // Non-Mac execution is restricted to isolated CI fixtures; the owner runtime startup itself refuses non-Mac.
 return await runReservedLocalCompiler(lease,command,parameters,{cwd:root,env,signal,timeout:10000,maxBuffer:256_000})
 }finally{try{if(temp)rmSync(temp,{recursive:true,force:true})}finally{lease.release()}}
}
export function createLocalSourceDiagnostics(root:string,dependencyRoot:string,readManifest:()=>Promise<ExactSourceManifest|null>,dependencyLockPath=join(dirname(dependencyRoot),'package-lock.json'),refresh?:(manifest:ExactSourceManifest,dependencyRoot:string,signal:AbortSignal)=>Promise<{root:string;close:()=>void}|null>,owner='local-diagnostic-fixture'){
 return async(signal:AbortSignal,observeFailure?:(stage:import('../ownerSourceDiagnostics.ts').SourceAuditFailureStage)=>void):Promise<OwnerSourceDiagnostics|null>=>{
  type Stage=import('../ownerSourceDiagnostics.ts').SourceAuditFailureStage
  let stage:Stage='local-runner-pin',temporary:{root:string;close:()=>void}|null=null,sourceRoot=root
  const fail=()=>{if(!signal.aborted)try{observeFailure?.(stage)}catch{/* Observer cannot authorize or alter the audit. */}return null}
  try{
   if(signal.aborted||!gitHash(basename(root))||realpathSync(root)!==root||realpathSync(join(root,'node_modules'))!==realpathSync(dependencyRoot))return fail()
   stage='manifest-read';const manifest=await readManifest();if(!manifest||signal.aborted)return fail()
   stage='snapshot-refresh';if(manifest.revision!==basename(root)){if(!refresh)return fail();temporary=await refresh(manifest,dependencyRoot,signal);if(!temporary)return fail();sourceRoot=temporary.root}
   stage='source-bytes';if(basename(sourceRoot)!==manifest.revision||realpathSync(join(sourceRoot,'node_modules'))!==realpathSync(dependencyRoot)||!verifyExactLocalSource(sourceRoot,manifest)||signal.aborted)return fail()
   stage='dependency-lock';const sourceLock=readFileSync(join(sourceRoot,'package-lock.json'));if(!sourceLock.equals(readFileSync(dependencyLockPath)))return fail()
   stage='compiler-pin';const packageLock=JSON.parse(sourceLock.toString('utf8')),compilerPackage=JSON.parse(readFileSync(join(dependencyRoot,'typescript/package.json'),'utf8'));if(!packageLock.packages?.['node_modules/typescript']||packageLock.packages['node_modules/typescript'].version!==compilerPackage.version||compilerPackage.bin?.tsc!=='./bin/tsc')return fail()
   const tsc=realpathSync(join(dependencyRoot,'typescript/bin/tsc'));if(!tsc.startsWith(realpathSync(dependencyRoot)+'/')||!lstatSync(tsc).isFile())return fail()
   stage='compiler-run';const result=await runLocalNoEmit(sourceRoot,dependencyRoot,tsc,signal);if(!result||signal.aborted)return fail()
   stage='compiler-readback';if(!verifyExactLocalSource(sourceRoot,manifest))return fail()
   stage='compiler-output';const parsed=parseSourceCompilerOutput(result.code,result.stdout,result.stderr);if(!parsed||parsed.diagnostics.some(d=>!manifest.files.some(f=>f.path===d.path)))return fail()
   stage='repair-observation';const proposal=parsed.total===1&&parsed.diagnostics[0].repair==='relative-import'&&!signal.aborted?await proposeLocalDiagnosticImport(sourceRoot,manifest,parsed.diagnostics[0],owner):null;const compilerProposal=parsed.total===1&&parsed.diagnostics[0].code===2304&&!proposal&&!signal.aborted?await import('./neoCompilerActionQualification.ts').then(m=>m.qualifyLocalCompilerActionCandidate(sourceRoot,dependencyRoot,manifest,parsed.diagnostics[0],signal)):null
   stage='source-inventory';const moduleGraph=await import('./sourceModuleGraphReader.ts').then(m=>m.buildExactSourceModuleGraph(sourceRoot,manifest,signal));if(!moduleGraph||!moduleGraph.complete||signal.aborted)return fail()
   stage='source-readback';if(!verifyExactLocalSource(sourceRoot,manifest))return fail()
   stage='manifest-readback';const after=await readManifest();if(!after||after.revision!==manifest.revision||after.tree!==manifest.tree||JSON.stringify(after.files)!==JSON.stringify(manifest.files)||signal.aborted)return fail()
   stage='receipt-validation';const receipt={schema:'ourstudio.owner-source-diagnostics.v1',revision:manifest.revision,tree:manifest.tree,files:manifest.files.length,...parsed,...(proposal?{proposal}:{}),...(compilerProposal?{compilerProposal}:{}),moduleGraph,compiler:'typescript-noemit',outputDigest:digest(result.stdout+'\0'+result.stderr),sourceChanged:false};return validSourceDiagnostics(receipt)?receipt:fail()
  }catch{return fail()}finally{temporary?.close()}
 }
}

/** Locate an exact quoted public UI marker without asking the owner to guess a component.
 * Count all textual occurrences (including duplicate/unproven ones) before AST admission. */
export function locateExactLocalSource(root:string,manifest:ExactSourceManifest,request:SourceLocatorRequest):SourceLocatorResult|null{
 if(!validSourceLocatorRequest(request)||!verifyExactLocalSource(root,manifest))return null;const hits:{path:string;count:number}[]=[];let total=0,unique:{path:string;text:string;blob:string}|null=null
 const markers=request.kind==='className'?['className="'+request.before+'"']:['>'+request.before+'<','aria-label="'+request.before+'"','title="'+request.before+'"'];for(const f of manifest.files.filter(x=>uiSourcePath(x.path)&&(!('path' in request)||x.path===request.path))){const bytes=readFileSync(join(root,f.path)),text=bytes.toString('utf8');if(bytes.length>512000||!Buffer.from(text).equals(bytes))return null;const count=markers.reduce((n,m)=>n+text.split(m).length-1,0);if(!count)continue;total+=count;if(total>10000)return null;if(hits.length<12)hits.push({path:f.path,count});if(count===1)unique={path:f.path,text,blob:f.sha}}
 let status:SourceLocatorResult['status']=total===0?'not-found':total>1?'ambiguous':'unsupported';if(total===1&&unique){const typed={...request,path:unique.path},file:SourceFile={schema:'ourstudio.protected-source-file.v1',revision:manifest.revision,tree:manifest.tree,path:unique.path,blob:unique.blob,text:unique.text},change=bindSourceLabelRequest(file,typed);if(change&&verifyStaticJsxSourceLabel(file.text,typed,change))status='unique'}
 const result={schema:'ourstudio.source-locator.v1',revision:manifest.revision,tree:manifest.tree,status,hits,total,requestId:digest(sourceLocatorIdentity(request)),sourceChanged:false};return validSourceLocatorResult(result)?result:null
}
export function createLocalSourceLocator(root:string,deps:string,readManifest:()=>Promise<ExactSourceManifest|null>,refresh=materializeCanonicalSource){return async(request:SourceLocatorRequest,signal:AbortSignal):Promise<SourceLocatorResult|null>=>{if(!validSourceLocatorRequest(request)||signal.aborted)return null;const m=await readManifest();if(!m||signal.aborted)return null;let snapshot:{root:string;close:()=>void}|null=null;try{if(basename(root)!==m.revision){snapshot=await refresh(m,deps,signal);if(!snapshot)return null}const source=snapshot?.root??root,r=locateExactLocalSource(source,m,request);if(!r||signal.aborted||!verifyExactLocalSource(source,m))return null;const again=await readManifest();return !signal.aborted&&again?.revision===m.revision&&again.tree===m.tree?r:null}finally{snapshot?.close()}}}
