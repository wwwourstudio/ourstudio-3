import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,realpathSync,readdirSync,statSync} from 'node:fs'
import {dirname,join} from 'node:path'
export type SourceCheck={name:'typecheck'|'tests'|'build';passed:boolean;outputSha256:string}
export type IsolatedChecks={kind:'owner-local-macos-seatbelt';run(checkout:string,privateTmp:string):SourceCheck[]}
const digest=(x:string|Buffer)=>createHash('sha256').update(x).digest('hex')
const quote=(s:string)=>JSON.stringify(s)
/** A credential-free, loopback-only owner-local process. No shell, package scripts,
 * dynamic command arguments, ambient environment, source or Git writes. macOS only;
 * unavailable elsewhere instead of running unconfined. */
export function createMacIsolatedSourceChecks(config:{nodeExecutable:string;dependencies:string;gitExecutable?:string}):IsolatedChecks{
 if(process.platform!=='darwin'||!existsSync('/usr/bin/sandbox-exec'))throw Error('No qualified macOS isolation.')
 const node=realpathSync(config.nodeExecutable),dependencies=realpathSync(config.dependencies),nativeGit=realpathSync(config.gitExecutable??['/Applications/Xcode.app/Contents/Developer/usr/bin/git','/Library/Developer/CommandLineTools/usr/bin/git'].find(existsSync)??'/usr/bin/git'),gitTools=dirname(dirname(nativeGit))
 if(!['/Applications/Xcode.app/Contents/Developer/usr','/Library/Developer/CommandLineTools/usr'].includes(gitTools))throw Error('Qualified native Git test tool unavailable.')
 if(!statSync(node).isFile()||!statSync(dependencies).isDirectory())throw Error('Trusted toolchain unavailable.')
 const tool=(p:string)=>{const path=realpathSync(join(dependencies,p));if(!path.startsWith(dependencies+'/'))throw Error('Tool outside dependency snapshot.');return path}
 const ts=tool('typescript/bin/tsc'),tsx=tool('tsx/dist/loader.mjs'),vite=tool('vite/bin/vite.js')
 return {kind:'owner-local-macos-seatbelt',run(checkout,privateTmp){
  const root=realpathSync(checkout),tmp=realpathSync(privateTmp)
  const home=join(tmp,'home');mkdirSync(home,{mode:0o700});const dist=join(root,'dist');mkdirSync(dist,{recursive:true});const cache=join(tmp,'cache');mkdirSync(cache)
  const ancestors=new Set<string>();for(const path of [node,root,tmp,dependencies,nativeGit])for(let p=dirname(path);;p=dirname(p)){ancestors.add(p);if(p==='/')break}
  const ancestorRules=[...ancestors].map(p=>'(literal '+quote(p)+')').join(' ')
  const profile=`(version 1) (deny default) (allow process-fork) (allow process-exec) (allow sysctl-read) (allow signal (target self)) (allow mach-lookup (global-name "com.apple.system.logger")) (allow file-read-metadata) (allow file-read-data ${ancestorRules} (subpath ${quote(root)}) (subpath ${quote(dependencies)}) (subpath ${quote(gitTools)}) (subpath ${quote(tmp)}) (literal ${quote(node)}) (subpath "/System/Library") (subpath "/usr/lib") (subpath "/usr/share/icu") (literal "/dev/null") (literal "/dev/urandom") (literal "/dev/random")) (allow file-write* (subpath ${quote(tmp)}) (subpath ${quote(dist)}) (literal "/dev/null")) (deny network*) (allow network-bind (local ip "localhost:*")) (allow network-inbound (local ip "localhost:*")) (allow network-outbound (remote ip "localhost:*"))`
  const env={OURSTUDIO_ISOLATED_SOURCE_CHECKS:'1',PATH:dirname(nativeGit)+':/usr/bin:/bin',HOME:home,TMPDIR:tmp,TMP:tmp,TEMP:tmp,XDG_CACHE_HOME:cache,NODE_ENV:'test',CI:'1',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_TERMINAL_PROMPT:'0'}
  // Prove the sandbox runner rejects external file/network attempts and admits local loopback before admitting source.
  const probe=spawnSync('/usr/bin/sandbox-exec',['-p',profile,node,'-e',`const fs=require('node:fs'),net=require('node:net');try{fs.writeFileSync(${JSON.stringify(join(root,'.git','isolation-probe'))},'x');process.exit(2)}catch{};try{fs.readFileSync('/etc/passwd');process.exit(3)}catch{};const server=net.createServer(c=>c.end());server.on('error',()=>process.exit(7));server.listen(0,'127.0.0.1',()=>{const local=net.connect(server.address().port,'127.0.0.1');local.on('error',()=>process.exit(8));local.on('connect',()=>{local.destroy();server.close();const s=net.connect(9,'192.0.2.1');s.once('connect',()=>process.exit(4));s.once('error',e=>process.exit(['EPERM','EACCES'].includes(e.code)?0:5));});});setTimeout(()=>process.exit(6),1500)`],{env,cwd:root,timeout:5000,stdio:['ignore','pipe','pipe']})
  if(probe.status!==0)throw Error('Isolation probe failed; no candidate execution.')
  const tests=readdirSync(join(root,'tests')).filter(f=>/^[A-Za-z0-9_.-]+\.test\.ts$/.test(f)).sort().map(f=>join('tests',f));if(!tests.length)throw Error('No fixed test inventory.')
  const commands:[SourceCheck['name'],string[]][]=[['typecheck',[ts,'--noEmit']],['tests',['--import',tsx,'--test',...tests]],['build',[vite,'build','--configLoader','runner']]]
  const results:SourceCheck[]=[];for(const [name,args] of commands){const result=spawnSync('/usr/bin/sandbox-exec',['-p',profile,node,...args],{env:{...env,NODE_ENV:name==='build'?'production':'test'},cwd:root,timeout:120_000,maxBuffer:8_000_000,stdio:['ignore','pipe','pipe']});const output=Buffer.concat([result.stdout??Buffer.alloc(0),result.stderr??Buffer.alloc(0)]);results.push({name,passed:result.status===0&&!result.error,outputSha256:digest(output)});if(result.status!==0||result.error)break}
  return results
 }}
}

