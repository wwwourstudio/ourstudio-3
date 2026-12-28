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
    if(weights){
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
const trainSeeds=Array.from({length:80},(_,i)=>1000+i)
const testSeeds=Array.from({length:80},(_,i)=>2000+i)
const train=trainSeeds.map(fixture), heldout=testSeeds.map(fixture)
if(new Set([...trainSeeds,...testSeeds]).size!==160)throw Error('split overlap')
const summarize=(rows)=>({fixtures:rows.length,verifiedLeaves:rows.reduce((s,r)=>s+r.verifiedLeaves,0),
  complete:rows.filter(r=>r.complete).length,simulatedCostMs:rows.reduce((s,r)=>s+r.simulatedCostMs,0),
  inputGateHeld:rows.reduce((s,r)=>s+r.inputGateHeld,0)})
let policies=[]
for(let direct of [0,0.5,1])for(let descendants of [0,0.2,0.5])for(let cost of [-0.5,-1,-2,-4]) {
  const weights=[direct,descendants,cost]
  const result=summarize(train.map(f=>run(f,weights)))
  policies.push({weights,result})
}
policies.sort((a,b)=>b.result.verifiedLeaves-a.result.verifiedLeaves||b.result.complete-a.result.complete||
  a.result.simulatedCostMs-b.result.simulatedCostMs)
const winner=policies[0]
const before=heldout.map(f=>run(f,null))
const after=heldout.map(f=>run(f,winner.weights))
const trainingBaseline=summarize(train.map(f=>run(f,null)))
const comparison={wins:after.filter((r,i)=>r.verifiedLeaves>before[i].verifiedLeaves).length,
  ties:after.filter((r,i)=>r.verifiedLeaves===before[i].verifiedLeaves).length,
  losses:after.filter((r,i)=>r.verifiedLeaves<before[i].verifiedLeaves).length}
const report={scope:'offline synthetic method ranking, not a trained Axiom/Neo model or real site builder',
  plannerGitBlob:pin,trainCorpusDigest:sha(train),heldoutCorpusDigest:sha(heldout),
  trainingBaseline,trainWinner:winner,policiesEvaluated:policies.length,
  heldoutBaseline:summarize(before),heldoutCandidate:summarize(after),comparison,
  candidatePromoted:false,modelWeightsUpdated:false,externalCalls:0,
  heldoutRecords:heldout.map((f,i)=>({seed:f.seed,family:f.family,budgetMs:f.budgetMs,baseline:before[i],candidate:after[i]}))}
const output=JSON.stringify(report,null,2)+'\n'
if(process.argv[3])writeFileSync(process.argv[3],output)
console.log(JSON.stringify({...report,heldoutRecords:undefined},null,2))
