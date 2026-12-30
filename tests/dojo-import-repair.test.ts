import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname,resolve} from 'node:path'
import express from 'express'
import {createProtectedGitSource} from '../src/server/protectedGitSource.ts'
import {planUnresolvedImport} from '../src/server/dojoImportRepair.ts'
import {readImportRepairResult,type ImportRepairRequest} from '../src/dojoImportRepairContract.ts'
import {createAdminRouter} from '../src/server/adminRoutes.ts'
import {applyScopedSourceChange} from '../src/protectedSystemProject.ts'
const original="import {value} from './moudle';\nexport const result: number = value + 1;\n"
function fixture(files:Record<string,string>){const d=mkdtempSync(join(tmpdir(),'os-import-repair-')),root=join(d,'source'),store=join(d,'proposals');mkdirSync(root);mkdirSync(store,{mode:0o700});for(const [name,text] of Object.entries(files)){const p=join(root,name);mkdirSync(dirname(p),{recursive:true});writeFileSync(p,text)}const git=(...args:string[])=>execFileSync('git',['-C',root,...args],{stdio:['ignore','pipe','pipe']}).toString().trim();git('init','-q');git('config','user.name','Synthetic');git('config','user.email','synthetic@example.test');git('remote','add','origin','https://github.com/wwwourstudio/ourstudio-3.git');git('add','.');git('commit','-qm','Synthetic fixture');const rev=git('rev-parse','HEAD'),port=createProtectedGitSource({checkout:root,proposalDirectory:store,revision:rev,mode:'fixture'}),project=port.project();return {d,root,store,git,port,project,request:{action:'repair-import',question:'Fix the unresolved import',revision:project.revision,tree:project.tree,path:'src/main.ts'} as ImportRepairRequest}}
function typecheck(root:string){const tsc=resolve('node_modules/typescript/bin/tsc');return spawnSync(process.execPath,[tsc,'--noEmit','--pretty','false','-p',join(root,'tsconfig.json')],{cwd:root,encoding:'utf8',timeout:20_000})}
const config=JSON.stringify({compilerOptions:{target:'ES2022',module:'ESNext',moduleResolution:'bundler',types:[],noEmit:true},include:['src/**/*.ts']})
test('actual disposable Git compiler failure → natural Dojo repair → real Neo receipt → staged exact candidate and successful TypeScript check',async t=>{
 const f=fixture({'src/main.ts':original,'src/module.ts':'export const value = 7;\n','tsconfig.json':config});t.after(()=>rmSync(f.d,{recursive:true,force:true}));const broken=typecheck(f.root);assert.notEqual(broken.status,0);assert.match(broken.stdout+broken.stderr,/TS2307.*moudle/)
 const plan=await planUnresolvedImport(f.port,'owner',f.request);assert(plan.ok,plan.ok?'':plan.reason);const p=plan.result,file=f.port.file(f.project.revision,'src/main.ts')!;assert.deepEqual(readImportRepairResult(p,f.project,file),p);assert.equal(p.evidence.diagnostic,'Could not resolve "./moudle"');assert.equal(p.evidence.target.path,'src/module.ts');assert.equal(p.change.before,"'./moudle'");assert.equal(p.change.after,"'./module'");assert.equal(p.result.graph[1].actor,'Neo adapter');assert.equal(p.result.graph[2].status,'unavailable');assert.equal(p.result.graph[5].status,'unavailable')
 assert.deepEqual(readdirSync(f.store),[]);assert.equal(f.git('status','--porcelain'),'');assert.equal(f.git('rev-parse','HEAD'),f.project.revision)
 const staged=f.port.stage('owner',p.change,p.result)!;assert.equal(staged.candidateSha256,p.result.afterSha256);assert.equal(f.port.readStaged!('owner',staged.id)!.candidate,applyScopedSourceChange(original,p.change));assert.equal(f.port.readStaged!('other',staged.id),null)
 const copy=join(f.d,'candidate');mkdirSync(copy);mkdirSync(join(copy,'src'));writeFileSync(join(copy,'tsconfig.json'),config);writeFileSync(join(copy,'src/main.ts'),f.port.readStaged!('owner',staged.id)!.candidate);writeFileSync(join(copy,'src/module.ts'),f.port.file(f.project.revision,'src/module.ts')!.text);const checked=typecheck(copy);assert.equal(checked.status,0,checked.stdout+checked.stderr)
 assert.equal(readFileSync(join(f.root,'src/main.ts'),'utf8'),original);assert.equal(f.git('status','--porcelain'),'');assert.equal(readImportRepairResult({...p,evidence:{...p.evidence,target:{...p.evidence.target,blob:'a'.repeat(40)}}},f.project,file),null)
})
test('ambiguous nearby modules, wrong actual exports, multiple diagnostics, duplicate literal and unsupported questions refuse without staging',async t=>{
 const fixtures:[Record<string,string>,RegExp][]=[
 [{'src/main.ts':original,'src/module.ts':'export const value=7;','src/sub/moudle.ts':'export const value=8;'},/More than one/],
 [{'src/main.ts':original,'src/module.ts':'export const wrong=7;'},/did not compile/],
 [{'src/main.ts':original+"import {a} from './othre';\nexport const z=a;",'src/module.ts':'export const value=7;','src/other.ts':'export const a=1;'},/One exact compiler/],
 [{'src/main.ts':original+"// './moudle'",'src/module.ts':'export const value=7;'},/not unique/],
 [{'src/main.ts':original,'src/other.ts':'export const value=7;'},/No tracked/],
 [{'src/main.ts':original.replace('moudle','module'),'src/module.ts':'export const value=7;'},/One exact compiler/],
 ]
 for(const [files,want] of fixtures){const f=fixture(files);t.after(()=>rmSync(f.d,{recursive:true,force:true}));const q=await planUnresolvedImport(f.port,'owner',f.request);assert(!q.ok);assert.match(q.reason,want);assert.deepEqual(readdirSync(f.store),[]);assert.equal(f.git('status','--porcelain'),'');assert(!(await planUnresolvedImport(f.port,'owner',{...f.request,question:'Rewrite all code and push'})).ok);assert(!(await planUnresolvedImport(f.port,'owner',{...f.request,tree:'b'.repeat(40)})).ok)}
})
test('wrong relative directory correction uses exact target basename and actual pinned Git bytes, not dirty working tree; outside-src import never admitted',async t=>{
 const f=fixture({'src/main.ts':original.replace('./moudle','./module'),'src/tools/module.ts':'export const value=4;'});t.after(()=>rmSync(f.d,{recursive:true,force:true}));writeFileSync(join(f.root,'src/main.ts'),'dirty source ignored');const q=await planUnresolvedImport(f.port,'owner',{...f.request,question:'fix this'});assert(q.ok,q.ok?'':q.reason);assert.equal(q.result.change.after,"'./tools/module'");assert.equal(readFileSync(join(f.root,'src/main.ts'),'utf8'),'dirty source ignored')
 const bad=fixture({'src/main.ts':original.replace('./moudle','../../etc/passwd'),'src/module.ts':'export const value=4;'});t.after(()=>rmSync(bad.d,{recursive:true,force:true}));assert(!(await planUnresolvedImport(bad.port,'owner',bad.request)).ok)
})
test('natural import repair route requires authenticated dedicated owner + current enrolled device and never stages before review',async t=>{
 const f=fixture({'src/main.ts':original,'src/module.ts':'export const value=7;'});t.after(()=>rmSync(f.d,{recursive:true,force:true}));let count=0,expire=false
 const app=express();app.use('/admin',createAdminRouter({mode:'fixture',dedicatedAdminUid:'owner',authenticate:async(token)=>({uid:token==='other'?'other':'owner',verified:true,platformAdmin:true}),readPlatformEvidence:async()=>[],protectedSource:{port:f.port,verifyDeviceSession:async(token,uid)=>{count++;return token==='no-device'||expire&&count>=3?null:{uid,verified:true,enrolled:true,expiresAt:Date.now()+60_000}}}}));const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));t.after(()=>new Promise<void>(r=>server.close(()=>r())));const endpoint='http://127.0.0.1:'+(server.address() as {port:number}).port+'/admin/system-project/dojo';const post=(token:string,body:unknown=f.request)=>fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)})
 assert.equal((await post('other')).status,403);assert.equal((await post('no-device')).status,403);assert.equal((await post('owner',{...f.request,diagnostic:'forged error'})).status,400);const r=await post('owner');assert.equal(r.status,200,await r.clone().text());const result=await r.json();assert(readImportRepairResult(result,f.project,f.port.file(f.project.revision,'src/main.ts')!));assert.deepEqual(readdirSync(f.store),[]);assert.equal(f.git('status','--porcelain'),'')
 count=0;expire=true;assert.equal((await post('owner')).status,403);assert.deepEqual(readdirSync(f.store),[])
})

test('async protected snapshot can produce the same exact read-only natural repair, never stages implicitly',async t=>{const f=fixture({'src/main.ts':original,'src/module.ts':'export const value=7;'});t.after(()=>rmSync(f.d,{recursive:true,force:true}));let writes=0;const port={project:async()=>f.port.project(),file:async(revision:string,path:string)=>f.port.file(revision,path),stage:async()=>{writes++;return null}};const planned=await planUnresolvedImport(port,'owner',f.request);assert(planned.ok,planned.ok?'':planned.reason);assert.equal(planned.result.change.after,"'./module'");assert.equal(writes,0);assert.deepEqual(readdirSync(f.store),[]);assert.equal(f.git('status','--porcelain'),'')})
