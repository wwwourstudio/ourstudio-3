import {useEffect,useRef,useState,type RefObject} from 'react'
import {onIdTokenChanged,type User} from 'firebase/auth'
import {auth} from '../../firebase'
import {readOwnerSourceCandidateHistory,sourceCandidateHistoryChanged,type OwnerSourceCandidateReceipt} from '../../ownerSourceCandidateReceiptStore'
import type {QueueView} from '../../server/adminWorkQueue'
/** Local receipts and explicitly opened verified history, under exact owner identity. */
export function useOwnerQueueHistory(ownerGraphUser:User|undefined,graph:QueueView|null,history:boolean,mounted:RefObject<boolean>){
 const [historyRequest,setHistoryRequest]=useState<{uid:string;nonce:number}|null>(null),[historyRecoveryStatus,setHistoryRecoveryStatus]=useState(''),lastRecovery=useRef<{uid:string;nonce:number;at:number}|null>(null)
 const [candidateHistory,setCandidateHistory]=useState<{uid:string;receipts:OwnerSourceCandidateReceipt[]}|null>(null)
 useEffect(()=>{const user=ownerGraphUser;if(!user||!graph){setCandidateHistory(null);return}const c=new AbortController();let sequence=0
  const current=()=>!c.signal.aborted&&mounted.current&&auth.currentUser===user&&user.emailVerified
  const read=()=>{const seq=++sequence;void (async()=>{if(!current())return;const allowed=await import('../../firebaseOwnerAdminGraph').then(m=>m.checkOwnerAdminGraphAccess(user));if(!allowed||!current())throw Error('Owner access unavailable.');const receipts=await readOwnerSourceCandidateHistory(user.uid,current);if(current()&&seq===sequence)setCandidateHistory({uid:user.uid,receipts})})().catch(()=>{if(current()&&seq===sequence)setCandidateHistory(null)})}
  const off=onIdTokenChanged(auth,()=>{if(current())read();else setCandidateHistory(null)});window.addEventListener(sourceCandidateHistoryChanged,read);window.addEventListener('focus',read);return()=>{c.abort();off();window.removeEventListener(sourceCandidateHistoryChanged,read);window.removeEventListener('focus',read)}
 },[ownerGraphUser,Boolean(graph)])
 // Opening the existing Verified history explicitly is the only trigger for
 // prior-run recovery; no mount-time network probe or background polling.
 useEffect(()=>{const user=ownerGraphUser;if(!user||!history||!historyRequest||historyRequest.uid!==user.uid||!graph)return;const prev=lastRecovery.current;if(prev?.uid===user.uid&&(prev.nonce===historyRequest.nonce||Date.now()-prev.at<30000))return
  const c=new AbortController(),current=()=>!c.signal.aborted&&mounted.current&&auth.currentUser===user&&user.emailVerified
  lastRecovery.current={uid:user.uid,nonce:historyRequest.nonce,at:Date.now()};setHistoryRecoveryStatus('Checking earlier verified source runs…')
  void import('../../ownerSourceCandidateRecovery').then(m=>m.recoverOwnerSourceCandidates(user,current,c.signal)).then(n=>{if(current())setHistoryRecoveryStatus(n===null?'Earlier source run history unavailable. Existing local receipts retained.':'Earlier verified source history checked.')}).catch(()=>{if(current())setHistoryRecoveryStatus('Earlier source run history unavailable. Existing local receipts retained.')})
  return()=>c.abort()
 },[historyRequest,history,ownerGraphUser,Boolean(graph)])
 const localCandidates=ownerGraphUser&&auth.currentUser===ownerGraphUser&&ownerGraphUser.emailVerified&&candidateHistory?.uid===ownerGraphUser.uid?candidateHistory.receipts:[]

 return {historyRequest,setHistoryRequest,historyRecoveryStatus,localCandidates}
}
