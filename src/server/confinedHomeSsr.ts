import {execFile} from 'node:child_process'
import {existsSync,lstatSync,mkdtempSync,mkdirSync,readFileSync,realpathSync,rmSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {tmpdir} from 'node:os'
const sandbox='/usr/bin/sandbox-exec',q=JSON.stringify
const ancestors=(items:string[])=>{const out=new Set<string>();for(const item of items)for(let p=dirname(item);;p=dirname(p)){out.add(p);if(p==='/')break}return [...out].map(p=>`(literal ${q(p)})`).join(' ')}
const systemReads='(subpath "/System/Library") (subpath "/usr/lib") (subpath "/usr/share/icu") (literal "/dev/null") (literal "/dev/urandom") (literal "/dev/random")'
function profile(executable:string,temp:string,extra:string[],fork:boolean,literalReads:string[]=[]){const paths=[temp,...extra],reads=ancestors([executable,...paths]);return `(version 1) (deny default) ${fork?'(allow process-fork)':''} (allow process-exec (literal ${q(executable)})) (allow sysctl-read) (allow signal (target self)) (allow mach-lookup (global-name "com.apple.system.logger")) (allow file-read-metadata) (allow file-read-data ${reads} ${paths.map(p=>`(subpath ${q(p)})`).join(' ')} ${literalReads.map(p=>`(literal ${q(p)})`).join(' ')} (literal ${q(executable)}) ${systemReads}) (allow file-write* (subpath ${q(temp)}) (literal "/dev/null")) (deny network*)`}
function execute(executable:string,args:string[],cwd:string,env:Record<string,string>,policy:string,signal:AbortSignal,maxBuffer=256_000,timeout=12000){return new Promise<string|null>(resolve=>execFile(sandbox,['-p',policy,executable,...args],{cwd,env,signal,timeout,maxBuffer,encoding:'utf8'},(e,stdout,stderr)=>resolve(!e&&!stderr.trim()&&!signal.aborted?stdout:null)))}
export type SharedCompilerLease={fd?:number;release:()=>void}
type CompilerResult={code:number;stdout:string;stderr:string}
/** A detached, owned process group cannot outlive a successful receipt.
 * The hard child deadline is unchanged. Reap close, not early abort callback. */
export async function runReservedLocalCompiler(lease:SharedCompilerLease,command:string,args:string[],options:{cwd:string;env:NodeJS.ProcessEnv;signal:AbortSignal;timeout:number;maxBuffer:number}):Promise<CompilerResult|null>{
 if(options.signal.aborted)return null
 const {spawn}=await import('node:child_process')
 if(options.signal.aborted)return null
 return new Promise(resolve=>{
  let child:ReturnType<typeof spawn>
  try{child=spawn(command,args,{cwd:options.cwd,env:options.env,detached:true,shell:false,stdio:lease.fd===undefined?['ignore','pipe','pipe']:['ignore','pipe','pipe',lease.fd]})}catch{return resolve(null)}
  let stopped=false,exited=false,stdoutBytes=0,stderrBytes=0
  const stdout:Buffer[]=[],stderr:Buffer[]=[]
  const stop=()=>{if(stopped)return;stopped=true
   if(!exited&&child.pid)try{process.kill(-child.pid,'SIGKILL')}catch{try{child.kill('SIGKILL')}catch{/* Never signal an unrelated process. */}}
  }
  const timer=setTimeout(stop,options.timeout)
  const collect=(chunks:Buffer[],isError:boolean)=>(chunk:Buffer)=>{if(stopped)return;const bytes=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);if(isError)stderrBytes+=bytes.length;else stdoutBytes+=bytes.length;if(stdoutBytes>options.maxBuffer||stderrBytes>options.maxBuffer){stop();return}chunks.push(bytes)}
  child.stdout?.on('data',collect(stdout,false));child.stderr?.on('data',collect(stderr,true))
  child.once('error',()=>{stop()});child.once('exit',()=>{exited=true})
  options.signal.addEventListener('abort',stop,{once:true});if(options.signal.aborted)stop()
  child.once('close',(code,signal)=>{clearTimeout(timer);options.signal.removeEventListener('abort',stop)
   if(stopped||options.signal.aborted||code===null||signal!==null)return resolve(null)
   // The OS owns process identity. Never signal a potentially reused group ID after reaping.
   if(child.pid)try{process.kill(-child.pid,0);return resolve(null)}catch(error){if((error as NodeJS.ErrnoException).code!=='ESRCH')return resolve(null)}
   resolve({code,stdout:Buffer.concat(stdout).toString('utf8'),stderr:Buffer.concat(stderr).toString('utf8')})
  })
 })
}
/** One owner-private OS advisory lock per real dependency installation, across
 * runtime processes. Inherited lock FD survives supervisor exit until the
 * trusted compiler exits. No lockfile unlink, stale PID guessing or new scope. */
