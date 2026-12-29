import {canonicalJson,isHostedPublicUrl,sha256} from '../releaseProtocol.ts'
import {prepareReleaseGraph,activateReleaseGraph,type DesignTarget,type OwnerConfirmation,type QualifiedRun,type ReleaseGraphAuthority} from './releaseDependencyGraph.ts'
import {readReleaseRequest,ReleaseError} from './releaseGate.ts'

const hash=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
/** Trusted server-installed ports only. approvedTarget maps verified owner and
 * private OurStudio project to one customer-owned Firebase Hosting site.
 * Neither target IDs nor domain URLs come from the browser. The durable
 * authority must implement the existing atomic claim/activation contract.
 * stageDesign is idempotent per exact target/release/artifact digest; saveRun
 * must never reset the attempt state of an existing immutable run. */
export interface HostedReleaseAuthority extends ReleaseGraphAuthority {
  /** Store only a server-derived, exact, expiring confirmation. Atomically reject
   * stale run/owner/pointer and any consumed or in-flight activation claim. */
  recordOwnerConfirmation(confirmation:OwnerConfirmation):Promise<boolean>
  /** Durable exact owner/request index, including unknown and committed attempts.
   * saveRun must atomically preserve this identity rather than creating a second run. */
  findHostedRun(ownerId:string,request:import('./releaseGate.ts').ReleaseRequest):Promise<string|null>
  /** List journaled run identities and actual recorded timestamps, not preview URLs. */
  listHostedRuns(ownerId:string):Promise<Array<{runId:string;updatedAtLabel:string}>>
}
export type HostedReadback=(url:string,artifactDigest:string)=>Promise<boolean>

/** Canonical trusted target binding: provider project and site never selected by
 * untrusted request. Firebase-generated hostname only; no arbitrary redirects or
 * user-controlled custom DNS fetches. */
export function hostingUrl(target:DesignTarget):string|null {
  const m=/^firebase-hosting:([a-z][a-z0-9-]{2,62})\/([a-z][a-z0-9-]{2,62})$/.exec(target.targetId)
  const url=m?'https://'+m[2]+'.web.app/':null
  return url&&isHostedPublicUrl(url)?url:null
}

/** Independent HTTPS response from the provider, not a Firestore/staged artifact
 * readback. Native fetch validates TLS. Never follow redirects, accept an error
 * page or unbounded body, send credentials or trust a provider-supplied digest. */
export async function readHostedHttpsArtifact(url:string,artifactDigest:string,fetcher:typeof fetch=fetch):Promise<boolean>{
  if(!isHostedPublicUrl(url)||!hash(artifactDigest))return false
  try{
    const response=await fetcher(url,{method:'GET',redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000),headers:{Accept:'text/html'}})
    if(response.status!==200||response.url!==url||!/^text\/html(?:;|$)/i.test(response.headers.get('content-type')??'')||!response.body)return false
    const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0
    for(;;){const {done,value}=await reader.read();if(done)break;if(!value||size+value.byteLength>5_000_000){await reader.cancel();return false}chunks.push(value);size+=value.byteLength}
    const bytes=new Uint8Array(size);let offset=0
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
    return digest===artifactDigest
  }catch{return false}
}
async function verifiedOwner(authority:HostedReleaseAuthority,token:string){
  const identity=await authority.authenticate(token)
  if(!identity?.verified||!identity.uid)throw new ReleaseError(401,'Verified owner sign-in required.')
  return identity.uid
}
async function checkedRun(authority:HostedReleaseAuthority,uid:string,runId:string){
  if(!hash(runId))throw new ReleaseError(400,'Invalid hosted release run.')
  const saved=await authority.loadRun(uid,runId)
  const run=saved?.run
  if(!run||run.ownerId!==uid||run.runId!==runId)throw new ReleaseError(404,'Owned hosted release run not found.')
  const {runId:_,...body}=run
  if(await sha256(canonicalJson(body))!==runId||run.target.ownerId!==uid||run.target.projectId!==run.request.projectId||run.target.slug!==run.request.slug||
    run.release.ownerId!==uid||run.release.projectId!==run.request.projectId||run.release.revisionDigest!==run.request.revisionDigest||
    run.release.public.slug!==run.request.slug||await sha256(run.release.public.html)!==run.release.public.artifactDigest||!hostingUrl(run.target))
    throw new ReleaseError(409,'Exact owned hosted release run changed.')
  return saved!
}
const summary=(run:QualifiedRun)=>({runId:run.runId,releaseId:run.release.releaseId,slug:run.request.slug,revisionDigest:run.release.revisionDigest,
  artifactDigest:run.release.public.artifactDigest,provenanceDigest:run.release.provenanceDigest,url:hostingUrl(run.target)!})

