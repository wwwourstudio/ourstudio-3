import {build,type BuildFailure,type Message} from 'esbuild'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,realpathSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {MAX_SYSTEM_SOURCE_FILES,allowedSystemSource,applyScopedSourceChange,type SourceFile,type SourceChange,type SystemProject} from '../protectedSystemProject.ts'
import {validImportRepairRequest,type ImportRepairRequest,type ImportRepairResult} from '../dojoImportRepairContract.ts'
import type {AnyProtectedSourcePort} from './protectedGitSource.ts'
import {planDojoSourceLeaf} from './dojoSourceRunner.ts'
const busy=new WeakSet<AnyProtectedSourcePort>()
const posix=path.posix
const safeRelative=(s:string)=>/^(?:\.\.?\/)+(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+$/.test(s)&&!/\\|\?|#/.test(s)
const tsFile=(s:string)=>/\.tsx?$/.test(s)&&!s.endsWith('.d.ts')
const rootRelative=(from:string,spec:string)=>{const p=posix.normalize(posix.join(posix.dirname(from),spec));return p.startsWith('src/')?p:null}
const unique=(a:string,b:string)=>{const n=a.indexOf(b);return n>=0&&a.indexOf(b,n+1)<0}
function differsOne(a:string,b:string){
 if(a===b||Math.abs(a.length-b.length)>1)return false
 if(a.length===b.length){const i=[...a].flatMap((c,j)=>c===b[j]?[]:[j]);return i.length===1||i.length===2&&i[1]===i[0]+1&&a[i[0]]===b[i[1]]&&a[i[1]]===b[i[0]]}
 if(a.length>b.length)[a,b]=[b,a];let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(i)===b.slice(i+1)
}
/** Conservative inference: exact basename at a corrected relative path, or a
 * one-edit (including adjacent transposition) typo in the same directory.
 * Every plausible candidate is counted; ties refuse rather than choose. */
function candidates(project:SystemProject,source:SourceFile,spec:string){
 const intended=rootRelative(source.path,spec);if(!intended)return []
 const ext=posix.extname(intended);if(ext&&!['.ts','.tsx'].includes(ext))return []
 const name=posix.basename(intended,ext),dir=posix.dirname(intended)
 return project.files.filter(f=>tsFile(f.path)&&f.path!==source.path&&(!ext||posix.extname(f.path)===ext)).filter(f=>{
  const base=posix.basename(f.path,posix.extname(f.path));return base.toLowerCase()===name.toLowerCase()||posix.dirname(f.path)===dir&&differsOne(name.toLowerCase(),base.toLowerCase())
 }).map(f=>{let next=posix.relative(posix.dirname(source.path),f.path);if(!ext)next=next.slice(0,-posix.extname(next).length);if(!next.startsWith('.'))next='./'+next;return {target:f,spec:next}}).filter(x=>x.spec!==spec)
}
/** Real compiler resolver, private regular-file mirror of immutable tracked
 * paths. Only selected source and, during proof, proposed target contain code;
 * other tracked dependencies are external. No arbitrary path/alias/package
 * lookup, config, script execution, source checkout mutation or remote access. */
async function inspect(root:string,project:SystemProject,source:SourceFile,target?:SourceFile){
 const known=new Set(project.files.map(f=>f.path)),missing=new Set<string>(),resolvedTarget=new Set<string>();let unsafe=false
 const file=path.join(root,source.path);writeFileSync(file,source.text,'utf8');if(target)writeFileSync(path.join(root,target.path),target.text,'utf8')
 let errors:Message[]=[]
 try{await build({absWorkingDir:root,entryPoints:[file],bundle:true,write:false,platform:'neutral',format:'esm',logLevel:'silent',treeShaking:false,target:'es2022',tsconfigRaw:{compilerOptions:{verbatimModuleSyntax:true}},resolveExtensions:['.tsx','.ts','.jsx','.js','.mjs','.css'],plugins:[{name:'tracked-source-resolver',setup(b){b.onResolve({filter:/.*/},async a=>{
   if(a.pluginData==='ourstudio-inner-resolve')return undefined
   if(a.kind==='entry-point')return a.path===file?undefined:{errors:[{text:'Unexpected entry'}]}
   if(!a.path.startsWith('.'))return {path:a.path,external:true}
   const importer=path.relative(root,a.importer).split(path.sep).join('/');if(!known.has(importer)||!safeRelative(a.path)||!rootRelative(importer,a.path)){unsafe=true;return {path:a.path,external:true}}
   const rr=await b.resolve(a.path,{kind:a.kind,importer:a.importer,namespace:'file',resolveDir:a.resolveDir,pluginData:'ourstudio-inner-resolve'})
   if(rr.errors.length||!rr.path){if(a.kind==='import-statement'&&importer===source.path)missing.add(a.path);else unsafe=true;return undefined}
   const got=path.relative(root,rr.path).split(path.sep).join('/');if(!known.has(got)){unsafe=true;return {path:a.path,external:true}}
   if(target&&got===target.path){if(importer===source.path&&a.kind==='import-statement')resolvedTarget.add(a.path);return {path:rr.path}}
   return {path:a.path,external:true}
 })}}]})}catch(e){if(!Array.isArray((e as BuildFailure)?.errors))throw e;errors=(e as BuildFailure).errors}
 return {errors,missing,resolvedTarget,unsafe}
}
export type ImportRepairPlan={ok:true;result:ImportRepairResult}|{ok:false;reason:string}
function fail(reason:string):ImportRepairPlan{return {ok:false,reason}}
/** First natural source recipe, intentionally one selected TS leaf. An exact
 * authenticated project snapshot is necessary, never a user-supplied error. */
export async function planUnresolvedImport(port:AnyProtectedSourcePort,owner:string,request:ImportRepairRequest,onDispatch?:(neoId:string)=>void):Promise<ImportRepairPlan>{
 if(!validImportRepairRequest(request)||busy.has(port))return fail('Select one verified TypeScript source file and ask Dojo to fix its unresolved import.')
 busy.add(port);let temp:string|undefined
 try{
  const project=await port.project();if(project.revision!==request.revision||project.tree!==request.tree||!project.files.every(f=>allowedSystemSource(f.path)))return fail('Pinned source snapshot changed; refresh the source.')
  if(!project.files.length)return fail('Pinned source inventory is empty.')
  if(project.files.length>MAX_SYSTEM_SOURCE_FILES)return fail('Pinned source inventory exceeds the '+MAX_SYSTEM_SOURCE_FILES+'-file capacity.')
  if(new Set(project.files.map(f=>f.path)).size!==project.files.length)return fail('Pinned source inventory contains duplicate paths.')
  const source=await port.file(project.revision,request.path);if(!source||!tsFile(source.path)||source.tree!==project.tree||!project.files.some(f=>f.path===source.path&&f.blob===source.blob))return fail('Selected tracked TypeScript source is unavailable.')
  temp=realpathSync(mkdtempSync(path.join(tmpdir(),'ourstudio-import-repair-')))
  for(const f of project.files){const p=path.join(temp,f.path);mkdirSync(path.dirname(p),{recursive:true});writeFileSync(p,'',{flag:'wx',mode:0o600})}
  const initial=await inspect(temp,project,source)
  if(initial.unsafe||initial.errors.length!==1||initial.missing.size!==1)return fail('One exact compiler module-not-found diagnostic is required. No repair chosen.')
  const diagnostic=initial.errors[0],loc=diagnostic.location,spec=[...initial.missing][0]
  if(!loc||!safeRelative(spec)||diagnostic.text!=='Could not resolve '+JSON.stringify(spec)||path.resolve(temp,loc.file)!==path.join(temp,source.path))return fail('Compiler evidence does not identify one relative TypeScript import.')
  const before=Buffer.from(loc.lineText,'utf8').subarray(loc.column,loc.column+loc.length).toString('utf8'),quote=before[0]
  if(!['\'','"'].includes(quote)||before!==quote+spec+quote||!unique(source.text,before))return fail('The diagnosed import literal is not unique in the selected source.')
  const options=candidates(project,source,spec);if(options.length!==1)return fail(options.length?'More than one tracked module could match; choose the exact target.':'No tracked TypeScript module matches the diagnosed relative import.')
  const selection=options[0],target=await port.file(project.revision,selection.target.path)
  if(!target||target.tree!==project.tree||target.blob!==selection.target.blob)return fail('The matching target source could not be read back.')
  const change:SourceChange={revision:source.revision,tree:source.tree,path:source.path,blob:source.blob,before,after:quote+selection.spec+quote},text=applyScopedSourceChange(source.text,change)
  if(text===null)return fail('Exact one-leaf replacement did not qualify.')
  const verified=await inspect(temp,project,{...source,text},target)
  if(verified.unsafe||verified.errors.length||verified.missing.size||!verified.resolvedTarget.has(selection.spec))return fail('The replacement did not compile and resolve the exact tracked target; no candidate.')
  const result=await planDojoSourceLeaf(port,owner,change,onDispatch);if(!result)return fail('Neo source leaf or independent module compile check failed.')
  const again=await port.project();if(again.tree!==project.tree||again.revision!==project.revision||!again.files.some(f=>f.path===target.path&&f.blob===target.blob))return fail('Pinned target changed during verification.')
  return {ok:true,result:{schema:'ourstudio.dojo-import-repair.v1',change,evidence:{compiler:'esbuild-module-resolution',diagnostic:diagnostic.text,line:loc.line,column:loc.column,target:selection.target,resolution:'verified-tracked-module'},result}}
 }catch{return fail('The isolated module-resolution leaf could not qualify. Source unchanged.')}
 finally{try{if(temp)rmSync(temp,{recursive:true,force:true})}finally{busy.delete(port)}}
}
