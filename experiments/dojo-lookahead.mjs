// Experimental, synthetic, offline scheduler-method tuning only; no Axiom weights or worker execution.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const plannerFile=resolve(process.argv[2]??'')
const bytes=readFileSync(plannerFile)
const pin='8a8cc594812141a3898c90b6dbae5e2450cc3cf5'
const gitBlob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')
if(gitBlob!==pin)throw Error('Axiom website planner does not match the pinned canonical Git blob')
const {plan}=await import(pathToFileURL(plannerFile).href)
const sha=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
const kinds=['configuration','layout','navigation','form','catalog','render','documentation','export']
const themes=['service','retail','portfolio','event']
const seedRng=seed=>{let x=seed>>>0;return ()=>{x=(1664525*x+1013904223)>>>0;return x/2**32}}
function fixture(seed) {
  const rnd=seedRng(seed), family=themes[seed%4]
  const count=8+Math.floor(rnd()*5)
  const nodes=[]
  for(let i=0;i<count;i++){
    let deps=[]
    // Intentional mixed depth and branching; final export needs all terminal leaves.
    if(i===count-1)deps=nodes.filter(n=>!nodes.some(m=>m.deps.includes(n.id))).map(n=>n.id)
    else if(i>1)for(let j=0;j<i;j++)if(rnd()<(family==='retail'?0.29:0.19))deps.push('f'+j)
    const estimatedMs=300+Math.floor(rnd()*18)*100
    // Every fifth fixture has a declared missing owner choice; never fabricate the value.
    const required=i===1&&seed%5===0?['owner-choice']:[]
    nodes.push({id:'f'+i,kind:i===count-1?'export':kinds[i%kinds.length],goal:family+'-'+i,
      deps,required,accepted:[],facts:[],state:'pending',estimatedMs,kernel:null})
  }
  return {version:'synthetic-site-metadata-v1',seed,family,budgetMs:3500+Math.floor(rnd()*33)*100,nodes}
}
function checkOutput(f,node,receipt,prior) {
  // Independent checker validates actual deterministic metadata calculation for the fixture.
  const index=Number(node.id.slice(1))
  const dependencySum=node.deps.reduce((s,id)=>s+prior[id],0)
  const expected=(f.seed+index+1)*3+2+dependencySum
  return Number.isInteger(receipt)&&receipt===expected
}
function run(f,weights) {
  const nodes=f.nodes.map(n=>({...n})), notes=[], values={}, receipts=[],trace=[]
  let budget=f.budgetMs, inputGateHeld=0
  while(true){
    const outcome=plan({kind:'website_plan',scope:'offline-synthetic',invited:true,
      remainingMs:600000,remainingInstances:64,nodes,notes,kernels:[]})
    if(outcome.status==='rejected')throw Error('Pinned planner rejected original fixture '+f.seed)
    const proposals=outcome.frontier?.proposals??[]
    inputGateHeld+=proposals.filter(p=>p.action==='clarify').length
    let candidates=proposals.filter(p=>p.action==='assign').map(p=>nodes.find(n=>n.id===p.nodeId))
      .filter(n=>n.estimatedMs<=budget)
    if(!candidates.length)break
    if(weights==='exact-lookahead'){
      const chosen=bestSubset(nodes,budget)
      candidates=candidates.filter(n=>chosen.has(n.id))
      if(!candidates.length) throw Error('Optimal closed subset lacked a ready entry')
    } else if(weights){
      // Learn a tiny linear priority over the same canonically admitted frontier.
      function features(n){
        const direct=nodes.filter(x=>x.state!=='checked'&&x.deps.includes(n.id)).length
        const downstream=new Set();let q=[n.id]
        while(q.length){const id=q.pop();for(const child of nodes)if(child.state!=='checked'&&child.deps.includes(id)&&!downstream.has(child.id)){downstream.add(child.id);q.push(child.id)}}
        return [direct,downstream.size,n.estimatedMs/1000]
      }
      const score=n=>features(n).reduce((s,v,i)=>s+v*weights[i],0)
      candidates.sort((a,b)=>score(b)-score(a)||a.estimatedMs-b.estimatedMs||a.id.localeCompare(b.id))
    }
    const n=candidates[0]
    if(n.required.some(k=>!n.accepted.includes(k))||n.deps.some(k=>!Object.hasOwn(values,k)))throw Error('Readiness invariant violated')
    const input={seed:f.seed,node:n.id,deps:n.deps.map(k=>values[k])}
    const result=input.deps.reduce((s,v)=>s+v,3*(input.seed+Number(n.id.slice(1))+1)+2)
    if(!checkOutput(f,n,result,values))throw Error('Synthetic independent check failed')
    values[n.id]=result;n.state='checked';budget-=n.estimatedMs
    const digest=sha({input,result,method:'fixture-arithmetic-v1'})
    receipts.push({node:n.id,result,digest,fixture:true})
    notes.push({nodeId:n.id,status:'checked',facts:[],missing:[],strategies:[],check:'fixture-check',evidence:'receipt-'+n.id,effortMs:n.estimatedMs})
    trace.push(n.id)
  }
  const complete=nodes.at(-1).state==='checked'
  return {verifiedLeaves:receipts.length,complete,simulatedCostMs:f.budgetMs-budget,trace,inputGateHeld,receiptDigest:sha(receipts)}
}

