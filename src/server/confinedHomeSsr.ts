import {execFile} from 'node:child_process'
import {existsSync,lstatSync,mkdtempSync,mkdirSync,readFileSync,realpathSync,rmSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {tmpdir} from 'node:os'
const sandbox='/usr/bin/sandbox-exec',q=JSON.stringify
const ancestors=(items:string[])=>{const out=new Set<string>();for(const item of items)for(let p=dirname(item);;p=dirname(p)){out.add(p);if(p==='/')break}return [...out].map(p=>`(literal ${q(p)})`).join(' ')}
const systemReads='(subpath "/System/Library") (subpath "/usr/lib") (subpath "/usr/share/icu") (literal "/dev/null") (literal "/dev/urandom") (literal "/dev/random")'
function profile(executable:string,temp:string,extra:string[],fork:boolean,literalReads:string[]=[]){const paths=[temp,...extra],reads=ancestors([executable,...paths]);return `(version 1) (deny default) ${fork?'(allow process-fork)':''} (allow process-exec (literal ${q(executable)})) (allow sysctl-read) (allow signal (target self)) (allow mach-lookup (global-name "com.apple.system.logger")) (allow file-read-metadata) (allow file-read-data ${reads} ${paths.map(p=>`(subpath ${q(p)})`).join(' ')} ${literalReads.map(p=>`(literal ${q(p)})`).join(' ')} (literal ${q(executable)}) ${systemReads}) (allow file-write* (subpath ${q(temp)}) (literal "/dev/null")) (deny network*)`}
function execute(executable:string,args:string[],cwd:string,env:Record<string,string>,policy:string,signal:AbortSignal,maxBuffer=256_000,timeout=12000){return new Promise<string|null>(resolve=>execFile(sandbox,['-p',policy,executable,...args],{cwd,env,signal,timeout,maxBuffer,encoding:'utf8'},(e,stdout,stderr)=>resolve(!e&&!stderr.trim()&&!signal.aborted?stdout:null)))}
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