export async function reserveSharedLocalCompiler(dependencyRoot:string,signal:AbortSignal):Promise<SharedCompilerLease|null>{
 const {reserveLocalCompiler}=await import('./localSourceDiagnostics.ts'),fs=await import('node:fs')
 const deadline=performance.now()+20000,local=await reserveLocalCompiler(signal)
 if(!local)return null
 let fd:number|undefined,transferred=false
 try{
  if(signal.aborted||performance.now()>=deadline)return null
  if(process.platform!=='darwin'){transferred=true;return {release:local}}
  const parent=realpathSync(dirname(realpathSync(dependencyRoot))),dir=fs.lstatSync(parent),uid=process.getuid?.()
  if(uid===undefined||!dir.isDirectory()||dir.isSymbolicLink()||dir.uid!==uid||(dir.mode&0o077)!==0||!existsSync('/usr/bin/lockf'))return null
  const path=join(parent,'.ourstudio-native-compiler.lock')
  fd=fs.openSync(path,fs.constants.O_CREAT|fs.constants.O_RDWR|fs.constants.O_NOFOLLOW,0o600)
  const stat=fs.fstatSync(fd),named=fs.lstatSync(path)
  if(!stat.isFile()||!named.isFile()||named.isSymbolicLink()||stat.uid!==uid||(stat.mode&0o777)!==0o600||stat.nlink!==1||stat.ino!==named.ino||stat.dev!==named.dev)return null
  const remaining=Math.floor(deadline-performance.now());if(remaining<=0)return null
  const acquired=await runReservedLocalCompiler({fd,release:()=>{}},'/usr/bin/lockf',['-s','-t',String(Math.floor(remaining/1000)),'3'],{cwd:parent,env:{PATH:'/usr/bin:/bin',LANG:'C',LC_ALL:'C'},signal,timeout:remaining,maxBuffer:4096})
  const current=fs.lstatSync(path);if(acquired?.code!==0||signal.aborted||performance.now()>=deadline||current.ino!==stat.ino||current.dev!==stat.dev)return null
  const held=fd;fd=undefined;transferred=true;let released=false
  return {fd:held,release(){if(released)return;released=true;try{fs.closeSync(held)}finally{local()}}}
 }catch{return null}finally{if(!transferred){try{if(fd!==undefined)fs.closeSync(fd)}finally{local()}}}
}
function pinnedEsbuild(root:string,deps:string){try{const lock=JSON.parse(readFileSync(join(root,'package-lock.json'),'utf8')),installed=JSON.parse(readFileSync(join(deps,'esbuild/package.json'),'utf8')),arch=process.arch==='arm64'?'darwin-arm64':process.arch==='x64'?'darwin-x64':'';if(!arch||lock.packages?.['node_modules/esbuild']?.version!==installed.version||lock.packages?.['node_modules/@esbuild/'+arch]?.version!==installed.version)return null;const bin=realpathSync(join(deps,'@esbuild',arch,'bin/esbuild'));if(!bin.startsWith(deps+'/')||!lstatSync(bin).isFile())return null;return bin}catch{return null}}
/** Fixed Home read-only SSR. The candidate bundle is never loaded into this
 * process or browser. The second sandbox cannot read source/deps, invoke another
 * process, use network or write outside disposable temporary storage. */
