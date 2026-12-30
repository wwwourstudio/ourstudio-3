import {createHash,randomUUID} from 'node:crypto'
import {Worker} from 'node:worker_threads'
import {existsSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
export type QueueNode={id:string;label:string;children:string[];dependsOn:string[];historical:'L'|'C'|'W'|'O'|null;status:'planned'|'blocked'|'verified';workerId:string;receipt:null|{kind:'graph-structure';digest:string;nodes:number;checks:number}}
export type QueueView={schema:'ourstudio.admin-work-queue.v1';root:string;seedDigest:string;nodes:QueueNode[];sourceRunner:'not-configured';planner:'deterministic-scaffold'}
export type AdminWorkQueue={read():QueueView;add(task:string):Promise<QueueView>}
export type QueueStore={load():string|null;save(content:string):void}
const digest=(x:string|Uint8Array)=>createHash('sha256').update(x).digest('hex')
const identifier=(x:unknown):x is string=>typeof x==='string'&&/^[a-zA-Z0-9.-]{1,100}$/.test(x)
const validText=(x:unknown,max:number):x is string=>typeof x==='string'&&x.trim().length>0&&x.length<=max&&!/[\x00-\x1f]/.test(x)
const clone=<T>(x:T):T=>structuredClone(x)
const flow=(nodes:QueueNode[],root:string)=>{
 const by=new Map(nodes.map(n=>[n.id,n]));if(by.size!==nodes.length||!by.has(root))throw Error('Invalid queue topology.')
 for(const n of nodes){if(!identifier(n.id)||!validText(n.label,500)||n.children.some(c=>!by.has(c))||n.dependsOn.some(c=>!by.has(c))||new Set(n.children).size!==n.children.length||new Set(n.dependsOn).size!==n.dependsOn.length)throw Error('Invalid queue relation.')}
 const visit=(key:string,edges:'children'|'dependsOn',seen:Set<string>,active:Set<string>)=>{if(active.has(key))throw Error('Cyclic queue.');if(seen.has(key))return;active.add(key);for(const next of by.get(key)![edges])visit(next,edges,seen,active);active.delete(key);seen.add(key)}
 const contained=new Set<string>();visit(root,'children',contained,new Set());if(contained.size!==nodes.length)throw Error('Unreachable queue node.')
 const parent=new Set<string>();for(const n of nodes)for(const c of n.children){if(c===root||parent.has(c))throw Error('Invalid queue containment.');parent.add(c)}
 const done=new Set<string>();for(const n of nodes)visit(n.id,'dependsOn',done,new Set())
}
function importSeed(seed:Uint8Array,expectedDigest:string):QueueView{
 if(seed.byteLength>2_000_000||!/^[a-f0-9]{64}$/.test(expectedDigest)||digest(seed)!==expectedDigest)throw Error('Invalid private work queue seed.')
 const raw=JSON.parse(Buffer.from(seed).toString('utf8'))
 if(!identifier(raw.root)||!Array.isArray(raw.nodes)||raw.nodes.length>6000)throw Error('Invalid private work queue seed.')
 const nodes:QueueNode[]=raw.nodes.map((n:any)=>{if(!identifier(n.id)||!validText(n.label,500)||!['L','C','W','O'].includes(n.state)||!Array.isArray(n.children)||!Array.isArray(n.dependsOn)||n.children.length>6000||n.dependsOn.length>6000||n.children.some((x:unknown)=>!identifier(x))||n.dependsOn.some((x:unknown)=>!identifier(x)))throw Error('Invalid seed node.');return {id:n.id,label:n.label,children:n.children,dependsOn:n.dependsOn,historical:n.state,status:'planned',workerId:'Neo-'+n.id,receipt:null}})
 flow(nodes,raw.root)
 return {schema:'ourstudio.admin-work-queue.v1',root:raw.root,seedDigest:expectedDigest,nodes,sourceRunner:'not-configured',planner:'deterministic-scaffold'}
}
// Fixed source-independent structural check in a real isolated worker thread.
// Never runs owner text as code or executes source changes.
const workerSource=`const {parentPort,workerData}=require('node:worker_threads'); const {createHash}=require('node:crypto');const data=JSON.parse(workerData);const by=new Map(data.map(n=>[n.id,n]));let count=0;const seen=new Set(),active=new Set();function visit(id){if(active.has(id)||!by.has(id))throw Error('invalid');if(seen.has(id))return;active.add(id);for(const d of by.get(id).dependsOn){count++;visit(d)}active.delete(id);seen.add(id)}for(const n of data)visit(n.id);parentPort.postMessage({kind:'graph-structure',digest:createHash('sha256').update(workerData).digest('hex'),nodes:seen.size,checks:count})`
function structuralPass(nodes:QueueNode[]):Promise<NonNullable<QueueNode['receipt']>>{const input=JSON.stringify(nodes.map(({id,dependsOn})=>({id,dependsOn})));return new Promise((resolve,reject)=>{const w=new Worker(workerSource,{eval:true,workerData:input,execArgv:[]});const timer=setTimeout(()=>{void w.terminate();reject(Error('Neo structural check timed out.'))},5000);const stop=()=>clearTimeout(timer);w.once('error',e=>{stop();reject(e)});w.once('exit',code=>{stop();if(code!==0)reject(Error('Neo structural check failed.'))});w.once('message',r=>{stop();const checks=nodes.reduce((sum,n)=>sum+n.dependsOn.length,0);if(r?.kind!=='graph-structure'||r.digest!==digest(input)||r.nodes!==nodes.length||r.checks!==checks){reject(Error('Independent graph receipt comparison failed.'));void w.terminate();return}resolve(r);void w.terminate()})})}
export function privateQueueFileStore(file:string):QueueStore{return {load:()=>existsSync(file)?readFileSync(file,'utf8'):null,save:content=>{const temp=file+'.'+randomUUID()+'.tmp';writeFileSync(temp,content,{mode:0o600,flag:'wx'});renameSync(temp,file)}}}
/** Host must install the exact private seed bytes and an owner-scoped persistent store. No seed is included in customer bundles. */
export function createAdminWorkQueue(seed:Uint8Array,expectedDigest:string,store:QueueStore):AdminWorkQueue{
 const baseline=importSeed(seed,expectedDigest);const loaded=store.load();let view:QueueView=baseline
 // Re-derive exact task graphs and compare stored receipt digest and counts against the private host store. Imported statuses cannot mint a receipt.
 let tasks:Array<{id:string;task:string;receipt?:NonNullable<QueueNode['receipt']>}>=[]
 if(loaded!==null){const raw=JSON.parse(loaded);if(raw.seedDigest!==expectedDigest||!Array.isArray(raw.tasks)||raw.tasks.length>200||raw.tasks.some((t:any)=>!identifier(t.id)||!t.id.startsWith('task-')||!validText(t.task,500)))throw Error('Invalid private queue state.');tasks=raw.tasks}
 const build=(rows:typeof tasks)=>{const next=clone(baseline),root=next.nodes.find(n=>n.id===next.root)!;for(const {id,task,receipt} of rows){const child=(suffix:string,label:string,dependsOn:string[],status:QueueNode['status']='planned'):QueueNode=>({id:id+'.'+suffix,label,children:[],dependsOn,historical:null,status,workerId:'Neo-'+id+'.'+suffix,receipt:null});const plan=child('1','Check exact task dependency graph',[]),scope=child('2','Identify exact source or content prerequisites',[plan.id],'blocked'),change=child('3','Execute authorized source or content change',[scope.id],'blocked'),check=child('4','Independently check actual outcome and receipt',[change.id],'blocked');const taskNode:QueueNode={id,label:task,children:[plan.id,scope.id,change.id,check.id],dependsOn:[check.id],historical:null,status:'planned',workerId:'Neo-'+id,receipt:null};const taskGraph=[taskNode,plan,scope,change,check];const input=JSON.stringify(taskGraph.map(({id,dependsOn})=>({id,dependsOn})));if(receipt?.kind==='graph-structure'&&receipt.digest===digest(input)&&receipt.nodes===taskGraph.length&&receipt.checks===taskGraph.reduce((sum,n)=>sum+n.dependsOn.length,0)){plan.status='verified';plan.receipt=receipt}root.children.push(id);root.dependsOn.push(id);next.nodes.push(...taskGraph)}flow(next.nodes,next.root);return next}
 view=build(tasks);let busy=false
 return {read:()=>clone(view),async add(task){if(busy)throw Error('Another task is being planned.');if(!validText(task,500)||tasks.length>=200)throw Error('Invalid task.');busy=true;try{const id='task-'+randomUUID(),rows=[...tasks,{id,task:task.trim()}],candidate=build(rows);const receipt=await structuralPass(candidate.nodes.filter(n=>n.id===id||n.id.startsWith(id+'.')));const plan=candidate.nodes.find(n=>n.id===id+'.1')!;plan.status='verified';plan.receipt=receipt;rows[rows.length-1].receipt=receipt;store.save(JSON.stringify({seedDigest:expectedDigest,tasks:rows}));tasks=rows;view=candidate;return clone(view)}finally{busy=false}}}
}
