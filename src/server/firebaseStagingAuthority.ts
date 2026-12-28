import { canonicalJson, releaseVersionSnapshot, revisionDigest, sha256 } from '../releaseProtocol.ts'
import type { PrivateRelease, PublicRelease, QualifiedArtifact, ReleaseAuthority, ReleaseEnvironment, ReleaseRequest, RequiredReleaseGraph, StoredRevision } from './releaseGate.ts'

type Doc = Record<string, unknown>
interface FirebaseRead {
  get(path:string):Promise<Doc|null>
}
interface FirebaseTransaction extends FirebaseRead {
  set(path:string,data:Doc):void
  delete(path:string):void
}
/** Wire these ports to project-scoped Admin Auth and Firestore server SDKs;
 * no credentials, SDK initialization, network or implicit production fallback here. */
export interface FirebaseStagingTransport extends FirebaseRead {
  projectId:string
  verifyIdToken(token:string,checkRevoked:true):Promise<{uid:string;aud:string;iss:string;email_verified?:boolean}>
  transact<T>(run:(tx:FirebaseTransaction)=>Promise<T>):Promise<T>
}
export interface StagingQualification {
  environment():Promise<ReleaseEnvironment>
  inspect(revision:StoredRevision):Promise<RequiredReleaseGraph>
  qualify(revision:StoredRevision,graph:RequiredReleaseGraph,provenanceDigest:string):Promise<QualifiedArtifact>
}
export interface ApprovedStagingTarget {
  projectId:string; ownerId:string; projectRecordId:string; slug:string
  /** Explicit staging approval; never accept these from client request. */
  purpose:'static-staging-pilot'
}
const validId=(x:unknown):x is string=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(x)
const validHash=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const root='serverStagingReleases/'
/** Only a named, approved owner/project/slug is admitted. Public content is served by the
 * existing release router. Direct Firebase Hosting promotion is a separate external operation. */
