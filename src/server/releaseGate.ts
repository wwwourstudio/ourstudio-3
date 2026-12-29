import { canonicalJson, REQUIRED_RELEASE_WIDTHS, revisionDigest, releaseVersionSnapshot, sha256 } from '../releaseProtocol.ts'

export class ReleaseError extends Error {
  readonly status: number
  constructor(status: number, message: string) { super(message); this.status = status }
}
const requireCheck = (ok: unknown, status: number, message: string) => {
  if (!ok) throw new ReleaseError(status, message)
}

export type ReleaseRequest = {
  slug: string; projectId: string; versionIndex: number; revisionDigest: string;
  /** Only for explicit restoration of a previously committed historical revision. */
  rollbackReleaseId?: string
}
export type StoredRevision = {
  ownerId: string; projectId: string; index: number; currentIndex: number; label: string; title: string;
  time?:string; elementGraph?:unknown; capabilityBindings?:unknown
  manifestBody:string; manifestDigest:string; snapshotDigest:string;
  site: { buildPhase?: string; modules?: unknown[]; [key: string]: unknown }
}
/** Server-configured immutable deployment environment, never supplied by a browser. */
export type ReleaseEnvironment = {
  rendererDigest:string; recipeDigest:string; connectorDigest:string; adapterVersion:string;
}
export type ReleaseProvenance = ReleaseEnvironment & {manifestDigest:string;snapshotDigest:string;graphDigest:string}
export type ServerReceipt = {
  id: string; revisionDigest: string; artifactDigest: string; provenanceDigest:string; passed: boolean; authority: 'server'
  endpoint?: { real: boolean; demo: boolean }
}
/** Produced ONLY inside a trusted server adapter, never accepted from an HTTP request. */
export type RequiredReleaseGraph = { requiredLeafIds: string[]; requiredEndpointIds: string[]; unresolvedRequiredFields: string[] }
export type QualifiedArtifact = { html: string; receipts: ServerReceipt[] }
export type PublicRelease = {
  slug: string; title: string; versionLabel: string; html: string; artifactDigest: string
}
export type PrivateRelease = {
  releaseId: string; ownerId: string; projectId: string; versionIndex: number; revisionDigest: string;
  public: PublicRelease; evidence: ServerReceipt[]; provenance:ReleaseProvenance; provenanceDigest:string
}
/** Provider-neutral authority. The commit operation MUST atomically check ownership, slug ownership,
 * revision digest/current index (except a verified rollback), and historical release identity. */
export interface ReleaseAuthority {
  authenticate(token: string): Promise<{uid: string; verified: boolean} | null>
  loadRevision(ownerId: string, projectId: string, index: number): Promise<StoredRevision | null>
  /** Independent server compiler discovers all required graph leaves including runtime endpoints. */
  inspectRevision(revision: StoredRevision): Promise<RequiredReleaseGraph>
  /** Resolve this from the approved server configuration, not from project content. */
  environment(revision: StoredRevision): Promise<ReleaseEnvironment>
  qualify(revision: StoredRevision, graph: RequiredReleaseGraph, provenanceDigest:string): Promise<QualifiedArtifact>
  historicalRelease(ownerId: string, slug: string, releaseId: string): Promise<PrivateRelease | null>
  commitAtomically(request: ReleaseRequest, release: PrivateRelease): Promise<boolean>
  readPublic(slug: string): Promise<PublicRelease | null>
  list(ownerId: string): Promise<Array<{slug: string; title: string; versionLabel: string; updatedAtLabel: string}>>
  remove(ownerId: string, slug: string): Promise<boolean>
}

