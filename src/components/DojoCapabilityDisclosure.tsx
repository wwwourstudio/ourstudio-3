import {useEffect,useRef,useState} from 'react'
import {endpointCapabilityGraph} from '../dojoCapabilityGraph'
import {AXIOM_SOURCE_PIN} from '../dojoCapabilities'
import {parseAxiomChatCommand,runAxiomChat,axiomChatReply,specialistHelp,type AxiomChatReceipt} from '../axiomBrowserRuntime/chat'
export function DojoCapabilityDisclosure({allowSpecialist=false}:{allowSpecialist?:boolean}){
 const graph=endpointCapabilityGraph()
 const [input,setInput]=useState(''),[busy,setBusy]=useState(false),[reply,setReply]=useState(''),[result,setResult]=useState<AxiomChatReceipt|null>(null)
 const mounted=useRef(true)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
 function run(event:React.FormEvent){
  event.preventDefault();if(busy||!allowSpecialist)return
  const request=parseAxiomChatCommand(input);if(!request){setReply(specialistHelp);return}
  let visible=true;const hidden=()=>{if(document.visibilityState!=='visible')visible=false};document.addEventListener('visibilitychange',hidden)
  setBusy(true);setReply('');setResult(null)
  const current=()=>mounted.current&&visible
  void runAxiomChat(request,current).then(receipt=>{if(current()){setReply(axiomChatReply(receipt));setResult(receipt)}}).catch(error=>{if(current())setReply(error instanceof Error?error.message:'Local model failed.')}).finally(()=>{document.removeEventListener('visibilitychange',hidden);if(mounted.current)setBusy(false)})
 }
 return <details className="text-xs text-muted"><summary className="cursor-pointer">Dojo capabilities and dependencies</summary>
 <p className="mt-1">Canonical Axiom source: {AXIOM_SOURCE_PIN}. Installed model specialists run on device; CPU fallback is the same model.</p>
 {allowSpecialist&&<form onSubmit={run} className="mt-2 space-y-1"><label className="block" htmlFor="account-dojo-local">Ask Dojo using a local specialist command. Account information is not included.</label><div className="flex gap-2"><input id="account-dojo-local" className="min-w-0 flex-1 rounded border border-line bg-shell p-1 text-white" value={input} onChange={e=>setInput(e.target.value)} placeholder="Dojo math: [goal]" maxLength={4096} disabled={busy}/><button type="submit" disabled={busy||!input.trim()} className="rounded border border-line px-2 text-white">{busy?'Running…':'Send'}</button></div>{reply&&<p role="status">Dojo: {reply}</p>}{result&&<details><summary>Canonical Axiom · {result.backend}</summary><pre className="max-h-36 overflow-auto whitespace-pre-wrap break-all">{JSON.stringify(result.result,null,2)}</pre></details>}</form>}
 <ul className="mt-2 space-y-2 max-h-40 overflow-auto">{graph.operations.map(row=><li key={row.endpoint}><strong className="text-white">{row.endpoint}</strong> · {row.dependencies[0].id} unavailable<p>{row.local}</p></li>)}</ul>
 </details>
}