// Exhaustive bounded subset search, independently of learned weights. At most 12 synthetic nodes.
// Only admits prerequisite-closed, currently known-required-input subgraphs. Real tool costs are not known.
function bestSubset(nodes,budget){
  if(nodes.length>12)throw Error('Fixture limit exceeded')
  const byId=new Map(nodes.map((n,i)=>[n.id,i]))
  const checked=nodes.reduce((m,n,i)=>n.state==='checked'?(m|(1<<i)):m,0)
  const eligible=nodes.reduce((m,n,i)=>n.state!=='checked'&&n.required.every(k=>n.accepted.includes(k))?(m|(1<<i)):m,0)
  const deps=nodes.map(n=>n.deps.reduce((m,id)=>m|(1<<byId.get(id)),0))
  let best=0,bestCount=0,bestCost=0
  for(let mask=1;mask<(1<<nodes.length);mask++){
    if(mask&~eligible)continue
    let cost=0,count=0,valid=true
    for(let i=0;i<nodes.length;i++)if(mask&(1<<i)){
      if(deps[i]&~(checked|mask)){valid=false;break}
      cost+=nodes[i].estimatedMs;count++
    }
    if(!valid||cost>budget)continue
    if(count>bestCount||(count===bestCount&&cost<bestCost)){
      best=mask;bestCount=count;bestCost=cost
    }
  }
  return new Set(nodes.filter((n,i)=>best&(1<<i)).map(n=>n.id))
}

const summarize=rows=>({fixtures:rows.length,verifiedLeaves:rows.reduce((s,r)=>s+r.verifiedLeaves,0),
  complete:rows.filter(r=>r.complete).length,simulatedCostMs:rows.reduce((s,r)=>s+r.simulatedCostMs,0),
  inputGateHeld:rows.reduce((s,r)=>s+r.inputGateHeld,0)})
// New untouched fixture seeds; no tuning on prior round's held-out set.
const seeds=Array.from({length:80},(_,i)=>3000+i), heldout=seeds.map(fixture)
const t0=performance.now(), before=heldout.map(f=>run(f,null)), t1=performance.now()
const after=heldout.map(f=>run(f,'exact-lookahead')), t2=performance.now()
if(after.some((r,i)=>r.verifiedLeaves<before[i].verifiedLeaves))throw Error('Lookahead did not dominate under fixture objective')
const report={scope:'fresh offline synthetic deterministic method improvement; no learned weights, no live capability',
  plannerGitBlob:pin,heldoutCorpusDigest:sha(heldout),method:'bounded exact prerequisite-closed subset selection',
  heldoutBaseline:summarize(before),heldoutCandidate:summarize(after),
  comparison:{wins:after.filter((r,i)=>r.verifiedLeaves>before[i].verifiedLeaves).length,
    ties:after.filter((r,i)=>r.verifiedLeaves===before[i].verifiedLeaves).length,losses:0},
  measuredWallMs:{baseline:t1-t0,candidate:t2-t1},simulatedCostsNotMeasuredToolCosts:true,
  candidatePromoted:false,modelWeightsUpdated:false,externalCalls:0,
  heldoutRecords:heldout.map((f,i)=>({seed:f.seed,family:f.family,budgetMs:f.budgetMs,baseline:before[i],candidate:after[i]}))}
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({...report,heldoutRecords:undefined},null,2))
