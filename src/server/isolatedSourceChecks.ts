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
