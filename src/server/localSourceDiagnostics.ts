import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {lstatSync,readFileSync,readdirSync,realpathSync} from 'node:fs'
import {join,basename,dirname} from 'node:path'
import {gitHash} from '../protectedSystemProject.ts'
import {ownerCiImportPath} from '../ownerCiImport.ts'
import {validSourceDiagnostics,sourceDiagnosticPath,type OwnerSourceDiagnostics,type SourceDiagnostic} from '../ownerSourceDiagnostics.ts'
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
export function createLocalSourceDiagnostics(root:string,dependencyRoot:string,readManifest:()=>Promise<ExactSourceManifest|null>,dependencyLockPath=join(dirname(dependencyRoot),'package-lock.json')){
 return async(signal:AbortSignal):Promise<OwnerSourceDiagnostics|null>=>{
  if(signal.aborted||!gitHash(basename(root))||realpathSync(root)!==root||realpathSync(join(root,'node_modules'))!==realpathSync(dependencyRoot))return null
  const manifest=await readManifest();if(!manifest||manifest.revision!==basename(root)||!verifyExactLocalSource(root,manifest)||signal.aborted)return null
  const sourceLock=readFileSync(join(root,'package-lock.json'));if(!sourceLock.equals(readFileSync(dependencyLockPath)))return null
  const packageLock=JSON.parse(sourceLock.toString('utf8')),compilerPackage=JSON.parse(readFileSync(join(dependencyRoot,'typescript/package.json'),'utf8'));if(!packageLock.packages?.['node_modules/typescript']||packageLock.packages['node_modules/typescript'].version!==compilerPackage.version||compilerPackage.bin?.tsc!=='./bin/tsc')return null
  const tsc=realpathSync(join(dependencyRoot,'typescript/bin/tsc'));if(!tsc.startsWith(realpathSync(dependencyRoot)+'/')||!lstatSync(tsc).isFile())return null
  const result=await new Promise<{code:number;stdout:string;stderr:string}|null>(resolve=>execFile(process.execPath,[tsc,'--pretty','false','--noEmit','--project','tsconfig.json'],{cwd:root,env:{PATH:dirname(process.execPath)+':/usr/bin:/bin',LANG:'C',LC_ALL:'C',NO_COLOR:'1',CI:'1'},signal,timeout:10000,maxBuffer:256_000,encoding:'utf8'},(e,stdout,stderr)=>resolve(e&&typeof e.code!=='number'?null:{code:e?Number(e.code):0,stdout,stderr})))
  if(!result||signal.aborted||!verifyExactLocalSource(root,manifest))return null;const after=await readManifest();if(!after||after.revision!==manifest.revision||after.tree!==manifest.tree||signal.aborted)return null
  const parsed=parseSourceCompilerOutput(result.code,result.stdout,result.stderr);if(!parsed||parsed.diagnostics.some(d=>!manifest.files.some(f=>f.path===d.path)))return null
  const receipt={schema:'ourstudio.owner-source-diagnostics.v1',revision:manifest.revision,tree:manifest.tree,files:manifest.files.length,...parsed,compiler:'typescript-noemit',outputDigest:digest(result.stdout+'\0'+result.stderr),sourceChanged:false};return validSourceDiagnostics(receipt)?receipt:null
 }
}
