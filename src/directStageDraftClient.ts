// Firebase Spark direct owner drafts only. Separate namespace; never a server/runtime receipt.
import {collection,doc,getDocFromServer,getDocsFromServer,limit,query,runTransaction,serverTimestamp,where,type Firestore,type DocumentData} from 'firebase/firestore'
import type {User} from 'firebase/auth'
import type {ProjectRecord} from './projectStorage'
import {preparePrivateProject,restorePrivateProject} from './privateProjectManifest'
import {checkedStageBundle,checkedStageManifest,sameStageBundle,STAGE_PROJECT,STAGE_HASH,type StageBundle} from './stageOwnerProtocol'
const namespace='stageDrafts',profiles='stageDraftProfiles',schema='stage-owner-draft-v1',deletedSchema='stage-owner-draft-deleted-v1'
const conflict=()=>Error('Private draft revision changed or could not be verified. Reload and review; no save acknowledgement was issued.')
export function createDirectStageDraftClient(db:Firestore,current:()=>User|null){
 const still=(user:User)=>{if(current()?.uid!==user.uid||!user.emailVerified||!user.providerData.some(p=>p.providerId==='google.com'))throw Error('Verified Google owner changed. Reopen the workspace.')}
 const refFor=(id:string)=>{if(!STAGE_PROJECT.test(id))throw Error('Invalid private draft ID.');return doc(db,namespace,id)}
 const parent=(data:DocumentData|undefined,user:User)=>{
  if(!data||data.ownerId!==user.uid||data.schema!==schema||!STAGE_HASH.test(String(data.revision))||!(data.previousRevision===null||typeof data.previousRevision==='string'&&STAGE_HASH.test(data.previousRevision)))throw conflict()
  const m=checkedStageManifest(data.manifest);if(m.name!==data.name)throw conflict();return m
 }
 async function readback(user:User,id:string):Promise<StageBundle>{
  still(user);const ref=refFor(id),before=await getDocFromServer(ref);still(user);const data=before.data(),m=parent(data,user),snapshots=[],seen=new Set<string>()
  for(const [kind,refs] of [['version',m.versionRefs],['message',m.messageRefs]] as const)for(const digest of refs)if(!seen.has(digest)){
   seen.add(digest);const row=await getDocFromServer(doc(ref,'snapshots',digest));still(user);const value=row.data()
   if(!value||value.ownerId!==user.uid||value.digest!==digest||value.kind!==kind||typeof value.body!=='string')throw conflict()
   snapshots.push({digest,kind,body:value.body})
  }
  const bundle=await checkedStageBundle({manifest:data!.manifest,revision:data!.revision,snapshots})
  // Separate fresh parent read prevents claiming a stale pointer after snapshot reads.
  const after=await getDocFromServer(ref);still(user);const latest=after.data();parent(latest,user)
  if(latest!.revision!==bundle.revision||latest!.manifest!==bundle.manifest||latest!.previousRevision!==data!.previousRevision)throw conflict()
  return bundle
 }
 return {
  async list(user:User):Promise<ProjectRecord[]>{
   still(user);const listed=await getDocsFromServer(query(collection(db,namespace),where('ownerId','==',user.uid),where('schema','==',schema),limit(21)));still(user)
   if(listed.docs.length>20)throw Error('Private draft pilot limit reached. Preserve a private backup; no history was discarded.')
   const records:ProjectRecord[]=[];let bytes=0
   for(const row of listed.docs){parent(row.data(),user);const bundle=await readback(user,row.id);bytes+=new TextEncoder().encode(JSON.stringify(bundle)).length;if(bytes>16000000)throw Error('Private draft list exceeds pilot limit.')
    const snapshots=new Map(bundle.snapshots.map(s=>[s.digest,s]));records.push(await restorePrivateProject(row.id,bundle.manifest,bundle.revision,async digest=>{const item=snapshots.get(digest);if(!item)throw conflict();return item},new Date().toISOString()));still(user)}
   return records
  },
  async save(user:User,project:ProjectRecord){
   still(user);const ref=refFor(project.id),bundle=await checkedStageBundle(await preparePrivateProject(project));still(user)
   const expected=project.cloudRevision??null,m=checkedStageManifest(bundle.manifest)
   await runTransaction(db,async tx=>{
    still(user);const before=await tx.get(ref),data=before.data()
    if(before.exists()){parent(data,user);if(data!.revision!==expected)throw conflict()}
    else if(expected!==null)throw conflict()
    // Validate prior immutable contents and all candidate snapshots before any write.
    const old=before.exists()?checkedStageManifest(data!.manifest):null,rows=new Map<string,DocumentData|undefined>()
    const read=async(digest:string)=>{if(rows.has(digest))return rows.get(digest);const s=await tx.get(doc(ref,'snapshots',digest));still(user);const d=s.data();rows.set(digest,d);return d}
    if(old){
     const snapshots=[],seen=new Set<string>()
     for(const [kind,refs] of [['version',old.versionRefs],['message',old.messageRefs]] as const)for(const digest of refs)if(!seen.has(digest)){seen.add(digest);const row=await read(digest);if(!row||row.ownerId!==user.uid||row.digest!==digest||row.kind!==kind||typeof row.body!=='string')throw conflict();snapshots.push({digest,kind,body:row.body})}
     const previous=await checkedStageBundle({manifest:data!.manifest,revision:data!.revision,snapshots})
     if(sameStageBundle(previous,bundle))return
    }
    const missing=[]
    for(const s of bundle.snapshots){const existing=await read(s.digest);if(existing){if(existing.ownerId!==user.uid||existing.digest!==s.digest||existing.kind!==s.kind||existing.body!==s.body)throw conflict()}else missing.push(s)}
    still(user)
    for(const s of missing)tx.set(doc(ref,'snapshots',s.digest),{ownerId:user.uid,...s,createdAt:serverTimestamp()})
    tx.set(ref,{schema,ownerId:user.uid,name:m.name,manifest:bundle.manifest,revision:bundle.revision,previousRevision:expected,createdAt:data?.createdAt??serverTimestamp(),updatedAt:serverTimestamp()})
   })
   still(user);const actual=await readback(user,project.id)
   if(!sameStageBundle(actual,bundle))throw conflict()
   return {revision:actual.revision,compressedCount:0,savedBytes:0}
  },
  // Logical deletion retains the exact acknowledged manifest and immutable snapshots.
  // The terminal schema cannot be reused by a stale tab or a recovered guest.
  async archive(user:User,id:string,expected:string){
   still(user);if(!STAGE_HASH.test(expected))throw conflict()
   const ref=refFor(id),profileRef=doc(db,profiles,user.uid)
   let archived:DocumentData|undefined
   await runTransaction(db,async tx=>{
    still(user);const before=await tx.get(ref),data=before.data()
    if(!data||data.revision!==expected||data.ownerId!==user.uid)throw conflict()
    if(data.schema===deletedSchema){parent({...data,schema},user);archived=data;return}
    parent(data,user)
    const profile=(await tx.get(profileRef)).data();still(user)
    // Existing content remains exact. Only the active-list discriminator changes.
    archived={...data,schema:deletedSchema}
    tx.update(ref,{schema:deletedSchema,updatedAt:serverTimestamp()})
    if(profile?.uid===user.uid&&profile.activeProjectId===id)tx.update(profileRef,{activeProjectId:'',updatedAt:serverTimestamp()})
   })
   still(user);const actual=(await getDocFromServer(ref)).data();still(user)
   if(!actual||!archived||actual.schema!==deletedSchema||actual.ownerId!==user.uid||actual.revision!==expected||
      ['manifest','name','previousRevision'].some(k=>actual[k]!==archived![k]))throw conflict()
   parent({...actual,schema},user)
   return {revision:expected}
  },
  async profile(user:User,activeProjectId?:string){
   still(user);const ref=doc(db,profiles,user.uid);let expected:{uid:string;displayName:string;photoURL:string;activeProjectId:string}|null=null
   await runTransaction(db,async tx=>{
    still(user);const before=await tx.get(ref),data=before.data()
    if(data&&data.uid!==user.uid)throw conflict()
    const p=activeProjectId?await tx.get(refFor(activeProjectId)):null
    const live=p?.exists()&&p.data()?.schema===schema
    if(p?.exists())parent({...p.data(),schema:p.data()?.schema===deletedSchema?schema:p.data()?.schema},user)
    expected={uid:user.uid,displayName:(user.displayName||'Builder User').slice(0,100),photoURL:(user.photoURL||'').slice(0,500),activeProjectId:live?activeProjectId!:''}
    still(user);tx.set(ref,{...expected,createdAt:data?.createdAt??serverTimestamp(),updatedAt:serverTimestamp()})
   })
   still(user);const actual=(await getDocFromServer(ref)).data();still(user)
   if(!expected||!actual||Object.entries(expected).some(([k,v])=>actual[k]!==v))throw conflict()
  }
 }
}
