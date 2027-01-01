import {useEffect,useRef,useState} from 'react'
import type {Row} from './AdminDojoPresentation'
import type {ChatRollup} from '../chatHistoryRollup'
import {buildNativeSnapshot} from '../nativeChatRollup/browserSnapshot'
import {nativeCapability,nativePlan,nativePage,type NativeAccess,type NativeSession} from '../nativeChatRollup/browserClient'
import {localChatRollupConnected} from '../adminLocalBridge'
export type NativeHistorySource={uid:string;rows:readonly Row[];getToken:()=>Promise<string>;current:()=>boolean}
type SummaryRow={ordinal:number;requestExcerpt:string;replyExcerpt:string;recordedOutcome:string}
type View={source:readonly Row[];uid:string;page:number;expiresAt:number;rows:SummaryRow[];session:NativeSession;access:NativeAccess}
/** Native is an optional foreground accelerator. Browser originals and fallback
 * stay available even if the device lease, paired service, or native proof fails. */
export function useNativeHistoryRollup(source:NativeHistorySource|undefined,rollup:ChatRollup,shown:boolean,page:number){
 const latest=useRef(source);latest.current=source
 const cache=useRef<{uid:string;rows:readonly Row[];rollup:ChatRollup;session:NativeSession}|null>(null)
 const [view,setView]=useState<View|null>(null),[checking,setChecking]=useState(false)
 useEffect(()=>{
  setView(null);setChecking(false);if(!source||!shown||!localChatRollupConnected()){cache.current=null;return}
  if(cache.current&&(cache.current.uid!==source.uid||cache.current.rows!==source.rows||cache.current.rollup!==rollup))cache.current=null
  const controller=new AbortController(),scopeCurrent=()=>latest.current?.uid===source.uid&&latest.current?.rows===source.rows&&latest.current.current()===true,current=()=>!controller.signal.aborted&&scopeCurrent()
  const access:NativeAccess={uid:source.uid,getToken:()=>latest.current!.getToken(),current,signal:controller.signal};let expiry:ReturnType<typeof setTimeout>|undefined
  const invalidate=()=>{controller.abort();cache.current=null;setView(null);setChecking(false)}
  window.addEventListener('ourstudio-source-device-changed',invalidate);window.addEventListener('ourstudio-local-admin-paired',invalidate)
  setChecking(true);void (async()=>{
   try{
    let session=cache.current?.session
    if(!session){const capability=await nativeCapability(access),snapshot=await buildNativeSnapshot(source.rows,rollup,capability.ownerDigest,current,scopeCurrent);session=await nativePlan(access,capability,snapshot,rollup,page);if(!current())return;cache.current={uid:source.uid,rows:source.rows,rollup,session}}
    const result=await nativePage(access,session,rollup,page,'summary')
    if(!current()||!('rows'in result.result)||!result.result.rows)return
    setView({source:source.rows,uid:source.uid,page,expiresAt:result.capability.expiresAt,rows:result.result.rows,session,access});expiry=setTimeout(invalidate,Math.max(0,Math.min(2_147_000_000,result.capability.expiresAt-Date.now())))
   }catch{if(current()){cache.current=null;setView(null)}}finally{if(current())setChecking(false)}
  })()
  return()=>{controller.abort();if(expiry!==undefined)clearTimeout(expiry);window.removeEventListener('ourstudio-source-device-changed',invalidate);window.removeEventListener('ourstudio-local-admin-paired',invalidate)}
 },[source?.uid,source?.rows,rollup,shown,page])
 const verified=Boolean(shown&&source&&view&&view.uid===source.uid&&view.source===source.rows&&view.page===page&&view.expiresAt>Date.now()&&source.current()&&localChatRollupConnected()),rows=verified?view!.rows:[]
 async function copy(){if(!verified||!view)return undefined;try{const r=await nativePage(view.access,view.session,rollup,page,'reconstruct');if(!view.access.current()||!('text'in r.result)||typeof r.result.text!=='string')return undefined;return r.result.text}catch{cache.current=null;setView(null);return undefined}}
 return {rows,verified,checking:shown&&Boolean(source)&&checking,copy}
}
