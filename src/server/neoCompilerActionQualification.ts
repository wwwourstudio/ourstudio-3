import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,lstatSync,mkdtempSync,mkdirSync,readFileSync,realpathSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {dirname,join,posix} from 'node:path'
import {compilerGeneratedImportSpec} from '../ownerSourceDiagnostics.ts'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {allowedSystemSource} from '../protectedSystemProject.ts'
import {verifyExactLocalSource,runLocalNoEmit,type ExactSourceManifest} from './localSourceDiagnostics.ts'
import {bindCompilerEditGraph,verifyCompilerEditGraph,type CompilerEditPlan,type CompilerSnapshot} from './neoCompilerEdits.ts'

const obj=(x:unknown):x is Record<string,any>=>!!x&&typeof x==='object'&&!Array.isArray(x)
const sha=(s:Buffer)=>createHash('sha256').update(s).digest('hex')
type Request={path:string;code:number;line:number;column:number}
type ActionReceipt={plan:CompilerEditPlan;compilerSha256:string;sourceChanged:false;authority:'qualification-only'}
/** Real native TypeScript LSP. Read-only immutable source; Mac deny-default
 * sandbox, network denied, no ambient credentials. No user-provided tool
 * invocation, command execution, workspace resource operations or writes.
 * Qualification harness only: no browser API or publication authority. */
