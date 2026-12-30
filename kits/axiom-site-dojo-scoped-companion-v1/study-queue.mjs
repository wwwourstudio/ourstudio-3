// Durable owner-local reviewed-study queue: one actual worker slot, no autonomous background work.
import {lstatSync,realpathSync,openSync,closeSync,existsSync,readFileSync} from 'node:fs';
import {join,resolve,isAbsolute} from 'node:path';
import {createHash,randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {availableParallelism,freemem} from 'node:os';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {OfflineRegistry} from './registry.mjs';
import {constructStudyGraph,studyCatalog,studyNode,STUDY_ID} from './study-runner.mjs';
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const MAX_ATTEMPTS=3;
export const studySlotLimit=()=>availableParallelism()>=2&&freemem()>=256*1024*1024?2:1;
const childPath=fileURLToPath(new URL('./study-queue-child.mjs',import.meta.url));
const CHILD_PIN='8a017b403ee85e525ba203496ddf4a7c940e0569ab575c7e985594fa703b92ac';
const pinnedChild=()=>{try{return lstatSync(childPath).isFile()&&!lstatSync(childPath).isSymbolicLink()&&createHash('sha256').update(readFileSync(childPath)).digest('hex')===CHILD_PIN}catch{return false}};
export const validStudyDir=dir=>{try{const s=lstatSync(dir);return isAbsolute(dir)&&realpathSync(dir)===resolve(dir)&&s.isDirectory()&&!s.isSymbolicLink()&&(s.mode&0o077)===0&&(typeof process.getuid!=='function'||s.uid===process.getuid())}catch{return false}};
function privateFile(path){if(!existsSync(path)){try{const f=openSync(path,'wx',0o600);closeSync(f)}catch(e){if(e.code!=='EEXIST')throw e}}const s=lstatSync(path);if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||(s.mode&0o077)!==0||(typeof process.getuid==='function'&&s.uid!==process.getuid()))throw Error('Private owner file required')}
const exactRevision=r=>r&&/^proj-[a-z0-9-]{4,80}$/.test(r.projectId)&&Number.isSafeInteger(r.version)&&r.version>=0&&hash(r.siteDigest);
export class StudyQueue{
 #db;#dir;#catalog;#owner;
 constructor(dir){
  if(!validStudyDir(dir)||!studyCatalog())throw Error('Study queue unavailable');
  this.#dir=dir;this.#catalog=studyCatalog();
  const path=join(dir,'reviewed-study-queue.sqlite');privateFile(path);this.#db=new DatabaseSync(path);
  try{this.#db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; PRAGMA trusted_schema=OFF;');
   this.#transaction(()=>{const v=this.#db.prepare('PRAGMA user_version').get().user_version;
    if(v===0){if(this.#db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'").get().n!==0)throw Error('Unknown queue');
     this.#db.exec("CREATE TABLE meta(id INTEGER PRIMARY KEY CHECK(id=1),owner TEXT NOT NULL) STRICT; CREATE TABLE jobs(scope TEXT NOT NULL, id TEXT NOT NULL, position INTEGER NOT NULL, spec TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('queued','reference-only','running','failed','verified')), attempt INTEGER NOT NULL CHECK(attempt BETWEEN 0 AND 3), claim TEXT, receipt TEXT, reason TEXT, PRIMARY KEY(scope,id)) STRICT; PRAGMA user_version=1;");
     this.#db.prepare('INSERT INTO meta VALUES(1,?)').run('local-'+randomBytes(16).toString('hex'));
    }else if(v!==1)throw Error('Unknown queue version');
    this.#owner=this.#db.prepare('SELECT owner FROM meta WHERE id=1').get()?.owner;if(!/^local-[a-f0-9]{32}$/.test(this.#owner))throw Error('Invalid queue owner');
   });
  }catch(e){this.#db.close();throw e}
 }
 close(){this.#db.close()}
 #transaction(fn){this.#db.exec('BEGIN IMMEDIATE');try{const v=fn();this.#db.exec('COMMIT');return v}catch(e){this.#db.exec('ROLLBACK');throw e}}
 #scope(revision){if(!validStudyDir(this.#dir)||!studyCatalog()||!exactRevision(revision))throw Error('Invalid local study scope');return digest([this.#owner,revision.projectId,revision.version,revision.siteDigest,this.#catalog.sourceCatalogSha256,this.#catalog.catalogVersion])}
 #spec(j){return digest([j.id,j.archivePosition,j.priorGraphDigest,j.priorEvidenceDigest,j.eligibility])}
 #rows(scope){return this.#db.prepare('SELECT * FROM jobs WHERE scope=? ORDER BY position').all(scope)}
 #checked(row,j){return row&&row.id===j.id&&row.position===j.archivePosition&&row.spec===this.#spec(j)&&((j.eligibility==='reference-only')=== (row.state==='reference-only'))}
 enqueue(revision){const scope=this.#scope(revision);this.#transaction(()=>{for(const j of this.#catalog.jobs){
   const old=this.#db.prepare('SELECT * FROM jobs WHERE scope=? AND id=?').get(scope,j.id);
   if(old){if(!this.#checked(old,j))throw Error('Corrupt study row');continue}
   this.#db.prepare('INSERT INTO jobs VALUES(?,?,?,?,?,0,NULL,NULL,NULL)').run(scope,j.id,j.archivePosition,this.#spec(j),j.eligibility==='reference-only'?'reference-only':'queued');
  }});return this.status(revision)}
 #registry(revision,id,attempt,requireExisting=false){
  const p=join(this.#dir,'reviewed-study-neo-'+id+'.sqlite');
  if(requireExisting&&!existsSync(p))throw Error('Missing receipt store');privateFile(p);
  const g=constructStudyGraph(this.#owner,revision,id),r=new OfflineRegistry({statePath:p,coreDir:join(this.#dir,'no-core'),pythonPath:join(this.#dir,'no-python'),studyGraph:g});
  try{
   if(!requireExisting&&r.approveStudyGraph(this.#owner).status!=='approved')throw Error('Study enrollment refused');
   const token=r.openLocalSession(g.siteId,this.#owner);if(!token)throw Error('Study session refused');
   const request=JSON.stringify({version:'axiom.site.v1',requestId:'study-'+id+'-'+attempt,siteId:g.siteId,sourceRevision:g.scopeDigest,page:'learning',component:studyNode(id),capability:STUDY_ID,kind:'proposal',inputs:{graph:g.digest},evidence:[]});
   return {r,token,request,g};
  }catch(e){r.close();throw e}
 }
 #verifySaved(revision,row){
  let x;try{if(!row.receipt)return null;const receipt=JSON.parse(row.receipt);x=this.#registry(revision,row.id,row.attempt,true);
   if(!x.r.validateReceipt(x.token,x.request,row.receipt)||receipt.outcome!=='study_original_kernel_verified'||receipt.graphDigest!==x.g.digest)return null;return receipt;
  }catch{return null}finally{x?.r.close()}
 }
 status(revision){const scope=this.#scope(revision),rows=this.#rows(scope);return {schema:'ourstudio.reviewed-study-queue.v1',scope:'owner-local-operator-only',slotLimit:studySlotLimit(),maxAttempts:MAX_ATTEMPTS,productionAuthorized:false,learnedModel:false,fullTutorialVerified:false,jobs:this.#catalog.jobs.map(j=>{
  const row=rows.find(r=>r.id===j.id);if(!row)return {id:j.id,title:j.title,url:j.url,position:j.archivePosition,state:'not-enqueued',attempt:0};
  if(!this.#checked(row,j))return {id:j.id,title:j.title,url:j.url,position:j.archivePosition,state:'blocked-corrupt',attempt:row.attempt};
  const receipt=row.state==='verified'?this.#verifySaved(revision,row):null;
  return {id:j.id,title:j.title,url:j.url,position:j.archivePosition,state:row.state==='verified'&&!receipt?'blocked-corrupt':row.state==='running'?'held-running':row.state,attempt:row.attempt,receipt:receipt?{dojoId:receipt.dojoId,neoId:receipt.neoId,instanceId:receipt.instanceId,receiptHash:receipt.receiptHash,graphDigest:receipt.graphDigest,resultHash:receipt.resultHash,stages:receipt.stages,note:receipt.note}:null,reason:row.reason}
  })}}
 advance(revision){
  const scope=this.#scope(revision);
  const claim=this.#transaction(()=>{
   if(this.#db.prepare("SELECT count(*) AS n FROM jobs WHERE state='running'").get().n!==0)return null;
   const rows=this.#rows(scope);if(rows.length!==this.#catalog.jobs.length||rows.some((row,i)=>!this.#checked(row,this.#catalog.jobs[i])))return null;
   const row=rows.find(r=>r.state==='queued');if(!row||row.attempt>=MAX_ATTEMPTS)return null;
   const token=randomBytes(32).toString('hex');
   const n=this.#db.prepare("UPDATE jobs SET state='running',attempt=attempt+1,claim=?,receipt=NULL,reason=NULL WHERE scope=? AND id=? AND state='queued'").run(token,scope,row.id).changes;
   if(n!==1)throw Error('Claim lost');return {...row,attempt:row.attempt+1,token};
  });
  if(!claim)return this.status(revision);
  let x;try{
   x=this.#registry(revision,claim.id,claim.attempt);
   const response=x.r.dispatch(x.token,x.request);
   if(!response.receipt||!x.r.validateReceipt(x.token,x.request,JSON.stringify(response.receipt))||response.replayed)throw Error('Uncertain study outcome');
   const ok=response.reason==='study_original_kernel_verified';
   if(!ok&&!['study_worker_failed','study_result_invalid','study_pins_unavailable'].includes(response.reason))throw Error('Uncertain study outcome');
   this.#transaction(()=>{const n=this.#db.prepare("UPDATE jobs SET state=?,receipt=?,reason=?,claim=NULL WHERE scope=? AND id=? AND state='running' AND claim=? AND attempt=?").run(ok?'verified':'failed',JSON.stringify(response.receipt),response.reason,scope,claim.id,claim.token,claim.attempt).changes;if(n!==1)throw Error('Claim changed')});
  }catch{/* held-running deliberately remains: an ambiguous claim never automatically reruns */}
  finally{x?.r.close()}
  return this.status(revision)
 }
 async advanceBatch(revision){
  if(!pinnedChild())throw Error('Study child pin unavailable');
  const scope=this.#scope(revision),limit=studySlotLimit(),started=Date.now();
  const claims=this.#transaction(()=>{
   if(this.#db.prepare("SELECT count(*) AS n FROM jobs WHERE state='running'").get().n!==0)return [];
   const rows=this.#rows(scope);
   if(rows.length!==this.#catalog.jobs.length||rows.some((row,i)=>!this.#checked(row,this.#catalog.jobs[i])))return [];
   return rows.filter(r=>r.state==='queued'&&r.attempt<MAX_ATTEMPTS).slice(0,limit).map(row=>{
    const token=randomBytes(32).toString('hex'),changed=this.#db.prepare("UPDATE jobs SET state='running',attempt=attempt+1,claim=?,receipt=NULL,reason=NULL WHERE scope=? AND id=? AND state='queued'").run(token,scope,row.id).changes;
    if(changed!==1)throw Error('Claim lost');return {...row,attempt:row.attempt+1,token};
   });
  });
  let live=0,peak=0;
  const intervals=await Promise.all(claims.map(claim=>new Promise(resolve=>{
   const begin=Date.now(),proc=spawn(process.execPath,['--max-old-space-size=64',childPath],{cwd:this.#dir,env:{},stdio:['pipe','pipe','ignore']});
   live++;peak=Math.max(peak,live);let output='',invalid=false,done=false;
   const timer=setTimeout(()=>{invalid=true;proc.kill('SIGKILL')},8000);
   proc.stdout.on('data',b=>{output+=b;if(Buffer.byteLength(output)>65536){invalid=true;proc.kill('SIGKILL')}});
   proc.stdin.on('error',()=>{invalid=true});proc.stdin.end(JSON.stringify({owner:this.#owner,revision,id:claim.id,attempt:claim.attempt,dir:this.#dir}));
   function finish(code){
    if(done)return;done=true;clearTimeout(timer);live--;
    let data=null;if(!invalid&&code===0)try{data=JSON.parse(output)}catch{}
    resolve({claim,elapsedMs:Date.now()-begin,data});
   }
   proc.on('error',()=>finish(-1));proc.on('close',finish);
  })));
  const reports=[];
  for(const item of intervals){
   const {claim,data,elapsedMs}=item;let x;
   try{
    if(!pinnedChild()||!data?.receipt||!Number.isSafeInteger(data.rssBytes)||data.rssBytes<1)throw Error('Uncertain outcome');
    x=this.#registry(revision,claim.id,claim.attempt,true);
    if(!x.r.validateReceipt(x.token,x.request,JSON.stringify(data.receipt))||data.receipt.graphDigest!==x.g.digest)throw Error('Unverified receipt');
    const ok=data.reason==='study_original_kernel_verified';
    if(!ok&&!['study_worker_failed','study_result_invalid','study_pins_unavailable'].includes(data.reason))throw Error('Uncertain outcome');
    if(data.reason!==data.receipt.outcome)throw Error('Receipt outcome mismatch');
    this.#transaction(()=>{const n=this.#db.prepare("UPDATE jobs SET state=?,receipt=?,reason=?,claim=NULL WHERE scope=? AND id=? AND state='running' AND claim=? AND attempt=?").run(ok?'verified':'failed',JSON.stringify(data.receipt),data.reason,scope,claim.id,claim.token,claim.attempt).changes;if(n!==1)throw Error('Claim changed')});
    const w=data.executionWindow;const workerWindow=w&&Number.isFinite(w.startedAt)&&Number.isFinite(w.endedAt)&&w.endedAt>=w.startedAt?{startedAt:w.startedAt,endedAt:w.endedAt}:null;
    reports.push({id:claim.id,elapsedMs,rssBytes:data.rssBytes,verified:ok,workerWindow});
   }catch{reports.push({id:claim.id,elapsedMs,verified:false,held:true})}
   finally{x?.r.close()}
  }
  const windows=reports.flatMap(w=>w.workerWindow?[w.workerWindow]:[]);const peakNeoWindows=windows.length?Math.max(...windows.map(w=>windows.filter(v=>v.startedAt<=w.startedAt&&v.endedAt>w.startedAt).length)):0;
  return {...this.status(revision),batch:{requestedSlots:limit,actualWorkerStarts:claims.length,peakLiveChildren:peak,peakNeoWindows,elapsedMs:Date.now()-started,workers:reports}};
 }
 retry(revision,id){const scope=this.#scope(revision),j=this.#catalog.jobs.find(x=>x.id===id);
  if(!j||j.eligibility!=='scoped-original-kernel')throw Error('Study not eligible');
  this.#transaction(()=>{const row=this.#db.prepare('SELECT * FROM jobs WHERE scope=? AND id=?').get(scope,id);
   if(!this.#checked(row,j)||row.state!=='failed'||row.attempt>=MAX_ATTEMPTS||!row.receipt)throw Error('Only exact known failed study can retry');
   let x;try{x=this.#registry(revision,id,row.attempt,true);const r=JSON.parse(row.receipt);if(!x.r.validateReceipt(x.token,x.request,row.receipt)||r.outcome!==row.reason||!['study_worker_failed','study_result_invalid','study_pins_unavailable'].includes(r.outcome))throw Error('Unverified failure')}
   finally{x?.r.close()}
   this.#db.prepare("UPDATE jobs SET state='queued',claim=NULL,receipt=NULL,reason=NULL WHERE scope=? AND id=? AND state='failed'").run(scope,id);
  });return this.status(revision)
 }
}
