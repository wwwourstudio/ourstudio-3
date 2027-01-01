import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {ComponentModelReviewCard} from '../src/components/ComponentModelReviewCard'
import type {ComponentModelReviewBinding,ComponentModelRunRequest} from '../src/componentModelReview'
import {componentReviewGraph} from './component-model-review-fixture'
import '../src/index.css'
function Fixture(){
 const [graph,setGraph]=useState(componentReviewGraph()),[scope,setScope]=useState('fixture-owner:3'),[ready,setReady]=useState(true),[allowed,setAllowed]=useState(true),[key,setKey]=useState(0),[calls,setCalls]=useState<{request:ComponentModelRunRequest;binding:ComponentModelReviewBinding}[]>([]),[cancels,setCancels]=useState(0),[audits,setAudits]=useState(0)
 return <main className="mx-auto w-full max-w-[460px] min-w-0 space-y-2 p-3 text-white">
  <div className="flex flex-wrap gap-2 text-xs"><button onClick={()=>setGraph(componentReviewGraph('e'.repeat(40)))}>Change source revision</button><button onClick={()=>setScope('fixture-other:4')}>Change owner scope</button><button onClick={()=>setAllowed(false)}>Deny current owner</button><button onClick={()=>setReady(false)}>Hide source graph</button><button onClick={()=>{setGraph(componentReviewGraph());setScope('fixture-owner:3');setReady(true);setAllowed(true);setKey(v=>v+1)}}>Start blank review</button></div>
  <ComponentModelReviewCard key={key} request="Create a component view model for the status card" scopeKey={scope} graph={ready?graph:null} active busy={false} current={()=>allowed} onConfirm={(request,binding)=>{setCalls(old=>[...old,{request,binding}]);return true}} onCancel={()=>setCancels(n=>n+1)} onAudit={()=>{setAudits(n=>n+1);setReady(true)}}/>
  <output data-calls className="block break-all whitespace-pre-wrap">{JSON.stringify(calls)}</output><output data-cancels>{cancels}</output><output data-audits>{audits}</output>
 </main>
}
createRoot(document.getElementById('root')!).render(<Fixture/>)
