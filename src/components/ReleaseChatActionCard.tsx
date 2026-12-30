import type {ReactNode} from 'react'
import {Globe,ChevronRight} from 'lucide-react'
import type {ReleaseChatAction} from '../releaseChatAction'
const labels={publish:'Publish site',domain:'Domain options',setup:'Publishing connections'}
export function ReleaseChatActionCard({action,available,onOpen,children}:{action:ReleaseChatAction;available:boolean;onOpen:()=>void;children?:ReactNode}){
 const label=labels[action.kind]??'Publishing connections'
 return <div className="mt-2"><button type="button" disabled={!available} aria-haspopup="dialog" onMouseDown={event=>{if(event.button===0)event.preventDefault()}} onClick={event=>{event.currentTarget.focus({preventScroll:true});onOpen()}} className="flex min-h-12 w-full items-center gap-2.5 rounded-xl border border-line bg-raised px-3 py-2 text-left hover:bg-white/[0.08] disabled:opacity-50">
 <Globe size={16} className="shrink-0 text-muted" aria-hidden="true"/>
 <span className="min-w-0 flex-1"><span className="block text-xs font-medium text-white">{label}</span><span className="block text-[10px] text-muted">{available?'Review exact revision and connections':'Open a review card for the current draft'}</span></span>
 <ChevronRight size={16} className="shrink-0 text-muted" aria-hidden="true"/></button>{available&&children&&<div className="mt-2 rounded-xl border border-line bg-shell px-3 py-2">{children}</div>}</div>
}
