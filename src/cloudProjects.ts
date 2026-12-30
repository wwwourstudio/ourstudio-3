import { collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query, runTransaction,
  serverTimestamp, setDoc, where, writeBatch } from 'firebase/firestore'
import type { User } from 'firebase/auth'
import type { Message, Site, Version } from './builderData'
import { canonicalJson } from './releaseProtocol'
import { auth, OperationType, db, handleFirestoreError, firebaseTarget } from './firebase'
import type { ProjectRecord } from './projectStorage'
import { createDirectStageDraftClient } from './directStageDraftClient'
import { createStageOwnerClient } from './stageOwnerClient'
import { preparePrivateProject, restorePrivateProject, type PrivateSnapshot } from './privateProjectManifest'

const stageOwner=createStageOwnerClient(()=>auth.currentUser)
const directStageOwner=createDirectStageDraftClient(db,()=>auth.currentUser)
const selectedStageOwner=()=>firebaseTarget.mode==='staging'&&firebaseTarget.draftStorage==='firebase-owner-direct'?directStageOwner:stageOwner

function assertCurrentOwner(user:User) {
  if(auth.currentUser?.uid!==user.uid)throw new Error('Private account changed; reopen the workspace.')
}
function exactLegacySite(raw:unknown):Site {
  const site=raw as Site
  if(!site||typeof site.title!=='string'||!Array.isArray(site.sections)||!Array.isArray(site.journeys)||!site.styles||!site.textOverrides||!site.mediaOverrides)throw new Error('Legacy private revision is incomplete. No data was overwritten.')
  return site
}
function safeId(raw:string):string {
  if(!/^[a-zA-Z0-9_-]{1,128}$/.test(raw))throw new Error('Invalid private project ID.')
  return raw
}

export async function syncUserProfile(user: User, activeProjectId?: string): Promise<void> {
  assertCurrentOwner(user)
  if(firebaseTarget.mode==='staging')return selectedStageOwner().profile(user,activeProjectId)
  const path = `users/${user.uid}`
  const ref = doc(db, 'users', user.uid)
  try {
    const existing = await getDocFromServer(ref)
    const displayName = (user.displayName || 'Builder User').slice(0, 100)
    const photoURL = (user.photoURL || '').slice(0, 500)
    const nextActiveId = activeProjectId ? safeId(activeProjectId) : ''

    assertCurrentOwner(user)
    if (!existing.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        photoURL,
        activeProjectId: nextActiveId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    } else {
      await setDoc(
        ref,
        {
          uid: user.uid,
          displayName,
          photoURL,
          activeProjectId: nextActiveId || String(existing.data()?.activeProjectId || ''),
          createdAt: existing.data()?.createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: false },
      )
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path)
  }
}

export type SaveCloudProjectResult={revision:string;compressedCount:number;savedBytes:number}

export async function saveCloudProject(user:User,project:ProjectRecord):Promise<SaveCloudProjectResult>{
  assertCurrentOwner(user)
  if(firebaseTarget.mode==='staging')return selectedStageOwner().save(user,project)
  const pid=safeId(project.id)
  const prepared=await preparePrivateProject(project)
  const projectRef=doc(db,'projects',pid)
  await runTransaction(db,async tx=>{
    assertCurrentOwner(user)
    const existing=await tx.get(projectRef)
    const previous=existing.data()
    if(existing.exists() && previous?.ownerId!==user.uid)throw new Error('Private project not found.')
    const expected=project.cloudRevision
    if(previous?.schema==='private-project-v2' && previous.revision!==expected)
      throw new Error('Private project changed on another session. Reload and review before saving; no history was overwritten.')
    if(expected && previous?.schema!=='private-project-v2')throw new Error('Private project revision no longer exists.')
    const missing:Array<{ref:ReturnType<typeof doc>;snapshot:PrivateSnapshot}>=[]
    for(const snapshot of prepared.snapshots){
      const ref=doc(projectRef,'snapshots',snapshot.digest)
      const existingSnapshot=existing.exists()?await tx.get(ref):null
      if(existingSnapshot?.exists()){
        const data=existingSnapshot.data()
        if(data.ownerId!==user.uid||data.digest!==snapshot.digest||data.kind!==snapshot.kind||data.body!==snapshot.body)
          throw new Error('Immutable private history snapshot integrity failed.')
      }else missing.push({ref,snapshot})
    }
    assertCurrentOwner(user)
    // Commit the manifest pointer and every missing immutable snapshot atomically.
    for(const {ref,snapshot} of missing)tx.set(ref,{ownerId:user.uid,...snapshot,createdAt:serverTimestamp()})
    tx.set(projectRef,{schema:'private-project-v2',ownerId:user.uid,name:project.name.slice(0,100),manifest:prepared.manifest,revision:prepared.revision,
      createdAt:previous?.createdAt??serverTimestamp(),updatedAt:serverTimestamp()})
  })
  assertCurrentOwner(user)
  return {revision:prepared.revision,compressedCount:0,savedBytes:0}
}