export function createHostedReleaseController(authority:HostedReleaseAuthority,readHttps:HostedReadback=readHostedHttpsArtifact){
  async function review(token:string,input:unknown){
    const uid=await verifiedOwner(authority,token),request=readReleaseRequest(input)
    const target=await authority.approvedTarget(uid,request)
    if(!target||target.ownerId!==uid||target.projectId!==request.projectId||target.slug!==request.slug||!hostingUrl(target))
      throw new ReleaseError(403,'An owner-approved Firebase Hosting site is required.')
    const previous=await authority.findHostedRun(uid,request)
    if(previous){
      const saved=await checkedRun(authority,uid,previous)
      if(canonicalJson(saved.run.request)!==canonicalJson(request)||saved.run.target.targetId!==target.targetId||
        saved.run.target.connectorDigest!==target.connectorDigest)throw new ReleaseError(409,'Prior exact hosting target changed. Review the existing run.')
      if(saved.attempt==='unknown'||saved.attempt==='committed')return {status:'readback-only' as const,...summary(saved.run)}
      if(saved.attempt!=='not-started'||canonicalJson(saved.run.target)!==canonicalJson(target))throw new ReleaseError(409,'Prior hosted stage is stale.')
      return {status:'awaiting-confirmation' as const,...summary(saved.run)}
    }
    const result=await prepareReleaseGraph(authority,token,request)
    if(result.status!=='awaiting-confirmation')throw new ReleaseError(result.status==='blocked'&&result.blocker.kind==='invalid'?422:503,'Exact hosted revision could not be staged.')
    if(!hostingUrl(result.run.target)||canonicalJson(result.run.target)!==canonicalJson(target))throw new ReleaseError(409,'Approved hosting target changed.')
    // No provider publication or live-link claim during staging.
    return {status:'awaiting-confirmation' as const,...summary(result.run)}
  }
  async function finish(token:string,runId:string,allowActivation:boolean){
    const uid=await verifiedOwner(authority,token),saved=await checkedRun(authority,uid,runId),run=saved.run
    if(saved.attempt==='not-started'){
      if(!allowActivation)return {status:'awaiting-confirmation' as const,...summary(run)}
      // Authenticated explicit POST /publish is the owner action. Generate and
      // persist the confirmation on the server, bound to the exact immutable run.
      const confirmation:OwnerConfirmation={runId,ownerId:uid,action:run.request.rollbackReleaseId?'rollback':'publish',
        expectedActiveId:run.target.activeReleaseId,releaseId:run.release.releaseId,artifactDigest:run.release.public.artifactDigest,
        expiresAt:Date.now()+5*60_000,confirmationId:await sha256(crypto.randomUUID())}
      if(!await authority.recordOwnerConfirmation(confirmation)){
        const current=await checkedRun(authority,uid,runId)
        if(current.attempt==='not-started')throw new ReleaseError(409,'Hosted confirmation could not be bound to this revision.')
      }
    }else if(saved.attempt!=='unknown'&&saved.attempt!=='committed'){
      throw new ReleaseError(409,'Hosted activation state is unknown.')
    }
    // Existing graph authority consumes confirmation atomically, journals attempts
    // before activation, and retries unknown/committed attempts by readback ONLY.
    const result=await activateReleaseGraph(authority,token,runId)
    if(result.status==='blocked')throw new ReleaseError(result.blocker.kind==='stale'?409:503,result.blocker.message)
    if(result.status==='confirmed'&&await readHttps(hostingUrl(run.target)!,run.release.public.artifactDigest))
      return {status:'confirmed' as const,hostingVerified:true as const,...summary(run)}
    return {status:'activation-unknown' as const,runId,retry:'readback-only' as const,error:'Exact provider HTTPS artifact could not be confirmed. Do not activate again.'}
  }
  return {review,activate:(token:string,id:string)=>finish(token,id,true),readback:(token:string,id:string)=>finish(token,id,false),
    async list(token:string){
      const uid=await verifiedOwner(authority,token),rows=await authority.listHostedRuns(uid),result=[]
      for(const entry of rows.slice(0,100)){
        try{
          const verified=await finish(token,entry.runId,false)
          if(verified.status!=='confirmed')continue
          const {run}=await checkedRun(authority,uid,entry.runId)
          result.push({slug:run.request.slug,title:run.release.public.title,versionLabel:run.release.public.versionLabel,updatedAtLabel:entry.updatedAtLabel,url:verified.url})
        }catch{/* Never list an unverified or stale live link. */}
      }
      return result
    }}
}
