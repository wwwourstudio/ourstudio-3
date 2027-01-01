import {useEffect,useState} from 'react'
import type {User} from 'firebase/auth'
import {auth} from './firebase'
import type {OwnerSourceDiagnostics} from './ownerSourceDiagnostics'
import type {ProtectedHistory} from './protectedHistory'
import {sourceCandidateHistoryChanged} from './ownerSourceCandidateReceiptStore'
export function useProtectedHistory(user:User|null,open:boolean,diagnostics:OwnerSourceDiagnostics|null){
 const [epoch,refresh]=useState(0),[state,setState]=useState<{user:User;epoch:number;history:ProtectedHistory|null;error:boolean}|null>(null)
 useEffect(()=>{if(!user||!open)return;const c=new AbortController(),current=()=>!c.signal.aborted&&auth.currentUser===user&&user.emailVerified;let active=true;setState(previous=>previous?.user===user?{...previous,epoch:-1}:null)
  const update=()=>{if(active)refresh(n=>n+1)};window.addEventListener(sourceCandidateHistoryChanged,update)
  void import('./protectedHistory').then(m=>m.readProtectedHistory(user,diagnostics,()=>active&&current(),c.signal)).then(history=>{if(active&&current())setState({user,epoch,history,error:false})}).catch(()=>{if(active&&current())setState({user,epoch,history:null,error:true})})
  return()=>{active=false;c.abort();window.removeEventListener(sourceCandidateHistoryChanged,update)}
 },[user,open,epoch,diagnostics])
 // Do not retain a prior owner's data or display another scope's records.
 const owned=open&&user&&auth.currentUser===user&&user.emailVerified&&state?.user===user?state:null
 return {history:owned?.history??null,loading:Boolean(open&&user&&(!owned||owned.epoch!==epoch)),error:Boolean(owned?.error),refresh:()=>refresh(n=>n+1)}
}
