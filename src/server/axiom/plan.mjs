// Axiom experimental website orchestration v1. Offline proposal only.
// This is a deterministic admission/decision gate, not the existing learned JEPA.
import { pathToFileURL } from "node:url";
export const LIMITS=Object.freeze({nodes:64,notes:128,ids:32,ms:600000,instances:64,checkpointMs:10000,bytes:65536});
const KINDS=new Set(["navigation","layout","form","catalog","render","configuration","documentation","export"]);
const STATES=new Set(["pending","candidate","checked","blocked"]);
const NOTE_STATES=new Set(["attempted","candidate","checked","blocked"]);
const ID=/^[a-z][a-z0-9_-]{0,39}$/;
const own=(o,k)=>Object.hasOwn(o,k);
const fail=(m)=>{throw new TypeError(m)};
const object=(x,keys)=>{if(!x||typeof x!=="object"||Array.isArray(x)||Object.keys(x).length!==keys.length||keys.some(k=>!own(x,k)))fail("invalid record schema");return x;};
const ident=(x)=>{if(typeof x!=="string"||!ID.test(x))fail("invalid scoped identifier");return x;};
const integer=(x,max,min=0)=>{if(!Number.isSafeInteger(x)||x<min||x>max)fail("invalid effort or quota");return x;};
const list=(x,max,f)=>{if(!Array.isArray(x)||x.length>max)fail("invalid bounded list");return x.map(f);};
const ids=x=>{const a=list(x,LIMITS.ids,ident);if(new Set(a).size!==a.length)fail("duplicate identifier");return a;};
const choice=(x,set)=>{if(!set.has(x))fail("invalid enum");return x;};
const subset=(a,b)=>a.every(x=>b.includes(x));
function node(x){
 object(x,["id","kind","goal","deps","required","accepted","facts","state","estimatedMs","kernel"]);
 const n={id:ident(x.id),kind:choice(x.kind,KINDS),goal:ident(x.goal),deps:ids(x.deps),required:ids(x.required),accepted:ids(x.accepted),facts:ids(x.facts),state:choice(x.state,STATES),estimatedMs:integer(x.estimatedMs,LIMITS.ms,1),kernel:x.kernel===null?null:ident(x.kernel)};
 if(!subset(n.accepted,n.required))fail("unrecognized accepted assumption");
 return n;
}
function note(x){
 object(x,["nodeId","status","facts","missing","strategies","check","evidence","effortMs"]);
 const n={nodeId:ident(x.nodeId),status:choice(x.status,NOTE_STATES),facts:ids(x.facts),missing:ids(x.missing),strategies:ids(x.strategies),check:x.check===null?null:ident(x.check),evidence:x.evidence===null?null:ident(x.evidence),effortMs:integer(x.effortMs,LIMITS.ms)};
 if(n.status==="checked"&&(!n.check||!n.evidence))fail("checked note needs check and evidence reference");
 return n;
}
function admitted(req){
 object(req,["kind","scope","invited","remainingMs","remainingInstances","nodes","notes","kernels"]);
 if(req.kind!=="website_plan"||req.scope!=="offline-synthetic"||typeof req.invited!=="boolean")fail("unsupported scope");
 const nodes=list(req.nodes,LIMITS.nodes,node),notes=list(req.notes,LIMITS.notes,note),kernels=list(req.kernels,LIMITS.ids,k=>{object(k,["id","goal","check","evidence"]);return {id:ident(k.id),goal:ident(k.goal),check:ident(k.check),evidence:ident(k.evidence)};});
 const remainingMs=integer(req.remainingMs,LIMITS.ms),remainingInstances=integer(req.remainingInstances,LIMITS.instances);
 if(!nodes.length)fail("empty task graph");
 const byId=new Map(),taskKeys=new Set(),kernelIds=new Set();
 for(const n of nodes){const key=n.kind+":"+n.goal;if(byId.has(n.id)||taskKeys.has(key))fail("duplicate task");byId.set(n.id,n);taskKeys.add(key);}
 for(const k of kernels){if(kernelIds.has(k.id))fail("duplicate kernel");kernelIds.add(k.id);}
 const visiting=new Set(),done=new Set();
 function visit(id){if(visiting.has(id))fail("cyclic dependencies");if(done.has(id))return;const n=byId.get(id);if(!n)fail("unknown dependency");visiting.add(id);for(const dep of n.deps)visit(dep);visiting.delete(id);done.add(id);}
 for(const n of nodes)visit(n.id);
 const keys=new Set(),checked=new Set();
 for(const p of notes){const n=byId.get(p.nodeId);if(!n||!subset(p.facts,n.facts)||!subset(p.missing,n.required.filter(id=>!n.accepted.includes(id))))fail("note outside declared node scope");
 const key=JSON.stringify({...p,facts:[...p.facts].sort(),missing:[...p.missing].sort(),strategies:[...p.strategies].sort()});if(keys.has(key))fail("duplicate handoff note");keys.add(key);if(p.status==="checked")checked.add(p.nodeId);}
 for(const n of nodes)if(n.state==="checked"&&(!checked.has(n.id)||n.required.some(k=>!n.accepted.includes(k))||n.deps.some(id=>byId.get(id).state!=="checked")))fail("checked state lacks scoped evidence or prerequisite");
 return {nodes,notes,kernels,remainingMs,remainingInstances,byId,invited:req.invited};
}
function relevant(id,byId,notes){const allowed=new Set();function visit(k){if(allowed.has(k))return;allowed.add(k);for(const d of byId.get(k).deps)visit(d);}visit(id);return notes.filter(n=>allowed.has(n.nodeId));}
function totalEffort(id,notes){return notes.filter(n=>n.nodeId===id).reduce((sum,n)=>sum+n.effortMs,0);}
function result(action,node,notes,extra={}){return {status:"proposed",action,nodeId:node?.id??null,notes,...extra,execution:"none",verification:"caller-references-only"};}
export function plan(request){
 try{
 // Bound serialized input even for direct imports, never echo malformed values.
 const json=JSON.stringify(request);if(typeof json!=="string"||Buffer.byteLength(json)>LIMITS.bytes)fail("request exceeds limit");
 const r=admitted(JSON.parse(json));
 if(!r.invited)return result("decline",null,[],{reason:"not-invited"});
 const remaining=r.nodes.filter(n=>n.state!=="checked");
 if(!remaining.length)return result("review",null,[],{reason:"all-nodes-reported-checked"});
 const frontier=remaining.filter(n=>n.deps.every(id=>r.byId.get(id).state==="checked"));
 if(!frontier.length)return result("escalate",null,[],{reason:"no-independent-frontier"});
 const sorted=frontier.slice().sort((a,b)=>{const impact=x=>remaining.filter(n=>n.deps.includes(x.id)).length;return impact(b)-impact(a)||a.estimatedMs-b.estimatedMs||(a.id<b.id?-1:a.id>b.id?1:0);});
 let remainingMs=r.remainingMs,remainingInstances=r.remainingInstances;
 // All distinct ready nodes receive advisory consideration. Only a bounded
 // accounting reservation is proposed, never a worker or actual expenditure.
 const proposals=sorted.map(n=>{
 const notes=relevant(n.id,r.byId,r.notes),missing=n.required.filter(id=>!n.accepted.includes(id));
 if(missing.length)return result("clarify",n,notes,{missing});
 if(n.state==="candidate")return result("verify",n,notes,{reason:"candidate-needs-independent-check"});
 if(n.state==="blocked")return result("escalate",n,notes,{reason:"reported-blocker"});
 const k=r.kernels.find(k=>k.id===n.kernel&&k.goal===n.goal);
 if(k)return result("reuse",n,notes,{kernel:k.id,check:k.check,evidence:k.evidence,reason:"reported-matching-kernel-needs-validation"});
 if(!remainingMs||!remainingInstances)return result("escalate",n,notes,{reason:"budget-exhausted"});
 const effort=totalEffort(n.id,r.notes);
 if(effort>=LIMITS.checkpointMs||n.estimatedMs>remainingMs)return result("decompose",n,notes,{reason:effort>=LIMITS.checkpointMs?"10-second-checkpoint":"estimated-cost-exceeds-budget",effortMs:effort,remainingMs,remainingInstances});
 const maxMs=Math.min(n.estimatedMs,remainingMs,LIMITS.checkpointMs-effort);
 remainingMs-=maxMs;remainingInstances--;
 return result("assign",n,notes,{maxMs,maxInstances:1});
 });
 const blocked=remaining.filter(n=>!frontier.includes(n)).map(n=>({nodeId:n.id,status:"suspended",missingDependencies:n.deps.filter(id=>r.byId.get(id).state!=="checked")}));
 return {...proposals[0],frontier:{ready:sorted.map(n=>n.id),blocked,proposals,remainingMs,remainingInstances}};

 }catch{return {status:"rejected",reason:"invalid-bounded-website-request",execution:"none"};}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 let data="",bytes=0,overflow=false;
 process.stdin.setEncoding("utf8");
 for await(const chunk of process.stdin){bytes+=Buffer.byteLength(chunk);if(bytes>LIMITS.bytes){overflow=true;break;}data+=chunk;}
 let output;try{output=overflow?{status:"rejected",reason:"request-exceeds-limit",execution:"none"}:plan(JSON.parse(data));}catch{output={status:"rejected",reason:"invalid-json",execution:"none"};}
 console.log(JSON.stringify(output));
}
