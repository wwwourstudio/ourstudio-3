import {useEffect,useState} from 'react'
import type {User} from 'firebase/auth'
import {auth} from './firebase'
import type {MatrixDraft} from './matrixGraphDraft'
import type {SourceModuleGraph} from './sourceModuleGraph'
import type {DepNode} from './dependencyMap'
const empty:DepNode[]=[]
/** Owner-only, read-only existing archive. No database or key creation on map open.
 * A separate operation evidence attachment is projected only for current audited source.
 */
export function useGraphOperationProjection(user:User|null,ready:boolean,draft:MatrixDraft,graph:SourceModuleGraph|null|undefined){
 const [snapshot,setSnapshot]=useState<{key:string;draft:MatrixDraft;nodes:DepNode[]}|null>(null),key=user&&ready&&graph?[user.uid,graph.revision,graph.tree,draft.revision].join(':'):''
 useEffect(()=>{setSnapshot(null);if(!user||!ready||!graph||!key)return
  let active=true,sequence=0,controller:AbortController|null=null
  const owned=()=>active&&auth.currentUser===user&&user.emailVerified
  const refresh=()=>{controller?.abort();const c=new AbortController();controller=c;const n=++sequence;setSnapshot(null);if(!owned()||document.visibilityState==='hidden')return
   void import('./graphOperationProjection').then(m=>m.readGraphOperationProjection({owner:user.uid,draft,graph,current:owned,signal:c.signal})).then(nodes=>{if(owned()&&!c.signal.aborted&&sequence===n)setSnapshot({key,draft,nodes})}).catch(()=>{/* No proof: no current evidence projected. */})}
  refresh();window.addEventListener('ourstudio-graph-operation-receipt-changed',refresh);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh)
  return()=>{active=false;controller?.abort();window.removeEventListener('ourstudio-graph-operation-receipt-changed',refresh);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}
 },[user,ready,key,draft,graph])
 return snapshot?.key===key&&snapshot.draft===draft&&user&&auth.currentUser===user&&user.emailVerified?snapshot.nodes:empty
}
