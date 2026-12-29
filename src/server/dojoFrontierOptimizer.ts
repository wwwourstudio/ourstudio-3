// Recovered lookahead, qualified only as a pure prerequisite-closed budget planner.
// It performs no work, verifies no receipt, and predicts neither latency nor makespan.
export const DOJO_FRONTIER_SCHEMA='ourstudio.dojo-frontier.v2' as const
export const FRONTIER_LIMITS=Object.freeze({nodes:512,edges:8192,exactUnfinished:12,maxCostMs:86400000,maxPremises:64})
export type FrontierNode={
 readonly id:string;readonly deps:readonly string[];readonly required:readonly string[];readonly accepted:readonly string[]
 readonly state:'checked'|'pending'|'blocked';readonly estimatedMs:number
}
export type FrontierPlan={
 readonly schema:typeof DOJO_FRONTIER_SCHEMA;readonly mode:'exact-bitmask'|'greedy-ready';readonly objective:'max-count-then-min-summed-cost'
 readonly order:readonly string[];readonly subsetIds:readonly string[];readonly summedCostMs:number;readonly budgetMs:number
 readonly optimalWithinModel:boolean;readonly execution:'none';readonly productionAuthorized:false
}
const compare=(a:string,b:string)=>a<b?-1:a>b?1:0
const validId=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x)
const distinct=(x:readonly string[])=>new Set(x).size===x.length
const need=(x:unknown,message:string):void=>{if(!x)throw Error(message)}
const validCost=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>0&&Number(n)<=FRONTIER_LIMITS.maxCostMs
const validSet=(a:unknown,max:number):a is string[]=>Array.isArray(a)&&a.length<=max&&Array.from(a).every(validId)&&distinct(a)
const readySort=(a:FrontierNode,b:FrontierNode)=>a.estimatedMs-b.estimatedMs||compare(a.id,b.id)
const hasPremises=(n:FrontierNode)=>n.required.every(k=>n.accepted.includes(k))
/** Caller may provide IDs already receipt-verified in its exact private scope.
 * This function cannot validate those receipts. A checked node is never trusted
 * from the graph alone; each must have an explicit separately verified ID.
 * Cost is a declared sum, not observed milliseconds or a parallel schedule. */
export function selectOptimalFrontierOrder(
 nodes:readonly FrontierNode[],budgetMs=60000,acceptedCheckedIds:readonly string[]=[],
):FrontierPlan{
 need(Array.isArray(nodes)&&nodes.length<=FRONTIER_LIMITS.nodes,'Invalid graph size.')
 need(Number.isSafeInteger(budgetMs)&&budgetMs>=0&&budgetMs<=FRONTIER_LIMITS.maxCostMs,'Invalid declared budget.')
 need(validSet(acceptedCheckedIds,FRONTIER_LIMITS.nodes),'Invalid separately verified checked IDs.')
 const byId=new Map<string,FrontierNode>();let edges=0
 for(const n of nodes){
  need(n&&validId(n.id)&&!byId.has(n.id)&&validSet(n.deps,FRONTIER_LIMITS.nodes)&&validSet(n.required,FRONTIER_LIMITS.maxPremises)&&validSet(n.accepted,FRONTIER_LIMITS.maxPremises)&&['checked','pending','blocked'].includes(n.state)&&validCost(n.estimatedMs),'Invalid graph node, premise, or cost.')
  byId.set(n.id,n);edges+=n.deps.length
 }
 need(edges<=FRONTIER_LIMITS.edges,'Invalid graph edge count.')
 for(const n of nodes)need(n.deps.every(d=>byId.has(d)&&d!==n.id),'Missing or cyclic prerequisite.')
 const checked=new Set(acceptedCheckedIds)
 need(nodes.every(n=>checked.has(n.id)===(n.state==='checked'))&&acceptedCheckedIds.every(id=>byId.has(id)),'Checked state lacks exact externally verified ID.')
 for(const n of nodes)if(checked.has(n.id))need(hasPremises(n)&&n.deps.every(d=>checked.has(d)),'Checked node has unresolved prerequisites.')
 // Validate entire graph before solving, including unselected and checked nodes.
 const indegree=new Map(nodes.map(n=>[n.id,n.deps.length])), children=new Map(nodes.map(n=>[n.id,[] as string[]]))
 for(const n of nodes)for(const d of n.deps)children.get(d)!.push(n.id)
 const ready=nodes.filter(n=>n.deps.length===0).map(n=>n.id);let visited=0
 for(let i=0;i<ready.length;i++){visited++;for(const child of children.get(ready[i])!){const d=indegree.get(child)!-1;indegree.set(child,d);if(d===0)ready.push(child)}}
 need(visited===nodes.length,'Cyclic graph.')
 const unfinished=nodes.filter(n=>!checked.has(n.id)).sort((a,b)=>compare(a.id,b.id))
 const eligible=(n:FrontierNode)=>n.state==='pending'&&hasPremises(n)
 const exact=unfinished.length<=FRONTIER_LIMITS.exactUnfinished
 const ids=new Set<string>();let cost=0
 if(exact){
  // Exhaustive subset search includes empty set; ties deterministic by mask enumeration over sorted IDs.
  let bestMask=0,bestCount=0,bestCost=0
  const idx=new Map(unfinished.map((n,i)=>[n.id,i])), allowed=unfinished.reduce((m,n,i)=>eligible(n)?m|(1<<i):m,0)
  const masks=unfinished.map(n=>n.deps.reduce((m,d)=>checked.has(d)?m:m|(1<<idx.get(d)!),0))
  for(let mask=1;mask<1<<unfinished.length;mask++){
   if(mask&~allowed)continue
   let count=0,c=0,valid=true
   for(let i=0;i<unfinished.length;i++)if(mask&(1<<i)){if(masks[i]&~mask){valid=false;break}count++;c+=unfinished[i].estimatedMs}
   if(valid&&c<=budgetMs&&(count>bestCount||(count===bestCount&&c<bestCost))){bestMask=mask;bestCount=count;bestCost=c}
  }
  unfinished.forEach((n,i)=>{if(bestMask&(1<<i))ids.add(n.id)});cost=bestCost
 }else{
  // A deterministic ready-only heuristic, not globally optimal. An unaffordable
  // or unresolved prerequisite cannot create a ready dependent.
  while(true){
   const choices=unfinished.filter(n=>!ids.has(n.id)&&eligible(n)&&n.deps.every(d=>checked.has(d)||ids.has(d))&&cost+n.estimatedMs<=budgetMs).sort(readySort)
   if(!choices.length)break
   const n=choices[0];ids.add(n.id);cost+=n.estimatedMs
  }
 }
 // Only selected nodes appear in order. Never emit an unselected cyclic fallback.
 const order:string[]=[],done=new Set(checked)
 while(order.length<ids.size){
  const next=unfinished.filter(n=>ids.has(n.id)&&!done.has(n.id)&&eligible(n)&&n.deps.every(d=>done.has(d))).sort(readySort)[0]
  need(next,'Selected subset is not prerequisite-closed.');order.push(next.id);done.add(next.id)
 }
 return {schema:DOJO_FRONTIER_SCHEMA,mode:exact?'exact-bitmask':'greedy-ready',objective:'max-count-then-min-summed-cost',order,subsetIds:[...order],summedCostMs:cost,budgetMs,optimalWithinModel:exact,execution:'none',productionAuthorized:false}
}
