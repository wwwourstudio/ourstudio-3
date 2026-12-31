import {retainOwnerSourceCandidateReceipt} from './ownerSourceCandidateReceiptStore'
import {useEffect,useRef,useState} from 'react'
import type {User} from 'firebase/auth'
import {auth} from './firebase'
import type {BrowserSourceCandidate} from './browserSystemSource'
import type {OwnerCiRun} from './server/githubOwnerCi'

export type OwnerSourceJobState={candidateId:string;message:string;run:OwnerCiRun|null;busy:boolean;attempted:boolean}
export type OwnerSourceJob={state:OwnerSourceJobState|null;start:(candidate:BrowserSourceCandidate)=>void;check:()=>void}
const terminal=(run:OwnerCiRun|null)=>run?.state==='candidate-branch-verified'||run?.state==='checks-failed'
function describe(r:OwnerCiRun){return r.state==='candidate-branch-verified'?'Candidate branch verified. Nothing published.':r.state==='checks-failed'?'Candidate did not qualify. Nothing published.':r.state==='checks-passed'?'Checks passed. Branch not yet verified.':r.state==='running'?'Neo and independent checks are running.':r.state==='queued'?'Queued in GitHub.':r.state==='accepted-not-confirmed'?'Accepted by GitHub; run not yet confirmed.':'Checking the existing source request.'}
/** One owner-scoped job controller above both the chat and the source view.
 * Navigating the editor does not cancel a dispatch or create another button.
 * A pending or uncertain dispatch cannot be silently repeated. */
export function useOwnerSourceJob(user:User|null):OwnerSourceJob{
 const [state,setState]=useState<OwnerSourceJobState|null>(null),live=useRef<OwnerSourceJobState|null>(null),controller=useRef<AbortController|null>(null)
 useEffect(()=>{live.current=null;setState(null);return()=>controller.current?.abort()},[user])
 const current=(c:AbortController)=>!!user&&auth.currentUser===user&&user.emailVerified&&!c.signal.aborted
 function update(s:OwnerSourceJobState,c:AbortController){if(current(c)){live.current=s;setState(s)}}
 async function poll(initial:OwnerSourceJobState,r:OwnerCiRun,c:AbortController){
  const {readOwnerCiRun}=await import('./ownerSourceCiClient');let run=r
  for(let i=0;i<30&&current(c);i++){
   if(run.state==='candidate-branch-verified'){
    update({...initial,run,message:'Candidate branch verified. Saving private history…',busy:true},c)
    try{await retainOwnerSourceCandidateReceipt(user!.uid,run,()=>current(c));update({...initial,run,message:'Candidate branch verified. Saved in To-do history. Nothing published.',busy:false},c)}
    catch{update({...initial,run,message:'Candidate branch verified. Local history was not saved. Nothing published.',busy:false},c)}
    return
   }
   update({...initial,run,message:describe(run),busy:!terminal(run)},c)
   if(terminal(run))return
   await new Promise<void>(resolve=>setTimeout(resolve,3000))
   if(!current(c))return
   const next=await readOwnerCiRun(user!,run,c.signal);if(next)run=next
  }
  update({...initial,run,message:'Run confirmation pending. Check progress; do not start again.',busy:false},c)
 }
 function start(candidate:BrowserSourceCandidate){
  const previous=live.current;if(!user||auth.currentUser!==user||!user.emailVerified||!candidate||candidate.status!=='candidate-verified-not-compiled'||previous?.busy||previous?.attempted&&!terminal(previous.run)||previous?.candidateId===candidate.id&&previous.attempted)return
  const c=new AbortController();controller.current?.abort();controller.current=c
  const initial:OwnerSourceJobState={candidateId:candidate.id,message:'Connecting to the local owner source runner…',run:null,busy:true,attempted:true};update(initial,c)
  void(async()=>{try{
   const {dispatchOwnerCi}=await import('./ownerSourceCiClient');if(!current(c))return
   const found=await dispatchOwnerCi(user,candidate.request,c.signal,true,candidate.revision)
   if(!current(c))return
   if(!found){update({...initial,message:'Local source runner unavailable. No request started.',busy:false,attempted:false},c);return}
   await poll(initial,found,c)
  }catch(error){if(!current(c))return;const latest=live.current??initial
   if(error instanceof Error&&error.message.startsWith('Main changed.')){update({...latest,message:error.message,busy:false,attempted:false},c);return}
   const {pendingOwnerCiRun}=await import('./ownerSourceCiClient'),run=latest.run??await pendingOwnerCiRun(candidate.request,candidate.revision)
   update({...latest,run,message:'Dispatch or run not confirmed. Check the existing request; do not start it again.',busy:false},c)
  }})()
 }
 function check(){const s=live.current;if(!user||!s?.run||s.busy||terminal(s.run))return;const c=new AbortController();controller.current?.abort();controller.current=c;update({...s,busy:true},c);void poll(s,s.run,c).catch(()=>update({...live.current??s,message:'Run status unavailable. Check again later.',busy:false},c))}
 return {state,start,check}
}
