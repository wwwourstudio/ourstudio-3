import type {CardProps} from './types'
import {CapabilityInstallCard} from '../CapabilityInstallCard'
export function MessageCapabilityCards({message,i,scope}:CardProps){
  const {activeRun,finishCapabilityQuestionnaire,setMessages,confirmCapabilityRemoval}=scope
  return <>
                {message.capabilityInstall?.status==='pending' && <CapabilityInstallCard key={i+'-'+message.capabilityInstall.kind} initialKind={message.capabilityInstall.kind} disabled={Boolean(activeRun)} onInstall={answers=>finishCapabilityQuestionnaire(i,answers)} onCancel={()=>setMessages(prev=>prev.map((m,mi)=>mi===i&&m.capabilityInstall?{...m,capabilityInstall:{...m.capabilityInstall,status:'cancelled'},dependencyTimeline:undefined,reply:'Capability request cancelled. No site changes made.'}:m))}/>}
                {message.capabilityRemove?.status==='pending' && <div className="mt-2 flex flex-wrap gap-2"><button type="button" onClick={()=>confirmCapabilityRemoval(i)} className="rounded bg-white px-3 py-2 text-xs font-semibold text-black">Confirm remove preview</button><button type="button" className="rounded border border-line px-3 py-2 text-xs" onClick={()=>setMessages(prev=>prev.map((m,mi)=>mi===i&&m.capabilityRemove?{...m,capabilityRemove:{...m.capabilityRemove,status:'cancelled'},reply:'Removal cancelled. No site changes made.'}:m))}>Cancel</button></div>}

  </>
}