export function createFirebaseStagingAuthority(target:ApprovedStagingTarget,db:FirebaseStagingTransport,compiler:StagingQualification):ReleaseAuthority {
  if(target.purpose!=='static-staging-pilot'||target.projectId!==db.projectId||!validId(target.projectId)||
    !validId(target.ownerId)||!validId(target.projectRecordId)||!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(target.slug))
    throw new Error('Explicit approved Firebase staging identity is required.')
  const allowed=(uid:string,project:string)=>uid===target.ownerId&&project===target.projectRecordId
  const path=root+target.slug
  async function environment(){
    const declared=await compiler.environment()
    return {...declared,connectorDigest:await sha256(canonicalJson({connector:declared.connectorDigest,target}))}
  }
  async function load(reader:FirebaseRead,uid:string,pid:string,i:number):Promise<StoredRevision|null>{
    if(!allowed(uid,pid)||!Number.isSafeInteger(i)||i<0)return null
    const base='projects/'+pid
    const doc=await reader.get(base)
    if(!doc||doc.ownerId!==uid||doc.schema!=='private-project-v2'||typeof doc.manifest!=='string'||!validHash(doc.revision)||
      await sha256(doc.manifest)!==doc.revision)return null
    const m=JSON.parse(doc.manifest)
    if(!m||!Array.isArray(m.versionRefs)||!validHash(m.versionRefs[i])||!Number.isSafeInteger(m.current)||typeof m.name!=='string')return null
    const snap=await reader.get(base+'/snapshots/'+m.versionRefs[i])
    if(!snap||snap.ownerId!==uid||snap.kind!=='version'||snap.digest!==m.versionRefs[i]||typeof snap.body!=='string'||
      await sha256('version:'+snap.body)!==snap.digest)return null
    const v=JSON.parse(snap.body)
    if(!v?.site||typeof v.label!=='string'||canonicalJson(releaseVersionSnapshot(v))!==snap.body)return null
    return {ownerId:uid,projectId:pid,index:i,currentIndex:m.current,title:m.name,label:v.label,time:v.time,elementGraph:v.elementGraph,capabilityBindings:v.capabilityBindings,
      site:v.site,manifestBody:doc.manifest,manifestDigest:doc.revision,snapshotDigest:snap.digest}
  }
  function publicRecord(doc:Doc|null):PublicRelease|null {
    const r=doc?.public as PublicRelease|undefined
    return r?{slug:r.slug,title:r.title,versionLabel:r.versionLabel,html:r.html,artifactDigest:r.artifactDigest}:null
  }
  return {
    async authenticate(token){
      try {
        const identity=await db.verifyIdToken(token,true)
        return identity.uid===target.ownerId&&identity.aud===target.projectId&&identity.iss==='https://securetoken.google.com/'+target.projectId&&identity.email_verified===true?{uid:identity.uid,verified:true}:null
      }catch{return null}
    },
    loadRevision:(uid,pid,i)=>load(db,uid,pid,i),
    environment,
    inspectRevision:r=>compiler.inspect(r),
    qualify:(r,g,p)=>compiler.qualify(r,g,p),
    async historicalRelease(uid,slug,id){
      if(uid!==target.ownerId||slug!==target.slug||!validHash(id))return null
      return await db.get(path+'/history/'+id) as PrivateRelease|null
    },
    async commitAtomically(req:ReleaseRequest,release:PrivateRelease){
      if(!allowed(release.ownerId,release.projectId)||req.slug!==target.slug||release.public.slug!==target.slug)return false
      // Hosting release API is deliberately not invoked in a Firestore transaction.
      return db.transact(async tx=>{
        const rev=await load(tx,release.ownerId,req.projectId,req.versionIndex)
        const active=await tx.get(path)
        const prior=req.rollbackReleaseId?await tx.get(path+'/history/'+req.rollbackReleaseId):null
        if(!rev||rev.manifestDigest!==release.provenance.manifestDigest||rev.snapshotDigest!==release.provenance.snapshotDigest||
          await revisionDigest(rev.projectId,rev.index,releaseVersionSnapshot(rev))!==req.revisionDigest||
          (active&&active.ownerId!==release.ownerId)||(!req.rollbackReleaseId&&rev.currentIndex!==rev.index)||
          (req.rollbackReleaseId&&(!prior||prior.ownerId!==release.ownerId||prior.releaseId!==req.rollbackReleaseId)))return false
        const env=await environment()
        if(env.rendererDigest!==release.provenance.rendererDigest||env.recipeDigest!==release.provenance.recipeDigest||
          env.connectorDigest!==release.provenance.connectorDigest||env.adapterVersion!==release.provenance.adapterVersion)return false
        const data={...release,updatedAtLabel:new Date().toISOString()}
        // Conservative limit below the documented Firestore single-document ceiling.
        if(new TextEncoder().encode(canonicalJson(data)).length>700_000)return false
        tx.set(path+'/history/'+release.releaseId,data)
        tx.set(path,data)
        return true
      })
    },
    async readPublic(slug){
      if(slug!==target.slug)return null
      const result=publicRecord(await db.get(path))
      return result&&await sha256(result.html)===result.artifactDigest?result:null
    },
    async list(uid){
      if(uid!==target.ownerId)return []
      // One preapproved slug, so no collection enumeration is needed.
      const doc=await db.get(path), r=publicRecord(doc)
      return doc?.ownerId===uid&&r?[{slug:r.slug,title:r.title,versionLabel:r.versionLabel,updatedAtLabel:String(doc.updatedAtLabel)}]:[]
    },
    async remove(uid,slug){
      if(uid!==target.ownerId||slug!==target.slug)return false
      return db.transact(async tx=>{
        const active=await tx.get(path)
        if(active?.ownerId!==uid)return false
        tx.delete(path)
        return true
      })
    }
  }
}
