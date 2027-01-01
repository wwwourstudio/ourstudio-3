import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {realpathSync,mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,symlinkSync,existsSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {buildExactSourceModuleGraph} from '../src/server/sourceModuleGraphReader'
import {createLocalSourceModuleCreationQualifier} from '../src/server/localSourceModuleCreation'
import {newModuleIdentity,validNewModuleCandidate,type NewModuleCandidate,type NewModuleReview} from '../src/sourceModuleCreation'
import {validLeafCandidate} from '../src/dojoSourceLeafPlan'
const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
const blob=(b:Buffer)=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const revision='a'.repeat(40),tree='b'.repeat(40),ownerScope=sha('owner')
test('trusted one-new-module candidate compiled atomically; collision, symlink, stale, forgery and diagnostic controls',async t=>{
 if(process.platform!=='darwin'){t.skip('owner qualifier Mac-only');return}
 const deps=realpathSync('node_modules'),root=realpathSync(mkdtempSync(join(tmpdir(),'new-module-fixture-')))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const importer='src/components/Existing.ts',path='src/components/Generated.ts',source='export const value:number=1\n'
 const files:Record<string,Buffer>={[importer]:Buffer.from(source),'package-lock.json':readFileSync(join(dirname(deps),'package-lock.json')),'tsconfig.json':Buffer.from(JSON.stringify({compilerOptions:{target:'ES2022',module:'ESNext',moduleResolution:'bundler',strict:true,types:[],skipLibCheck:true},include:['src/**/*.ts']}))}
 const baseManifest={revision,tree,files:Object.entries(files).map(([path,b])=>({path,sha:blob(b),mode:'100644' as const}))}
 let manifest=structuredClone(baseManifest),review:NewModuleReview|null=null,symlink=false,lastDir='',readCount=0,staleAfter=false
 const materialize=async()=>{const dir=realpathSync(mkdtempSync(join(root,'snapshot-')));lastDir=dir;mkdirSync(join(dir,'src/components'),{recursive:true});for(const [p,b] of Object.entries(files))writeFileSync(join(dir,p),b);symlinkSync(deps,join(dir,'node_modules'));if(symlink)symlinkSync(join(dir,importer),join(dir,path));return {root:dir,close:()=>rmSync(dir,{recursive:true,force:true})}}
 const signal=new AbortController().signal,initial=await materialize(),g=buildExactSourceModuleGraph(initial.root,manifest,signal);initial.close();assert(g)
 const first=g.files.find(x=>x.path===importer)!.regions![0];assert.equal(first.start,0)
 const c:NewModuleCandidate={schema:'ourstudio.source-module-creation.v1',repository:'wwwourstudio/ourstudio-3',ownerScope,revision,tree,importer:{id:'source-region:'+importer+':0',path:importer,blob:blob(files[importer]),start:0,end:first.end,beforeSha256:first.sha256,replacement:"import {generated} from './Generated'\n"+source.slice(0,first.end)},creation:{expected:'absent',mode:'100644',path,content:'export const generated:number=2\n',sha256:'',blob:''}}
 function sign(candidate:NewModuleCandidate){candidate.creation.sha256=sha(candidate.creation.content);candidate.creation.blob=blob(Buffer.from(candidate.creation.content));review={ownerScope:candidate.ownerScope,revision:candidate.revision,tree:candidate.tree,path:candidate.creation.path,importerId:candidate.importer.id,candidateDigest:sha(newModuleIdentity(candidate))};return candidate}
 sign(c);assert(validNewModuleCandidate(c));assert(!validLeafCandidate(c))
 const qualify=createLocalSourceModuleCreationQualifier(deps,async()=>{readCount++;return staleAfter&&readCount>1?{...manifest,tree:'c'.repeat(40)}:manifest},async()=>review,materialize)
 const ok=await qualify(c,signal);assert.equal(ok?.status,'clean');assert.equal(ok?.candidateDigest,sha(newModuleIdentity(c)));assert.equal(ok?.createdPath,path);assert.equal(ok?.createdBlob,c.creation.blob);assert.equal(ok?.sourceChanged,false);assert.equal(ok?.publishAuthorized,false);assert.equal(existsSync(lastDir),false)
 const bad=sign({...structuredClone(c),creation:{...c.creation,content:"export const generated:number='bad'\n"}})
 const diagnostic=await qualify(bad,signal);assert.equal(diagnostic?.status,'diagnostics');assert(diagnostic?.diagnostics.some(d=>d.path===path));assert.equal(diagnostic?.publishAuthorized,false)
 sign(c);review={...review!,ownerScope:sha('other')};assert.equal(await qualify(c,signal),null)
 sign(c);assert.equal(await qualify({...c,creation:{...c.creation,content:'export const generated=0'}},signal),null)
 sign(c);assert.equal(await qualify({...c,importer:{...c.importer,beforeSha256:sha('forged')}},signal),null)
 const forged=sign({...structuredClone(c),importer:{...c.importer,beforeSha256:sha('forged')}});assert.equal(await qualify(forged,signal),null)
 sign(c);manifest={...baseManifest,files:[...baseManifest.files,{path:'src/components/generated.ts',sha:c.creation.blob,mode:'100644'}]};assert.equal(await qualify(c,signal),null)
 manifest={...baseManifest,files:[...baseManifest.files,{path:'src/Components/Other.ts',sha:c.creation.blob,mode:'100644'}]};assert.equal(await qualify(c,signal),null)
 manifest=structuredClone(baseManifest);symlink=true;assert.equal(await qualify(c,signal),null);assert.equal(existsSync(lastDir),false);symlink=false
 staleAfter=true;readCount=0;assert.equal(await qualify(c,signal),null);staleAfter=false
 const abort=new AbortController();abort.abort();assert.equal(await qualify(c,abort.signal),null)
 for(const path of ['src/components/../Generated.ts','src/components/.env.ts','src/components/Generated.tsx','src/server/Generated.ts','src/components/PrivateKey.ts','src/components/Generated.d.ts'])assert(!validNewModuleCandidate({...c,creation:{...c.creation,path}}))
 const unrelated=sign({...structuredClone(c),importer:{...c.importer,replacement:source.slice(0,first.end)+' '}});assert.equal(await qualify(unrelated,signal),null)
 const manyLines=sign({...structuredClone(c),creation:{...c.creation,content:Array.from({length:501},(_,i)=>'export const a'+i+'=1;').join('\n')}});assert(validNewModuleCandidate(manyLines));assert.equal(await qualify(manyLines,signal),null)
 const tooLarge=sign({...structuredClone(c),creation:{...c.creation,content:'x'.repeat(16001)}});assert(!validNewModuleCandidate(tooLarge))
})

test('optional route denies by default, rejects forged review/owner, and reuses existing compiler lane',async()=>{
 const {localOwnerCiApp}=await import('../src/server/localOwnerCi')
 const {createServer}=await import('node:net')
 const p=createServer();await new Promise<void>(r=>p.listen(0,'127.0.0.1',r));const port=(p.address() as any).port;await new Promise<void>(r=>p.close(()=>r()))
 const candidate:NewModuleCandidate={schema:'ourstudio.source-module-creation.v1',repository:'wwwourstudio/ourstudio-3',ownerScope,revision,tree,importer:{id:'source-region:src/components/Existing.ts:0',path:'src/components/Existing.ts',blob:'c'.repeat(40),start:0,end:1,beforeSha256:sha('a'),replacement:'b'},creation:{expected:'absent',mode:'100644',path:'src/components/Generated.ts',content:'export const x=1',sha256:sha('export const x=1'),blob:blob(Buffer.from('export const x=1'))}}
 const digest=sha(newModuleIdentity(candidate)),body={candidate,reviewDigest:digest,explicit:true}
 const authority={mode:'fixture' as const,dedicatedAdminUid:'owner',async authenticate(token:string){return {uid:token,verified:true,platformAdmin:true}},readPlatformEvidence:async()=>[],ownerCi:{async base(){return revision},async dispatch(){return null},async status(){return null}}}
 const send=(data:unknown,token='owner')=>fetch('http://127.0.0.1:'+port+'/api/admin/source-ci/qualify-module',{method:'POST',headers:{Origin:'https://ourstudio.world',Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data)})
 let server=localOwnerCiApp(authority,port).listen(port,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r))
 assert.equal((await send(body)).status,403);await new Promise<void>(r=>server.close(()=>r()))
 let calls=0,entered!:()=>void,release!:()=>void;const held=new Promise<void>(r=>entered=r),wait=new Promise<void>(r=>release=r)
 server=localOwnerCiApp(authority,port,undefined,async()=>{throw Error('Unexpected diagnostic')},undefined,undefined,async(c,review)=>{calls++;assert.equal(review.candidateDigest,digest);assert.equal(c.ownerScope,ownerScope);entered();await wait;return {schema:'ourstudio.source-module-creation-compile.v1',revision,tree,candidateDigest:digest,manifestDigest:sha('manifest'),createdPath:c.creation.path,createdBlob:c.creation.blob,importerPath:c.importer.path,importerBlob:'d'.repeat(40),status:'clean',total:0,diagnostics:[],outputDigest:sha(''),sourceChanged:false,publishAuthorized:false}}).listen(port,'127.0.0.1')
 await new Promise<void>(r=>server.once('listening',r))
 try{assert.equal((await send(body,'other')).status,403);assert.equal((await send({...body,reviewDigest:sha('forged')})).status,400);assert.equal((await send({...body,explicit:false})).status,400);assert.equal(calls,0)
 const request=send(body);await held
 const diag=await fetch('http://127.0.0.1:'+port+'/api/admin/source-ci/diagnostics',{headers:{Origin:'https://ourstudio.world',Authorization:'Bearer owner'}})
 assert.equal(diag.status,429);release();assert.equal((await request).status,200);assert.equal(calls,1)
 }finally{release();await new Promise<void>(r=>server.close(()=>r()))}
})
