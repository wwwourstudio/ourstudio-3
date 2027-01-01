import type {ProjectRecord} from '../projectStorage'
import {canonicalJson,sha256} from '../releaseProtocol'
import type {Draft} from './draftTypes'
// Display timestamps and server acknowledgements are not edits.
export function draftContent({updatedAt,cloudRevision,...content}:ProjectRecord) {
  return canonicalJson(content)
}

/** Verifies two independent backup copies produce identical canonical content and SHA-256 digest. */
export async function verifyTwoCopyRestore(
  primary: ProjectRecord,
  backup: ProjectRecord,
): Promise<{ ok: true; digest: string } | { ok: false; reason: string }> {
  const a = draftContent(primary)
  const b = draftContent(backup)
  if (a !== b) return { ok: false, reason: 'Primary and backup restore copies diverge.' }
  return { ok: true, digest: await sha256(a) }
}

export function recoverDrafts(remote:ProjectRecord[]|null, local:Draft[]) {
  const projects = new Map(remote?.map(p=>[p.id,p]))
  const conflicts = new Set<string>()
  for (const {project,pending,recoveredFromPrior} of local) {
    const server = projects.get(project.id)
    if(recoveredFromPrior){conflicts.add(project.id);projects.set(project.id,project);continue}
    if (remote && (!pending || (server && draftContent(server)===draftContent(project)))) continue
    // Preserve the old base on a conflict. Never rebase unsent work onto a
    // newer remote pointer. The owner can export it for separate review.
    if (remote && (server?.cloudRevision !== project.cloudRevision || (server && !project.cloudRevision)))
      conflicts.add(project.id)
    projects.set(project.id,project)
  }
  return {projects:[...projects.values()],conflicts}
}