/** Exact source candidate-only production build. Same fixed trusted Vite tool as
 * the owner promotion checks, with tighter confinement and disposable output.
 * Never runs browser code, package scripts, deployment or provider operations. */
export async function runConfinedCandidateBuild(root:string,dependencyRoot:string,manifest:import('./localSourceDiagnostics.ts').ExactSourceManifest,candidate:import('../dojoSourceLeafPlan.ts').LeafCandidate|import('../mixedSourceAssemblyProof.ts').GlslLoaderCandidate|import('../mixedSourceAssemblyProof.ts').ReviewedArtifactModuleCandidate,receipt:import('../dojoSourceLeafPlan.ts').LeafCompileReceipt|import('../mixedSourceAssemblyProof.ts').GlslLoaderCompileReceipt|import('../mixedSourceAssemblyProof.ts').ReviewedArtifactModuleCompileReceipt,signal:AbortSignal):Promise<import('../dojoSourceLeafPlan.ts').CandidateProductionBuild|null>{
 if(process.platform!=='darwin'||signal.aborted||receipt.status!=='clean'||receipt.productionBuild||!existsSync('/usr/bin/sandbox-exec'))return null
 const fs=await import('node:fs'),{tmpdir}=await import('node:os'),{verifyExactLocalSource}=await import('./localSourceDiagnostics.ts'),{reserveSharedLocalCompiler,runReservedLocalCompiler}=await import('./confinedHomeSsr.ts'),{leafCandidateIdentity,validLeafCompileReceipt,validLeafCandidate}=await import('../dojoSourceLeafPlan.ts')
 let tmp:string|undefined,lease:import('./confinedHomeSsr.ts').SharedCompilerLease|null=null
 try{
  const source=realpathSync(root),deps=realpathSync(dependencyRoot),node=realpathSync(process.execPath),vite=realpathSync(join(deps,'vite/bin/vite.js')),lock=fs.readFileSync(join(source,'package-lock.json')),pkg=JSON.parse(fs.readFileSync(join(deps,'vite/package.json'),'utf8'))
  let candidatePaths:string[]
  if(candidate.schema==='ourstudio.curated-glsl-loader-candidate.v1'&&receipt.schema==='ourstudio.curated-glsl-loader-compile.v1'){
   const {validCuratedGlslLoaderCompileReceipt}=await import('../mixedSourceAssemblyProof.ts')
   if(!await validCuratedGlslLoaderCompileReceipt(receipt,candidate)||candidate.data.sourceRevision!==manifest.revision||candidate.data.sourceTree!==manifest.tree||receipt.manifestDigest!==digest(JSON.stringify([...manifest.files].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)))||candidate.data.files.length!==81||candidate.modules.length!==2||candidate.importers.edits.length!==2)return null
   if([...candidate.data.files,...candidate.modules].some(f=>!manifest.files.some(row=>row.path===f.path&&row.sha===f.blob&&row.mode===f.mode))||candidate.files.some(f=>!manifest.files.some(row=>row.path===f.path&&row.sha===f.afterBlob)))return null
   candidatePaths=[...candidate.data.files.map(f=>f.path),...candidate.modules.map(f=>f.path),...candidate.importers.edits.map(f=>f.path)]
  }else if(candidate.schema==='ourstudio.reviewed-artifact-module-candidate.v1'&&receipt.schema==='ourstudio.reviewed-artifact-module-compile.v1'){
   const {validReviewedArtifactModuleCompileReceipt}=await import('../mixedSourceAssemblyProof.ts')
   if(!await validReviewedArtifactModuleCompileReceipt(receipt,candidate)||candidate.sourceRevision!==manifest.revision||candidate.sourceTree!==manifest.tree||receipt.manifestDigest!==digest(JSON.stringify([...manifest.files].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)))||candidate.modules.length!==3)return null
   if(candidate.modules.some(f=>!manifest.files.some(row=>row.path===f.path&&row.sha===f.blob&&row.mode===f.mode))||candidate.files.some(f=>!manifest.files.some(row=>row.path===f.path&&row.sha===f.afterBlob)))return null
   candidatePaths=[...candidate.modules.map(f=>f.path),...candidate.importers.edits.map(f=>f.path)]
  }else if((candidate.schema==='ourstudio.source-leaf-candidate.v1'||candidate.schema==='ourstudio.source-leaf-candidate.v2')&&receipt.schema==='ourstudio.source-leaf-compile.v1'){
   if(!validLeafCandidate(candidate)||!validLeafCompileReceipt(receipt)||candidate.revision!==manifest.revision||candidate.tree!==manifest.tree||receipt.revision!==manifest.revision||receipt.tree!==manifest.tree||receipt.candidateDigest!==digest(leafCandidateIdentity(candidate)))return null
   candidatePaths=candidate.edits.map(e=>e.path)
  }else return null
  if(!verifyExactLocalSource(source,manifest)||realpathSync(join(source,'node_modules'))!==deps||!lock.equals(fs.readFileSync(join(dirname(deps),'package-lock.json')))||JSON.parse(lock.toString('utf8')).packages?.['node_modules/vite']?.version!==pkg.version||pkg.bin?.vite!=='bin/vite.js'||!/^\d+\.\d+\.\d+$/.test(pkg.version)||!vite.startsWith(deps+'/')||!statSync(vite).isFile())return null
  const pinned=['vite.config.ts','package.json','package-lock.json','tsconfig.json','src/plannerContract.ts','src/server/renderStageContract.ts','src/firebaseTarget.ts','src/server/axiom/plan.mjs','src/server/axiom/saved-templates.json','index.html']
  if(pinned.some(p=>!manifest.files.some(f=>f.path===p))||candidatePaths.some(path=>pinned.includes(path)||path.endsWith('.css')||/\.(?:config|config\.[cm]?[jt]s)$/.test(path))||manifest.files.some(f=>/(?:^|\/)\.(?:env|env\.(?!example$).+)$/.test(f.path)||f.path.endsWith('.css')&&/@(?:plugin|config|source)\b/i.test(fs.readFileSync(join(source,f.path),'utf8'))))return null
  lease=await reserveSharedLocalCompiler(deps,signal);if(!lease||signal.aborted||!verifyExactLocalSource(source,manifest))return null
  tmp=realpathSync(fs.mkdtempSync(join(tmpdir(),'ourstudio-candidate-build-')));const home=join(tmp,'home'),out=join(tmp,'artifact');mkdirSync(home,{mode:0o700});mkdirSync(out,{mode:0o700})
  const ancestors=new Set<string>();for(const item of [node,source,tmp,deps])for(let p=dirname(item);;p=dirname(p)){ancestors.add(p);if(p==='/')break}
  const profile=`(version 1) (deny default) (allow process-fork) (allow process-exec (literal ${quote(node)})) (allow sysctl-read) (allow signal (target self)) (allow mach-lookup (global-name "com.apple.system.logger")) (allow file-read-metadata) (allow file-read-data ${[...ancestors].map(p=>'(literal '+quote(p)+')').join(' ')} (subpath ${quote(source)}) (subpath ${quote(deps)}) (subpath ${quote(tmp)}) (literal ${quote(node)}) (subpath "/System/Library") (subpath "/usr/lib") (subpath "/usr/share/icu") (literal "/dev/null") (literal "/dev/urandom") (literal "/dev/random")) (allow file-write* (subpath ${quote(tmp)}) (literal "/dev/null")) (deny network*)`
  const env={PATH:'/usr/bin:/bin',HOME:home,TMPDIR:tmp,TMP:tmp,TEMP:tmp,XDG_CACHE_HOME:tmp,LANG:'C',LC_ALL:'C',NO_COLOR:'1',CI:'1',NODE_ENV:'production'}
  const run=(args:string[],timeout:number)=>runReservedLocalCompiler(lease!,'/usr/bin/sandbox-exec',['-p',profile,node,...args],{cwd:source,env,signal,timeout,maxBuffer:8_000_000})
  const probe=await run(['-e',`const fs=require('fs'),net=require('net'),cp=require('child_process');try{fs.readFileSync('/etc/passwd');process.exit(2)}catch{};try{fs.writeFileSync(${quote(join(source,'.build-isolation-probe'))},'x');process.exit(3)}catch{};try{fs.writeFileSync(${quote(join(deps,'.build-isolation-probe'))},'x');process.exit(4)}catch{};if(!cp.spawnSync('/usr/bin/true').error)process.exit(5);const s=net.createServer();s.on('error',e=>process.exit(['EPERM','EACCES'].includes(e.code)?0:6));s.listen(0,'127.0.0.1',()=>process.exit(7));setTimeout(()=>process.exit(8),700)`],5000)
  if(probe?.code!==0||signal.aborted)return null
  const result=await run([vite,'build','--mode','production','--configLoader','runner','--outDir',out,'--emptyOutDir'],120000)
  if(!result||signal.aborted||!verifyExactLocalSource(source,manifest))return null
  const common={schema:'ourstudio.candidate-production-build.v1' as const,candidateDigest:receipt.candidateDigest,compilerOutputDigest:receipt.outputDigest,manifestDigest:digest(JSON.stringify([...manifest.files].sort((a,b)=>a.path.localeCompare(b.path)).map(f=>[f.path,f.mode,f.sha]))),toolVersion:pkg.version as string,outputDigest:digest(result.stdout+'\0'+result.stderr),publishAuthorized:false as const}
  if(result.code!==0)return {...common,status:'failed',exitCode:result.code}
  function inspect(){const h=createHash('sha256');let files=0,bytes=0,hasIndex=false;function scan(rel:string){for(const name of readdirSync(join(out,rel)).sort()){const path=rel?rel+'/'+name:name,absolute=join(out,path),st=fs.lstatSync(absolute);if(st.isSymbolicLink()||!/^[-A-Za-z0-9_./~]+$/.test(path))throw Error('Unexpected artifact path');if(st.isDirectory()){scan(path);continue}if(!st.isFile()||++files>10000||st.size>32_000_000||(bytes+=st.size)>128_000_000)throw Error('Artifact limit');if(path==='index.html'&&st.size>0)hasIndex=true;h.update(JSON.stringify([path,st.size,digest(fs.readFileSync(absolute))])).update('\0')}}scan('');if(!hasIndex||files<2)throw Error('Incomplete artifact');return {artifactDigest:h.digest('hex'),files,bytes}}
  const artifact=inspect();if(JSON.stringify(artifact)!==JSON.stringify(inspect())||signal.aborted||!verifyExactLocalSource(source,manifest))return null
  return {...common,status:'verified',exitCode:0,...artifact}
 }catch{return null}finally{try{if(tmp)fs.rmSync(tmp,{recursive:true,force:true})}finally{lease?.release()}}
}