export async function loadCloudProjects(user:User):Promise<ProjectRecord[]>{
  assertCurrentOwner(user)
  if(firebaseTarget.mode==='staging')return selectedStageOwner().list(user)
  // No offline cache reads or guessed merge with a local account.
  const snap=await getDocsFromServer(query(collection(db,'projects'),where('ownerId','==',user.uid)))
  assertCurrentOwner(user)
  const results:ProjectRecord[]=[]
  for(const projectDoc of snap.docs){
    const data=projectDoc.data()
    if(data.ownerId!==user.uid)throw new Error('Private project account mismatch.')
    const updatedAt=new Date().toISOString()
    if(data.schema==='private-project-v2'){
      results.push(await restorePrivateProject(projectDoc.id,data.manifest,data.revision,async digest=>{
        assertCurrentOwner(user)
        const stored=await getDocFromServer(doc(projectDoc.ref,'snapshots',digest))
        const d=stored.data()
        if(!stored.exists()||d?.ownerId!==user.uid)throw new Error('Private history snapshot unavailable.')
        return {digest:d.digest,kind:d.kind,body:d.body} as PrivateSnapshot
      },updatedAt))
    }else{
      // Recover the exact old active site without silently inventing missing legacy history.
      const history=await getDocsFromServer(query(collection(projectDoc.ref,'versions'),where('ownerId','==',user.uid),orderBy('index','asc')))
      const versions:Version[]=history.docs.map(row=>({site:exactLegacySite(row.data().siteState),label:String(row.data().label||'Saved version'),time:String(row.data().time||'')}))
      if(!data.siteState)throw new Error('Legacy private active site is missing. No data was overwritten.')
      // Preserve every known historical revision and exact active snapshot. A missing legacy snapshot was already lost by the old writer.
      const active=exactLegacySite(data.siteState)
      const labels=versions.map(v=>canonicalJson(v.site))
      let current=labels.indexOf(canonicalJson(active))
      if(current<0){current=versions.length;versions.push({site:active,label:'Recovered legacy active snapshot'})}
      const historyMessages=await getDocsFromServer(query(collection(projectDoc.ref,'messages'),where('ownerId','==',user.uid),orderBy('index','asc')))
      const messages:Message[]=historyMessages.docs.map(row=>({prompt:String(row.data().prompt||''),reply:String(row.data().reply||''),target:row.data().target||undefined,followUps:Array.isArray(row.data().followUps)?row.data().followUps:[]}))
      results.push({id:projectDoc.id,name:String(data.name||'Untitled'),updatedAt,versions,current,messages})
    }
    assertCurrentOwner(user)
  }
  return results
}

export async function deleteCloudProject(user:User,projectId:string,expectedRevision?:string):Promise<void>{
  assertCurrentOwner(user)
  if(firebaseTarget.mode==='staging'){
    if(firebaseTarget.draftStorage!=='firebase-owner-direct'||!expectedRevision)throw Error('The exact owner draft must be confirmed before deletion. No site was deleted.')
    await directStageOwner.archive(user,projectId,expectedRevision)
    return
  }
  const ref=doc(db,'projects',safeId(projectId))
  const parent=await getDocFromServer(ref)
  if(!parent.exists()||parent.data()?.ownerId!==user.uid)throw new Error('Private project not found.')
  const children=(await Promise.all(['versions','messages','snapshots'].map(name=>getDocsFromServer(query(collection(ref,name),where('ownerId','==',user.uid)))))).flatMap(s=>s.docs)
  if(children.length>=499)throw new Error('Private project requires a server-side deletion operation. No partial deletion occurred.')
  assertCurrentOwner(user)
  const batch=writeBatch(db)
  for(const child of children)batch.delete(child.ref)
  batch.delete(ref)
  await batch.commit()
}

// Live release authority is separate from private Firestore author storage.
export { listPublishedSites, loadPublishedSite, publishSiteToCloud, sanitizeSlug, unpublishSiteFromCloud,
  type PublishedSiteRecord, type PublishedSiteSummary } from './releaseClient'
