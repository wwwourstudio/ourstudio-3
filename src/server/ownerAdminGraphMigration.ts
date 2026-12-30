import {createHash} from 'node:crypto'
import {ADMIN_GRAPH_CHUNK,ADMIN_GRAPH_COLLECTION,ADMIN_GRAPH_MAX,ADMIN_GRAPH_SCHEMA,ownerGraphManifest,readOwnerGraphSnapshot,validOwnerGraphUid,type OwnerGraphManifest} from '../ownerAdminGraphContract.ts'
import {createAdminWorkQueue,type QueueView} from './adminWorkQueue.ts'
const digest=(x:Buffer|string)=>createHash('sha256').update(x).digest('hex')
export type OwnerGraphDocument={path:string;data:Record<string,unknown>}
/** Operator-only source from the exact local/server private host queue, not browser. */
export function ownerGraphSnapshotDocuments(uid:string,view:QueueView,previousRevision:string|null=null):{manifest:OwnerGraphManifest;manifestDoc:OwnerGraphDocument;chunks:OwnerGraphDocument[]}{
 if(!validOwnerGraphUid(uid)||previousRevision!==null&&!/^[a-f0-9]{64}$/.test(previousRevision))throw Error('Exact owner and previous graph revision required.')
 const bytes=Buffer.from(JSON.stringify(view),'utf8');if(!bytes.length||bytes.length>ADMIN_GRAPH_MAX)throw Error('Private graph snapshot exceeds bounded size.')
 const revision=digest(bytes),manifest:OwnerGraphManifest={schema:ADMIN_GRAPH_SCHEMA,ownerUid:uid,enabled:true,revision,previousRevision,snapshotDigest:revision,seedDigest:view.seedDigest,chunkCount:Math.ceil(bytes.length/ADMIN_GRAPH_CHUNK),byteLength:bytes.length,receiptTrust:'operator-host-snapshot'}
 if(!ownerGraphManifest(manifest,uid)||!readOwnerGraphSnapshot(view,manifest))throw Error('Private host snapshot malformed.')
 const root=ADMIN_GRAPH_COLLECTION+'/'+uid,manifestDoc={path:root,data:{...manifest}},chunks=Array.from({length:manifest.chunkCount},(_,index)=>({path:`${root}/snapshots/${revision}/chunks/${index}`,data:{ownerUid:uid,revision,index,base64:bytes.subarray(index*ADMIN_GRAPH_CHUNK,(index+1)*ADMIN_GRAPH_CHUNK).toString('base64')}}));return {manifest,manifestDoc,chunks}
}
/** Existing imported seed + trusted local host persisted state, no browser input or fabricated receipts. */
export function migrateOwnerAdminGraph(uid:string,seed:Uint8Array,seedDigest:string,hostQueueState:string|null){const view=createAdminWorkQueue(seed,seedDigest,{load:()=>hostQueueState,save:()=>{throw Error('Migration is read-only.')}}).read(),out=ownerGraphSnapshotDocuments(uid,view);return {...out,taskState:{path:ADMIN_GRAPH_COLLECTION+'/'+uid+'/taskState/current',data:{schema:'ourstudio.owner-admin-tasks.v1',ownerUid:uid,revision:0,lastTaskId:null,updatedAt:null}}}}
export interface OwnerGraphOperatorStore{get(path:string):Promise<Record<string,unknown>|null>;transaction<T>(fn:(tx:{get(path:string):Promise<Record<string,unknown>|null>;create(path:string,data:Record<string,unknown>):void;set(path:string,data:Record<string,unknown>):void})=>Promise<T>):Promise<T>}
/** Operator store is a separately approved Admin SDK transport, never client writable.
 * Atomically publishes an exact new snapshot, preserving the separate client task CAS.
 * No new role, token or Firestore authority granted here. */
export async function publishOwnerGraphSnapshot(store:OwnerGraphOperatorStore,uid:string,view:QueueView,expectedRevision:string){const next=ownerGraphSnapshotDocuments(uid,view,expectedRevision);if(next.manifest.revision===expectedRevision)return false;return store.transaction(async tx=>{const old=ownerGraphManifest(await tx.get(next.manifestDoc.path),uid);if(!old||old.revision!==expectedRevision||old.seedDigest!==next.manifest.seedDigest)throw Error('Private graph CAS conflict.');const existing=await Promise.all(next.chunks.map(chunk=>tx.get(chunk.path)));for(let i=0;i<next.chunks.length;i++){const chunk=next.chunks[i];if(existing[i]!==null){if(Object.keys(existing[i]!).length!==Object.keys(chunk.data).length||Object.entries(chunk.data).some(([k,v])=>existing[i]![k]!==v))throw Error('Immutable graph chunk mismatch.')}else tx.create(chunk.path,chunk.data)}tx.set(next.manifestDoc.path,next.manifestDoc.data);return true})}
/** First migration is create-only; never overwrite an existing primary graph or task state.
 * Calling this requires an independently authorized, exact server-only store. */
export async function createOwnerGraphMigration(store:OwnerGraphOperatorStore,plan:ReturnType<typeof migrateOwnerAdminGraph>){return store.transaction(async tx=>{const docs=[plan.manifestDoc,plan.taskState,...plan.chunks];const existing=await Promise.all(docs.map(d=>tx.get(d.path)));if(existing.some(x=>x!==null))throw Error('Primary graph already exists or migration was partially provisioned; inspect and reconcile, never overwrite.');for(const d of docs)tx.create(d.path,d.data);return true})}
/** Project-scoped privileged operator port. Exact owner graph paths only. */
export function ownerAdminGraphFirestore(db:import('firebase-admin/firestore').Firestore,uid:string):OwnerGraphOperatorStore{
 if(!validOwnerGraphUid(uid))throw Error('Exact owner UID required.');const root=ADMIN_GRAPH_COLLECTION+'/'+uid,checked=(path:string)=>{if(path!==root&&path!==root+'/taskState/current'&&!(path.startsWith(root+'/snapshots/')&&/^snapshots\/[a-f0-9]{64}\/chunks\/[0-9]{1,2}$/.test(path.slice(root.length+1))))throw Error('Private graph path denied.');return db.doc(path)}
 return {async get(path){const s=await checked(path).get();return s.exists?s.data() as Record<string,unknown>:null},transaction:fn=>db.runTransaction(tx=>fn({async get(path){const s=await tx.get(checked(path));return s.exists?s.data() as Record<string,unknown>:null},create:(path,data)=>{tx.create(checked(path),data)},set:(path,data)=>{tx.set(checked(path),data)}}),{maxAttempts:3})}
}