export async function qualifyNeoCompilerAction(root:string,deps:string,manifest:ExactSourceManifest,request:Request,signal:AbortSignal):Promise<ActionReceipt|null>{
 if(process.platform!=='darwin'||!existsSync('/usr/bin/sandbox-exec')||signal.aborted||!allowedSystemSource(request.path)||!manifest.files.some(f=>f.path===request.path)||!Number.isSafeInteger(request.line)||request.line<1||!Number.isSafeInteger(request.column)||request.column<1||!Number.isSafeInteger(request.code)||!verifyExactLocalSource(root,manifest))return null
 let temp:string|undefined
 try{
  deps=realpathSync(deps);if(realpathSync(join(root,'node_modules'))!==deps)return null
  const executable=realpathSync(join(deps,'@typescript/typescript-darwin-arm64/lib/tsc')),pkg=JSON.parse(readFileSync(join(deps,'typescript/package.json'),'utf8')),native=JSON.parse(readFileSync(join(deps,'@typescript/typescript-darwin-arm64/package.json'),'utf8'))
  if(process.arch!=='arm64'||!executable.startsWith(deps+'/')||!lstatSync(executable).isFile()||pkg.version!==native.version)return null
  const compilerSha256=sha(readFileSync(executable)),snapshot:CompilerSnapshot={revision:manifest.revision,tree:manifest.tree,files:manifest.files.filter(f=>allowedSystemSource(f.path)).map(f=>({path:f.path,blob:f.sha,text:readFileSync(join(root,f.path),'utf8')}))}
  const file=snapshot.files.find(f=>f.path===request.path);if(!file)return null
  temp=realpathSync(mkdtempSync(join(tmpdir(),'ourstudio-neo-lsp-')));const home=join(temp,'home');mkdirSync(home,{mode:0o700})
  const paths=new Set<string>();for(const item of [executable,root,temp,deps])for(let p=dirname(item);;p=dirname(p)){paths.add(p);if(p==='/')break}
  const q=JSON.stringify,ancestors=[...paths].map(p=>'(literal '+q(p)+')').join(' ')
  const profile=`(version 1) (deny default) (allow process-fork) (allow process-exec) (allow sysctl-read) (allow signal (target self)) (allow mach-lookup (global-name "com.apple.system.logger")) (allow file-read-metadata) (allow file-read-data ${ancestors} (subpath ${q(root)}) (subpath ${q(deps)}) (subpath ${q(temp)}) (literal ${q(executable)}) (subpath "/System/Library") (subpath "/usr/lib") (subpath "/usr/share/icu") (literal "/dev/null") (literal "/dev/urandom") (literal "/dev/random")) (allow file-write* (subpath ${q(temp)}) (literal "/dev/null")) (deny network*)`
  const child=spawn('/usr/bin/sandbox-exec',['-p',profile,executable,'--lsp','--stdio'],{cwd:root,env:{PATH:'/usr/bin:/bin',HOME:home,TMPDIR:temp,TMP:temp,TEMP:temp,XDG_CACHE_HOME:temp,LANG:'C',LC_ALL:'C'},stdio:['pipe','pipe','pipe']})
  const action=await new Promise<unknown>((resolve)=>{
   let done=false,buf=Buffer.alloc(0),received=0,errors=0,id=0,stage=0;const uri=pathToFileURL(join(root,request.path)).href,rootUri=pathToFileURL(root).href
   const finish=(result:unknown)=>{if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',abort);child.kill('SIGKILL');resolve(result)}
   const abort=()=>finish(null),timer=setTimeout(abort,10000);signal.addEventListener('abort',abort,{once:true})
   function send(message:Record<string,unknown>){if(done)return;const bytes=Buffer.from(JSON.stringify({jsonrpc:'2.0',...message}));child.stdin.write(Buffer.concat([Buffer.from('Content-Length: '+bytes.length+'\r\n\r\n'),bytes]))}
   function call(method:string,params:Record<string,unknown>){send({id:++id,method,params})}
   child.stdin.on('error',abort);child.on('error',abort);child.on('exit',abort);child.stderr.on('data',(b:Buffer)=>{errors+=b.length;if(errors>32768)abort()})
   child.stdout.on('data',(chunk:Buffer)=>{
    if(done)return;received+=chunk.length;if(received>1024*1024)return abort();buf=Buffer.concat([buf,chunk])
    try{while(!done){
     const idx=buf.indexOf('\r\n\r\n');if(idx<0){if(buf.length>8192)abort();break}
     const h=buf.subarray(0,idx).toString('ascii'),m=/^Content-Length: (\d+)(?:\r\nContent-Type: [^\r\n]+)?$/i.exec(h);if(!m)return abort()
     const n=Number(m[1]);if(!Number.isSafeInteger(n)||n<1||n>512000)return abort();if(buf.length<idx+4+n)break
     const msg=JSON.parse(buf.subarray(idx+4,idx+4+n).toString('utf8'));buf=buf.subarray(idx+4+n)
     if(!obj(msg)||msg.jsonrpc!=='2.0')return abort()
     if('method'in msg){if('id'in msg)send({id:msg.id,error:{code:-32601,message:'Client requests unsupported'}});continue}
     if(msg.id!==id||'error'in msg)return abort()
     if(stage===0){if(!obj(msg.result)||!obj(msg.result.capabilities)||msg.result.capabilities.positionEncoding!=='utf-16'||!msg.result.capabilities.codeActionProvider)return abort();stage=1;send({method:'initialized',params:{}});send({method:'textDocument/didOpen',params:{textDocument:{uri,languageId:request.path.endsWith('.tsx')?'typescriptreact':'typescript',version:1,text:file.text}}});call('textDocument/diagnostic',{textDocument:{uri}})}
     else if(stage===1){if(!obj(msg.result)||msg.result.kind!=='full'||!Array.isArray(msg.result.items))return abort();const matches=msg.result.items.filter((d:unknown)=>obj(d)&&d.source==='ts'&&d.severity===1&&d.code===request.code&&d.range?.start?.line===request.line-1&&d.range?.start?.character===request.column-1);if(matches.length!==1)return abort();stage=2;call('textDocument/codeAction',{textDocument:{uri},range:matches[0].range,context:{diagnostics:[matches[0]],only:['quickfix']}})}
     else if(stage===2){if(!Array.isArray(msg.result)||msg.result.length!==1)return abort();finish(msg.result[0])}
     else return abort()
    }}catch{abort()}
   })
   call('initialize',{processId:null,rootUri,capabilities:{textDocument:{diagnostic:{},codeAction:{codeActionLiteralSupport:{codeActionKind:{valueSet:['quickfix']}},resolveSupport:{properties:['edit']}}},workspace:{workspaceEdit:{documentChanges:false}}},workspaceFolders:[{uri:rootUri,name:'Exact source snapshot'}]})
   if(signal.aborted)abort()
  })
  if(signal.aborted||!action||sha(readFileSync(executable))!==compilerSha256||!verifyExactLocalSource(root,manifest))return null
  const plan=bindCompilerEditGraph(root,snapshot,action,request.code);if(!plan||!verifyCompilerEditGraph(snapshot,plan))return null
  return {plan,compilerSha256,sourceChanged:false,authority:'qualification-only'}
 }catch{return null}finally{if(temp)rmSync(temp,{recursive:true,force:true})}
}

/** Run the generated action in a new private exact source copy; the independent
 * full compiler must accept it. Only an existing relative-module import is
 * admitted in this first user-facing class. Never run candidate code. */
export async function qualifyLocalCompilerActionCandidate(root:string,deps:string,manifest:ExactSourceManifest,request:Request,signal:AbortSignal){
 if(request.code!==2304||signal.aborted)return null
 const result=await qualifyNeoCompilerAction(root,deps,manifest,request,signal)
 if(!result||signal.aborted||result.plan.leaves.length!==1||result.plan.leaves[0].path!==request.path)return null
 const leaf=result.plan.leaves[0]
 if(leaf.edits.length!==1)return null
 const edit=leaf.edits[0],spec=compilerGeneratedImportSpec(result.plan.title,edit.newText)
 if(edit.start!==edit.end||!spec)return null
 const target=posix.normalize(posix.join(posix.dirname(leaf.path),spec)),candidatePaths=[target,target+'.ts',target+'.tsx',target+'/index.ts',target+'/index.tsx']
 if(!target.startsWith('src/')||manifest.files.filter(f=>candidatePaths.includes(f.path)&&/\.tsx?$/.test(f.path)&&f.path!==leaf.path).length!==1)return null
 let temp:string|undefined
 try{
  temp=realpathSync(mkdtempSync(join(tmpdir(),'ourstudio-neo-candidate-')))
  const candidate=join(temp,'candidate');mkdirSync(candidate,{mode:0o700})
  const blob=(b:Buffer)=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
  const changed:ExactSourceManifest={...manifest,files:manifest.files.map(f=>f.path===leaf.path?{...f,sha:blob(Buffer.from(leaf.candidate))}:f)}
  for(const f of manifest.files){
   if(signal.aborted)return null
   const bytes=readFileSync(join(root,f.path));if(blob(bytes)!==f.sha)return null
   const out=join(candidate,f.path);mkdirSync(dirname(out),{recursive:true,mode:0o700});writeFileSync(out,f.path===leaf.path?leaf.candidate:bytes,{mode:f.mode==='100755'?0o700:0o600,flag:'wx'})
  }
  symlinkSync(realpathSync(deps),join(candidate,'node_modules'));if(!verifyExactLocalSource(candidate,changed)||!verifyExactLocalSource(root,manifest)||signal.aborted)return null
  const check=await runLocalNoEmit(candidate,realpathSync(deps),realpathSync(join(deps,'typescript/bin/tsc')),signal)
  if(!check||check.code!==0||check.stdout.trim()||check.stderr.trim()||signal.aborted||!verifyExactLocalSource(candidate,changed)||!verifyExactLocalSource(root,manifest))return null
  return {kind:'compiler-generated-import' as const,path:leaf.path,blob:leaf.blob,title:result.plan.title,addition:edit.newText,start:edit.start,candidateSha256:leaf.afterSha256,graphId:result.plan.id,compilerSha256:result.compilerSha256,status:'whole-project-typechecked-not-published' as const}
 }catch{return null}finally{if(temp)rmSync(temp,{recursive:true,force:true})}
}
