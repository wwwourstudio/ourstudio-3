import type {MixedSourceAssembly} from '../mixedSourceAssembly'
import type {MixedSourceHistory} from '../ownerMixedSourceArchive'
import {useEffect,useRef,useState,type RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site} from '../builderData'
import type {SourceModuleGraph} from '../sourceModuleGraph'
import type {Row} from './AdminDojoPresentation'
import {auth} from '../firebase'
import {MixedSourceReviewCard} from './MixedSourceReviewCard'
import {isMixedSourceRequest} from '../mixedSourceIntent'
type Context={user?:User;revision?:number;graph:SourceModuleGraph|null;ready:boolean;busy:boolean;candidateReady:boolean;mounted:RefObject<boolean>;controller:RefObject<AbortController|null>;setBusy:(v:boolean)=>void;append:(row:Row)=>void;clearInput:()=>void;sourceSite?:Site}
const owner=(ctx:Context)=>Boolean(ctx.user&&ctx.mounted.current&&auth.currentUser===ctx.user&&ctx.user.emailVerified)

/** Explicit review only, no mutation until one-use Confirm & compile. */
export function useMixedSourceChatReview(context:Context){
 const latest=useRef(context);latest.current=context;const [pending,setPending]=useState<{user:User;key:string;id:number;restored?:{review:MixedSourceAssembly;history:MixedSourceHistory}}|null>(null),sequence=useRef(0),running=useRef(false),attempted=useRef('')
 const key=(c:Context)=>JSON.stringify([c.user?.uid,c.revision,c.graph?.revision,c.graph?.tree])
 useEffect(()=>{setPending(null);attempted.current=''},[context.user])
 useEffect(()=>{const c=latest.current,k=key(c);if(!c.user||!c.graph||!c.sourceSite||c.revision===undefined||!owner(c)||!c.ready||!c.candidateReady||attempted.current===k)return;attempted.current=k;let finished=false;const controller=new AbortController(),current=()=>!controller.signal.aborted&&owner(latest.current)&&key(latest.current)===k;void import('../dojoMixedSourceChat').then(m=>m.recoverLatestMixedSource({user:c.user!,site:c.sourceSite!,graph:c.graph!,revision:c.revision!,current,signal:controller.signal})).then(restored=>{if(restored&&current())setPending(old=>old??{user:c.user!,key:k,id:++sequence.current,restored})}).catch(()=>{}).finally(()=>{finished=true});return ()=>{controller.abort();if(!finished&&attempted.current===k)attempted.current=''}},[context.user,context.revision,context.graph?.revision,context.graph?.tree,context.ready,context.candidateReady])
 function route(text:string,question:string){if(!isMixedSourceRequest(text))return null
 const c=latest.current;if(!c.user||!owner(c)||!c.ready||c.busy||running.current)return Promise.resolve(false)
 c.clearInput();setPending({user:c.user,key:key(c),id:++sequence.current});c.append({question,reply:'Choose one verified source replacement and one synthesized new module. I will show the exact combined change before compiling. Nothing is published.',nodes:[]});return Promise.resolve(true)}
 function review(onAudit:()=>void){
 if(!pending||context.user!==pending.user)return null
 const current=()=>{const c=latest.current;return owner(c)&&c.user===pending.user&&c.ready&&c.candidateReady&&key(c)===pending.key}
 const scope=(signal:AbortSignal)=>{const c=latest.current;if(!current()||!c.user||!c.sourceSite||!c.graph||c.revision===undefined)throw Error('Audit exact source first.');return {user:c.user,site:c.sourceSite,graph:c.graph,revision:c.revision,current,signal}}
 return <MixedSourceReviewCard key={pending.id} restored={pending.restored} current={current} active={current()} busy={context.busy} audited={Boolean(context.graph)} onAudit={onAudit} load={async signal=>import('../dojoMixedSourceChat').then(m=>m.listMixedSourceChoices(scope(signal)))} prepare={async(a,b,signal)=>import('../dojoMixedSourceChat').then(m=>m.prepareMixedSource(scope(signal),a,b))} compile={async(a,b,record)=>{const c=latest.current;if(running.current||c.busy||!current())throw Error('Current review unavailable.');running.current=true;const controller=new AbortController();c.controller.current=controller;c.setBusy(true);try{const result=await import('../dojoMixedSourceChat').then(m=>m.compileReviewedMixedSource(scope(controller.signal),a,b,record));if(current())c.append({question:'',reply:result.status==='clean'?'The combined source and new module compiled successfully. The exact candidate remains unpublished. Review the compiler receipt before planning release.':'The combined candidate has '+result.total+' compiler diagnostics. Publication remains blocked. Inspect the exact failing path before preparing a repair.',nodes:[]});return result}finally{running.current=false;if(c.mounted.current&&c.controller.current===controller)c.setBusy(false)}}} onCancel={()=>setPending(null)}/>
 }
 return {route,review,active:Boolean(pending),close:()=>setPending(null)}
}