export async function renderConfinedHome(root:string,dependencyRoot:string,signal:AbortSignal):Promise<{markup:string;bundler:string}|null>{
 if(process.platform!=='darwin'||!existsSync(sandbox)||signal.aborted)return null
 const source=realpathSync(root),deps=realpathSync(dependencyRoot),node=realpathSync(process.execPath),esbuild=pinnedEsbuild(source,deps);if(!esbuild||!existsSync(join(source,'src/components/StudioHome.tsx')))return null
 const temp=realpathSync(mkdtempSync(join(tmpdir(),'ourstudio-home-preview-'))),home=join(temp,'home'),entry=join(temp,'entry.mjs'),bundle=join(temp,'preview.cjs');mkdirSync(home,{mode:0o700})
 try{
  const env={PATH:'/usr/bin:/bin',HOME:home,TMPDIR:temp,TMP:temp,TEMP:temp,XDG_CACHE_HOME:temp,LANG:'C',LC_ALL:'C',NO_COLOR:'1',CI:'1',NODE_ENV:'production'},buildPolicy=profile(esbuild,temp,[source,deps],true,[join(dirname(deps),'package.json')]),runPolicy=profile(node,temp,[],false)
  // Independently prove the actual renderer sandbox denies private reads,
  // source writes, child process execution and local network before running it.
  const probe=`const fs=require('node:fs'),net=require('node:net'),cp=require('node:child_process');try{fs.readFileSync('/etc/passwd');process.exit(2)}catch{};try{fs.writeFileSync(${q(join(source,'.preview-isolation-probe'))},'x');process.exit(3)}catch{};const child=cp.spawnSync('/usr/bin/true'),same=cp.spawnSync(process.execPath,['-e','']);if(!child.error||!['EPERM','EACCES'].includes(child.error.code)||!same.error||!['EPERM','EACCES'].includes(same.error.code))process.exit(4);const s=net.createServer();s.once('error',e=>process.exit(['EPERM','EACCES'].includes(e.code)?0:5));s.listen(0,'127.0.0.1',()=>process.exit(6));setTimeout(()=>process.exit(7),800);`
  const proven=await execute(node,['-e',probe],temp,env,runPolicy,signal,4000,4000);if(proven===null||signal.aborted)return null
  const entryText=`import React from ${q(join(deps,'react/index.js'))};import {renderToStaticMarkup} from ${q(join(deps,'react-dom/server.node.js'))};import {StudioHome} from ${q(join(source,'src/components/StudioHome.tsx'))};const noop=()=>{};process.stdout.write(JSON.stringify({markup:renderToStaticMarkup(React.createElement(StudioHome,{readOnlyPreview:true,projects:[],authUser:null,onStart:noop,onOpenProject:noop,onRenameProject:async()=>{},onCreateNew:noop,onOpenAccount:noop,onSignOut:noop}))}));`
  writeFileSync(entry,entryText,{mode:0o600,flag:'wx'});const flags=[entry,'--bundle','--platform=node','--format=cjs','--target=node22','--jsx=automatic','--define:process.env.NODE_ENV="production"','--define:import.meta.env={"MODE":"owner-local"}','--loader:.css=empty','--loader:.svg=dataurl','--loader:.png=dataurl','--loader:.webp=dataurl','--loader:.wasm=dataurl','--legal-comments=none','--log-level=error','--outfile='+bundle]
  if(await execute(esbuild,flags,source,env,buildPolicy,signal,4000,12000)===null||signal.aborted||!existsSync(bundle)||lstatSync(bundle).size>8_000_000)return null
  const output=await execute(node,[bundle],temp,env,runPolicy,signal,256_000,10000);if(output===null||signal.aborted)return null
  const value=JSON.parse(output);if(!value||Object.keys(value).join()!=='markup'||typeof value.markup!=='string'||!value.markup.includes('data-system-home-preview')||!value.markup.trim()||Buffer.byteLength(value.markup)>200_000)return null
  const version=JSON.parse(readFileSync(join(deps,'esbuild/package.json'),'utf8')).version;if(typeof version!=='string'||!/^\d+\.\d+\.\d+$/.test(version))return null
  return {markup:value.markup,bundler:version}
 }catch{return null}finally{rmSync(temp,{recursive:true,force:true})}
}
