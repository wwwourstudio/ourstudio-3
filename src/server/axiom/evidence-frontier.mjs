// Offline deterministic evidence adapter. No execution, authentication, or model inference.
import {createHash} from 'node:crypto';
import {plan,LIMITS} from './plan.mjs';
const id=x=>typeof x==='string'&&/^[a-z][a-z0-9_-]{0,39}$/.test(x);
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const need=(c)=>{if(!c)throw new Error('invalid')};
const arr=(x,max)=>Array.isArray(x)&&x.length<=max;
const uniq=x=>arr(x,LIMITS.ids)&&x.every(id)&&new Set(x).size===x.length;
const keys=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const hash=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const baseKeys=['id','kind','goal','claim','producer','deps','required','childOf'];
// A claim's text is represented by a precomputed source digest, never evaluated.
function validNode(n){need(keys(n,baseKeys)&&id(n.id)&&id(n.goal)&&hash(n.claim)&&id(n.producer)&&uniq(n.deps)&&uniq(n.required)&&(n.childOf===null||id(n.childOf)));return n;}
export const claimBinding=(scope,graph,n,assumptionReceipts,depReceipts)=>digest([
 scope.siteId,scope.principalId,scope.dojoId,scope.manifestDigest,graph.id,
 n.id,n.kind,n.goal,n.claim,n.producer,n.deps,n.required,n.childOf,assumptionReceipts,depReceipts
]);
// This is a trusted process-local adapter. Registry snapshot is checked by the
// existing local session mechanism; receipts are retrieved from a separate
// host-owned evidence ledger, never admitted directly from a site request.
export function createEvidencePlanner({registry,readReceipt,findPremise=()=>null}) {
 const scopeOf=(token)=>{const s=registry.snapshot(token);need(s&&[s.siteId,s.principalId,s.dojoId,s.manifestDigest].every(x=>typeof x==='string'));return s;};
 const scoped=(s,g,r)=>r&&r.siteId===s.siteId&&r.principalId===s.principalId&&r.dojoId===s.dojoId&&r.manifestDigest===s.manifestDigest&&r.graphId===g.id;
 function validate(s,g){
   need(keys(g,['id','revision','nodes','premises','checks','failures'])&&id(g.id)&&Number.isSafeInteger(g.revision)&&g.revision>=0&&arr(g.nodes,LIMITS.nodes)&&g.nodes.length>0&&arr(g.premises,LIMITS.notes)&&arr(g.checks,LIMITS.notes)&&arr(g.failures,LIMITS.notes));
   const nodes=g.nodes.map(validNode), by=new Map(nodes.map(n=>[n.id,n]));need(by.size===nodes.length);
   const get=(rid)=>{need(id(rid));const r=readReceipt(rid);need(scoped(s,g,r)&&r.id===rid&&hash(r.artifact)&&id(r.checker));return r;};
   const premises=new Map();
   for(const p of g.premises){const r=get(p);need(r.type==='premise'&&id(r.premise)&&r.outcome==='verified'&&!premises.has(r.premise));premises.set(r.premise,r.id);}
   for(const p of new Set(nodes.flatMap(n=>n.required))){if(premises.has(p))continue;const rid=findPremise(s,g.id,p);if(rid!==null){const r=get(rid);need(r.type==='premise'&&r.premise===p&&r.outcome==='verified');premises.set(p,r.id);}}
   const checks=new Map(), failures=new Map();
   for(const c of g.checks){const r=get(c);need(r.type==='claim'&&r.outcome==='verified'&&by.has(r.node)&&!checks.has(r.node));checks.set(r.node,r);}
   for(const f of g.failures){const r=get(f);need(r.type==='attempt'&&by.has(r.node)&&!failures.has(r.node)&&hash(r.diagnostic)&&Number.isSafeInteger(r.wallMs)&&r.wallMs>=0&&Number.isSafeInteger(r.proofMs)&&r.proofMs>=0&&r.proofMs<=r.wallMs&&typeof r.meaningfulProgress==='boolean'&&['native_failure','stall'].includes(r.outcome)&& (r.outcome==='native_failure'||(r.proofMs>=LIMITS.checkpointMs&&!r.meaningfulProgress)));failures.set(r.node,r);}
   const visiting=new Set(),done=new Set(),accepted=new Map(),binding=new Map();
   function visit(n){
     need(!visiting.has(n.id));if(done.has(n.id))return;
     visiting.add(n.id);
     for(const d of n.deps){need(by.has(d));visit(by.get(d));}
     if(n.childOf!==null){need(by.has(n.childOf)&&by.get(n.childOf).deps.includes(n.id));}
     const allP=n.required.every(p=>premises.has(p)),allD=n.deps.every(d=>accepted.has(d));
     const b=claimBinding(s,g,n,n.required.map(p=>premises.get(p)??null),n.deps.map(d=>accepted.get(d)??null));binding.set(n.id,b);
     const c=checks.get(n.id);if(c){need(allP&&allD&&c.binding===b&&c.checker!==n.producer);accepted.set(n.id,c.id);}
     const f=failures.get(n.id);if(f)need(allP&&allD&&f.binding===b&&f.checker!==n.producer&&!c);
     visiting.delete(n.id);done.add(n.id);
   }
   nodes.forEach(visit);
   return {nodes,by,premises,accepted,failures,binding};
 }
 const blocked=()=>({status:'rejected',execution:'none',reason:'invalid-scoped-evidence-graph'});
 return Object.freeze({
   review(token,graph){
     try{
       const s=scopeOf(token),a=validate(s,graph);
       const p=plan({kind:'website_plan',scope:'offline-synthetic',invited:true,remainingMs:LIMITS.ms,remainingInstances:LIMITS.instances,
          nodes:a.nodes.map(n=>({id:n.id,kind:n.kind,goal:n.goal,deps:n.deps,required:n.required,accepted:n.required.filter(x=>a.premises.has(x)),facts:[],state:a.accepted.has(n.id)?'checked':a.failures.has(n.id)?'blocked':'pending',estimatedMs:LIMITS.checkpointMs,kernel:null})),
          notes:[...a.accepted].map(([nodeId,evidence])=>({nodeId,status:'checked',facts:[],missing:[],strategies:[],check:'independent',evidence,effortMs:0})),kernels:[]});
       need(p.status!=='rejected');
       const convert=x=>x.action==='clarify'?{...x,action:'needs_clarification',missing:x.missing,execution:'none'}:
         x.nodeId&&a.failures.has(x.nodeId)?{...x,action:a.failures.get(x.nodeId).id===graph.failures[0]?'decompose':'await_first_failure',failure:a.failures.get(x.nodeId).id,execution:'none'}:x;
       const r=convert(p);
       if(p.frontier)r.frontier={...p.frontier,proposals:p.frontier.proposals.map(convert)};
       return {...r,visibility:'internal-only',receiptScope:'trusted-local-catalog-only',bindings:Object.fromEntries(a.binding),productionAuthorized:false};
     }catch{return blocked();}
   },
   summarize(token,graph,noteIds){
     try{
       const s=scopeOf(token),a=validate(s,graph);
       need(arr(noteIds,LIMITS.notes)&&noteIds.every(id));
       const facts=new Map(),held=[];
       for(const nid of new Set(noteIds)){
         const n=readReceipt(nid);
         need(scoped(s,graph,n)&&n.id===nid&&n.type==='worker-note'&&id(n.fact)&&hash(n.value)&&hash(n.artifact)&&id(n.checker)&&id(n.producer)&&a.by.has(n.node)&&id(n.claimReceipt));
         if(n.outcome!=='verified'||n.checker===n.producer||a.accepted.get(n.node)!==n.claimReceipt){held.push({noteId:nid,reason:'missing-independent-claim-check'});continue;}
         if(!facts.has(n.fact))facts.set(n.fact,new Map());
         const values=facts.get(n.fact);if(!values.has(n.value))values.set(n.value,[]);
         values.get(n.value).push({noteId:nid,sourceDigest:n.artifact,claimReceipt:n.claimReceipt});
       }
       const checked=[];
       for(const [fact,values] of facts){
         if(values.size!==1){held.push({fact,reason:'contradictory-checked-notes',noteIds:[...values.values()].flat().map(x=>x.noteId)});continue;}
         const [[value,sources]]=values;checked.push({fact,valueDigest:value,sources});
       }
       return {status:'summary',method:'deterministic-receipt-summary',speaker:'site-dojo-controller',audience:'bound-owner-local-only',checked,held,missing:a.nodes.flatMap(n=>n.required.filter(p=>!a.premises.has(p)).map(p=>({nodeId:n.id,premise:p}))),execution:'none',productionAuthorized:false};
     }catch{return blocked();}
   },
   revise(token,parent,child){
     try{
       const s=scopeOf(token),a=validate(s,parent);
       need(child.id===parent.id&&child.revision===parent.revision+1&&eq(child.premises,parent.premises)&&eq(child.checks,parent.checks));
       const first=a.nodes.find(n=>a.failures.get(n.id)?.id===parent.failures[0]);need(first);
       const failId=a.failures.get(first.id).id;
       need(eq(child.failures,parent.failures.filter(x=>x!==failId)));
       // The checked/other nodes remain byte-identical; only the failed parent
       // obtains added direct children. Existing prerequisites cannot be dropped.
       need(child.nodes.length>parent.nodes.length);
       const newNodes=child.nodes.filter(n=>!a.by.has(n.id));need(newNodes.length===child.nodes.length-parent.nodes.length&&newNodes.every(n=>n.childOf===first.id));
       need(parent.nodes.every((n,i)=>eq(child.nodes[i],n.id===first.id?{...n,deps:[...n.deps,...newNodes.map(x=>x.id)]}:n)));
       validate(s,child);
       return {status:'candidate_revision',visibility:'internal-only',parentRevision:parent.revision,revision:child.revision,firstFailure:failId,parentGraphDigest:digest(parent),childGraphDigest:digest(child),failedNode:first.id,children:newNodes.map(n=>n.id),execution:'none',productionAuthorized:false};
     }catch{return blocked();}
   }
 });
}
