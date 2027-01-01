import {spawn} from 'node:child_process'
import {createHash, timingSafeEqual} from 'node:crypto'
import {lstat,readFile,realpath,mkdtemp,rm} from 'node:fs/promises'
import {isAbsolute,resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {encodeNativeRollup} from '../nativeChatRollup/wire.ts'
import {projectChatRollup} from '../nativeChatRollup/projection.ts'
import {validRequest,type Request} from '../nativeChatRollup/types.ts'
const sha=(s:Uint8Array)=>createHash('sha256').update(s).digest('hex')
const refusal=()=>Error('Owner-local native rollup verification refused.')
type Pin={executable:string;sha256:string;explicitOwnerApproval:true}
type RunOptions={signal:AbortSignal;isCurrent:()=>boolean}
const current=(o:RunOptions)=>!o.signal.aborted&&o.isCurrent()
async function inspect(pin:Pin){
 if(pin.explicitOwnerApproval!==true||!isAbsolute(pin.executable)||resolve(pin.executable)!==pin.executable||!/^[a-f0-9]{64}$/.test(pin.sha256)||await realpath(pin.executable)!==pin.executable)throw refusal()
 const file=await lstat(pin.executable);if(!file.isFile()||file.isSymbolicLink()||(file.mode&0o022)!==0||(file.mode&0o100)===0||file.size<1||file.size>32*1024*1024||typeof process.getuid==='function'&&file.uid!==process.getuid())throw refusal()
 if(sha(await readFile(pin.executable))!==pin.sha256)throw refusal()
}
async function invoke(pin:Pin,wire:Uint8Array,dir:string,o:RunOptions){
 if(!current(o))throw refusal();await inspect(pin);if(!current(o))throw refusal()
 const actual=await new Promise<Buffer>((ok,bad)=>{
  let settled=false,length=0;const chunks:Buffer[]=[]
  const child=spawn(pin.executable,[],{cwd:dir,env:{PATH:'/usr/bin:/bin',LANG:'C',LC_ALL:'C'},shell:false,windowsHide:true,stdio:['pipe','pipe','pipe']})
  const finish=(pass:boolean)=>{if(settled)return;settled=true;clearTimeout(timeout);clearInterval(poll);o.signal.removeEventListener('abort',abort);if(pass)ok(Buffer.concat(chunks));else{child.kill('SIGKILL');bad(refusal())}}
  const abort=()=>finish(false),timeout=setTimeout(abort,10_000),poll=setInterval(()=>{if(!current(o))abort()},50)
  o.signal.addEventListener('abort',abort,{once:true});child.on('error',abort);child.stdin.on('error',abort)
  child.stdout.on('data',(b:Buffer)=>{length+=b.length;if(length>64)abort();else chunks.push(b)})
  // Never retain or log stderr, even from a misbehaving worker.
  child.stderr.on('data',abort);child.once('close',(code,signal)=>finish(code===0&&!signal&&length===64));if(!current(o))abort();else child.stdin.end(wire)
 })
 await inspect(pin);if(!current(o))throw refusal();return actual
}
/** Explicitly installed immutable executable; one foreground request. Raw text goes only through bounded stdin and is never written to disk or logged. */
export function createNativeChatRollup(pin:Pin){
 const sealed=Object.freeze({...pin});let busy=false
 if(sealed.explicitOwnerApproval!==true)throw refusal()
 return {async capability(){await inspect(sealed);return {implementationSha256:sealed.sha256}},async run(request:Request,o:RunOptions){
  if(busy||!validRequest(request)||!current(o))throw refusal();busy=true;let directory:string|undefined
  try{
   const expected=await projectChatRollup(request);if(!current(o))throw refusal();const wire=encodeNativeRollup(request),inputSha256=sha(wire)
   directory=await realpath(await mkdtemp(join(tmpdir(),'ourstudio-native-rollup-')))
   const observed=await invoke(sealed,wire,directory,o),want=Buffer.from(expected.plan.indexDigest+expected.contentDigest,'hex')
   if(observed.length!==want.length||!timingSafeEqual(want,observed)||!current(o))throw refusal()
   return {schema:'ourstudio.native-chat-rollup.v1' as const,implementationSha256:sealed.sha256,inputSha256,outputSha256:sha(observed),nativeVerified:true as const,archiveAuthority:'client-supplied-scoped-evidence' as const,productionAuthorized:false as const,result:expected}
  }finally{if(directory)await rm(directory,{recursive:true,force:true});busy=false}
 }}
}
export type NativeChatRollupPort=ReturnType<typeof createNativeChatRollup>
