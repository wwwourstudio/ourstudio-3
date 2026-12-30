// Foreground-only owner-local hardware qualification. No fallback or background queue.
import {readFileSync,lstatSync} from 'node:fs';
import {isAbsolute,join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const sha=x=>createHash('sha256').update(x).digest('hex');
const canonical=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const digest=x=>sha(canonical(x));
export const METAL_OWNER='synthetic-local-gpu',METAL_SITE='apple-m1-metal-offline',METAL_ID='metal-u32-smoke-v1',METAL_NODE='kernel:u32',METAL_GRAPH='f2cfdcc9e06ef6657b46515e48782ea8c43443aa6defb5d55dadb0d76a935f7c';
const SOURCE='3e2fa6925f915eacb50e5d654bbd2c0d5ef1cb18827a12fc36b0942a353aec85';
export const metalManifest=version=>({version,siteId:METAL_SITE,sourceRevision:METAL_GRAPH,components:[{page:'compute',component:METAL_NODE,capabilities:[{id:METAL_ID,kinds:['status','proposal'],inputs:[{name:'graph',kind:'reference',required:true,values:[]}],evidenceKinds:[],availability:'qualified'}]}]});
export const metalTarget=q=>q.page==='compute'&&q.component===METAL_NODE&&q.capability===METAL_ID;
export function inspectMetal(config){
 try{
  if(process.platform!=='darwin'||process.arch!=='arm64'||!config||config.foregroundConsent!==true||!isAbsolute(config.dir)||!/^[a-f0-9]{64}$/.test(config.binarySha256))return null;
  const dir=lstatSync(config.dir);if(!dir.isDirectory()||dir.isSymbolicLink()||(dir.mode&0o077)!==0)return null;
  for(const [file,pin,max] of [['graph.json',METAL_GRAPH,8192],['metal-worker.swift',SOURCE,10000],['metal-worker',config.binarySha256,10*1024*1024]]){
   const p=join(config.dir,file),s=lstatSync(p);
   if(!s.isFile()||s.isSymbolicLink()||s.size<1||s.size>max||sha(readFileSync(p))!==pin)return null;
  }
  return {graphDigest:METAL_GRAPH,sourcePin:SOURCE,binaryPin:config.binarySha256,backend:'metal',device:'Apple M1',foreground:true};
 }catch{return null}
}
export function metalResultsOK(r){
 return r&&Object.keys(r).sort().join(',')==='backend,bytes,command,device,groupSize,registryID,threadCount,values'&&r.backend==='metal'&&r.device==='Apple M1'&&r.command==='completed'&&typeof r.registryID==='string'&&/^[0-9]{1,20}$/.test(r.registryID)&&r.registryID!=='0'&&r.threadCount===1024&&r.groupSize===64&&r.bytes===4096&&Array.isArray(r.values)&&r.values.length===1024&&r.values.every((v,i)=>Number.isInteger(v)&&v===i*i+7)
}
export function runMetal(config,scope){
 if(!scope||canonical(inspectMetal(config))!==canonical(scope))return {ok:false,reason:'metal_scope_unavailable'};
 const p=spawnSync(join(config.dir,'metal-worker'),[],{cwd:config.dir,env:{},encoding:'utf8',timeout:10000,maxBuffer:32768,windowsHide:true});
 if(p.error||p.status!==0||canonical(inspectMetal(config))!==canonical(scope))return {ok:false,reason:'metal_worker_failed'};
 let result;try{result=JSON.parse(p.stdout)}catch{return {ok:false,reason:'metal_invalid_output'}}
 if(!metalResultsOK(result))return {ok:false,reason:'metal_invalid_output'};
 return {ok:true,result};
}
export function makeMetalReceipt(row,q,reqDigest,instanceId,outcome,result,scope){
 const body={version:'axiom.site-dojo-runtime.offline.v1',checkerId:'metal-exact-u32-independent-1024-v1',dojoId:row.dojo_id,siteId:row.site_id,principalId:row.owner_id,sourceRevision:q.sourceRevision,requestId:q.requestId,requestDigest:reqDigest,instanceId,taskKind:'scoped-foreground-metal-u32-v1',graphDigest:METAL_GRAPH,nodeId:METAL_NODE,sourcePin:scope.sourcePin,binaryPin:scope.binaryPin,outcome,resultHash:result?digest(result):null,device:result?.device??null,registryID:result?.registryID??null,independentExactCount:result?1024:0,physicalGPUVerified:!!result,gpuVerificationScope:'trusted owner-local bounded Metal command/readback; not cryptographic hardware attestation',renderVerified:false,learnedModel:false,productionAuthorized:false};
 return {...body,receiptHash:digest(body)};
}