const slugPattern = /^[a-z0-9][a-z0-9_-]{0,63}$/
const idPattern = /^[a-zA-Z0-9_-]{1,128}$/
const digestPattern = /^[a-f0-9]{64}$/
export const validReleaseSlug = (x: unknown): x is string => typeof x === 'string' && slugPattern.test(x)
export function readReleaseRequest(value: unknown): ReleaseRequest {
  const x = value as Record<string, unknown> | null
  const allowed = ['slug','projectId','versionIndex','revisionDigest','rollbackReleaseId']
  requireCheck(x && typeof x === 'object' && Object.keys(x).every(k=>allowed.includes(k)),400,'Invalid release request; client evidence is not accepted.')
  requireCheck(validReleaseSlug(x!.slug) && typeof x!.projectId === 'string' && idPattern.test(x!.projectId) &&
    Number.isSafeInteger(x!.versionIndex) && Number(x!.versionIndex)>=0 &&
    typeof x!.revisionDigest === 'string' && digestPattern.test(x!.revisionDigest) &&
    (x!.rollbackReleaseId===undefined || typeof x!.rollbackReleaseId==='string' && digestPattern.test(x!.rollbackReleaseId)),400,'Invalid release identity.')
  return x as unknown as ReleaseRequest
}

/** Qualification performs no activation or publication; keep exact proof attached to the artifact. */
export async function qualifyExactRevision(authority: ReleaseAuthority, uid: string, req: ReleaseRequest): Promise<PrivateRelease> {
  const revision = await authority.loadRevision(uid,req.projectId,req.versionIndex)
  requireCheck(revision && revision.ownerId===uid && revision.projectId===req.projectId && revision.index===req.versionIndex,404,'Private revision not found.')
  const rev = revision!
  const snapshot=releaseVersionSnapshot(rev)
  const digest = await revisionDigest(rev.projectId,rev.index,snapshot)
  const manifest=JSON.parse(rev.manifestBody) as {current?:number;versionRefs?:string[];name?:string}
  requireCheck(digestPattern.test(rev.manifestDigest) && digestPattern.test(rev.snapshotDigest) &&
    await sha256(rev.manifestBody)===rev.manifestDigest &&
    await sha256('version:'+canonicalJson(snapshot))===rev.snapshotDigest &&
    Array.isArray(manifest.versionRefs) && manifest.versionRefs[rev.index]===rev.snapshotDigest &&
    manifest.current===rev.currentIndex && manifest.name===rev.title,409,'Private manifest or snapshot changed.')
  requireCheck(digest===req.revisionDigest,409,'Saved revision changed. Sync and review the exact revision before retrying.')
  requireCheck(!rev.site.dojoIntent,422,'General Dojo requirements include an owner dashboard and unqualified connections; release verification is not available yet.')
  requireCheck(rev.site.sourceKind!=='axiom.local-preview.v2',422,'This local preview is not an independently qualified build.')
  requireCheck(rev.site.buildPhase==='compiled',422,'The website plan must be completed before release.')
  // Current modules are preview/demo implementations. No receipt may promote them by labeling a mock as real.
  requireCheck(!rev.site.modules?.length,422,'Installed dynamic modules require real endpoints; preview/demo modules cannot be published.')
  let rollbackArtifactDigest:string|undefined
  if (req.rollbackReleaseId) {
    const prior = await authority.historicalRelease(uid,req.slug,req.rollbackReleaseId)
    requireCheck(prior && prior.ownerId===uid && prior.projectId===req.projectId && prior.versionIndex===req.versionIndex &&
      prior.revisionDigest===digest && prior.releaseId===req.rollbackReleaseId && prior.public.slug===req.slug &&
      await sha256(prior.public.html)===prior.public.artifactDigest &&
      await sha256(canonicalJson(prior.provenance))===prior.provenanceDigest &&
      await sha256(canonicalJson({uid,projectId:prior.projectId,index:prior.versionIndex,digest,provenanceDigest:prior.provenanceDigest,publicRecord:prior.public}))===prior.releaseId,
      409,'Rollback target is not an intact, previously released revision.')
    rollbackArtifactDigest=prior!.public.artifactDigest
  } else requireCheck(rev.currentIndex===rev.index,409,'Select and sync the exact current revision before releasing it.')

  const graph=await authority.inspectRevision(rev)
  requireCheck(graph && Array.isArray(graph.requiredLeafIds) && graph.requiredLeafIds.length>0 &&
    Array.isArray(graph.requiredEndpointIds) && Array.isArray(graph.unresolvedRequiredFields) && graph.unresolvedRequiredFields.length===0,422,'Required graph inputs are incomplete.')
  const deployment=await authority.environment(rev)
  requireCheck(deployment && [deployment.rendererDigest,deployment.recipeDigest,deployment.connectorDigest].every(d=>digestPattern.test(d)) &&
    typeof deployment.adapterVersion==='string' && /^[a-zA-Z0-9._/-]{1,128}$/.test(deployment.adapterVersion),503,'Release environment unqualified.')
  const provenance:ReleaseProvenance={rendererDigest:deployment.rendererDigest,recipeDigest:deployment.recipeDigest,connectorDigest:deployment.connectorDigest,adapterVersion:deployment.adapterVersion,
    manifestDigest:rev.manifestDigest,snapshotDigest:rev.snapshotDigest,graphDigest:await sha256(canonicalJson(graph))}
  const provenanceDigest=await sha256(canonicalJson(provenance))
  const required = ['compiler','public-artifact',...REQUIRED_RELEASE_WIDTHS.map(w=>'responsive:'+w),
    ...graph.requiredLeafIds.map(id=>'leaf:'+id),...graph.requiredEndpointIds.map(id=>'endpoint:'+id)]
  requireCheck(new Set(required).size===required.length,422,'Duplicate required evidence identity.')
  // Fix the required evidence inventory before handing a copy to the qualifier.
  const artifact=await authority.qualify(rev,{requiredLeafIds:[...graph.requiredLeafIds],requiredEndpointIds:[...graph.requiredEndpointIds],unresolvedRequiredFields:[...graph.unresolvedRequiredFields]},provenanceDigest)
  requireCheck(artifact && typeof artifact.html==='string' && artifact.html.length>0 && Array.isArray(artifact.receipts),422,'Required qualification is incomplete.')
  const artifactDigest=await sha256(artifact.html)
  requireCheck(!rollbackArtifactDigest||rollbackArtifactDigest===artifactDigest,409,'Rollback must reproduce the exact previously verified design artifact.')
  for(const id of required) {
    const hits=artifact.receipts.filter(r=>r.id===id)
    requireCheck(hits.length===1 && hits[0].passed===true && hits[0].authority==='server' &&
      hits[0].revisionDigest===digest && hits[0].artifactDigest===artifactDigest && hits[0].provenanceDigest===provenanceDigest &&
      (!id.startsWith('endpoint:') || hits[0].endpoint?.real===true && hits[0].endpoint.demo===false),422,'Missing or invalid server receipt: '+id)
  }
  const publicRecord: PublicRelease={slug:req.slug,title:rev.title,versionLabel:rev.label,html:artifact.html,artifactDigest}
  const releaseId=await sha256(canonicalJson({uid,projectId:req.projectId,index:req.versionIndex,digest,provenanceDigest,publicRecord}))
  const record: PrivateRelease={releaseId,ownerId:uid,projectId:req.projectId,versionIndex:req.versionIndex,revisionDigest:digest,public:publicRecord,evidence:artifact.receipts,provenance,provenanceDigest}
  // An adapter must implement transactional compare-and-set; never fall back to a direct client write.
  requireCheck(canonicalJson(await authority.environment(rev))===canonicalJson(deployment),409,'Release environment changed while qualifying.')
  return record
}

export async function releaseExactRevision(authority: ReleaseAuthority, uid: string, req: ReleaseRequest): Promise<PrivateRelease> {
  const record=await qualifyExactRevision(authority,uid,req)
  const publicRecord=record.public
  requireCheck(await authority.commitAtomically(req,record),409,'Release changed while qualifying. Reopen the project and review again.')
  const readback=await authority.readPublic(req.slug)
  requireCheck(readback && canonicalJson(readback)===canonicalJson(publicRecord),503,'Exact public release readback could not be confirmed.')
  return record
}
