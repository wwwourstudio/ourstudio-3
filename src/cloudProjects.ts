import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore'
import type { User } from 'firebase/auth'
import { normalizeSite, type Message, type Site, type Version } from './builderData'
import { OperationType, db, handleFirestoreError } from './firebase'
import { compressSiteMedia, estimateBytes, FIRESTORE_HARD_SITE_BYTES, formatBytes } from './imageCompression'
import type { ProjectRecord } from './projectStorage'
import { matchesPublishedSnapshot } from './publishedSnapshot'

const MAX_CLOUD_PROJECTS = 25
const MAX_CLOUD_VERSIONS = 12
const MAX_CLOUD_MESSAGES = 30
const MAX_PUBLISHED_SITES = 25

function safeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100)
  return cleaned || `id-${Date.now().toString(36)}`
}

/**
 * Recursively strip undefined values so Firestore writes never fail on optional keys.
 */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(item => stripUndefined(item)) as unknown as T
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v)
      }
    }
    return out as T
  }
  return value
}

/**
 * Normalize and bound site state for Firestore (<= 24 top-level keys) while preserving
 * branding, modules, links, and compressed inline images.
 */
export function sanitizeSiteForCloud(rawSite: Site): Site {
  const site = normalizeSite(rawSite)
  const cleanMedia: Site['mediaOverrides'] = {}
  for (const [k, v] of Object.entries(site.mediaOverrides ?? {})) {
    if (!v || typeof v.src !== 'string' || v.src.startsWith('blob:')) continue
    if (v.src.startsWith('data:image/')) {
      cleanMedia[k] = { src: v.src, kind: 'image' }
    } else if (!v.src.startsWith('data:')) {
      cleanMedia[k] = { src: v.src.slice(0, 500), kind: v.kind }
    }
  }
  const cleanLogo =
    site.logo && site.logo.kind === 'upload' && site.logo.src?.startsWith('blob:')
      ? null
      : (site.logo ?? null)

  const sanitized: Site = {
    title: String(site.title || '').slice(0, 200),
    subtitle: String(site.subtitle || '').slice(0, 400),
    accent: String(site.accent || '#e6f66a').slice(0, 20),
    compact: Boolean(site.compact),
    about: Boolean(site.about),
    sections: site.sections.slice(0, 12),
    heroOrder: site.heroOrder.slice(0, 4),
    journeys: site.journeys.slice(0, 12),
    pricing: (site.pricing ?? []).slice(0, 6),
    testimonials: (site.testimonials ?? []).slice(0, 6),
    faq: (site.faq ?? []).slice(0, 10),
    pages: (site.pages ?? []).slice(0, 8),
    activePageId: String(site.activePageId || 'home').slice(0, 64),
    textOverrides: site.textOverrides ?? {},
    styles: site.styles ?? {},
    mediaOverrides: cleanMedia,
    logo: cleanLogo,
  }

  if (site.linkOverrides && Object.keys(site.linkOverrides).length > 0) {
    sanitized.linkOverrides = site.linkOverrides
  }
  if (site.branding) {
    sanitized.branding = site.branding
  }
  if (site.modules && site.modules.length > 0) {
    sanitized.modules = site.modules.slice(0, 12)
  }
  if (site.buildPhase) {
    sanitized.buildPhase = site.buildPhase
  }
  if (site.archetype) {
    sanitized.archetype = site.archetype
  }
  if (site.buildPlan) {
    sanitized.buildPlan = site.buildPlan
  }

  return stripUndefined(sanitized)
}

async function prepareSiteForFirestore(rawSite: Site): Promise<{
  site: Site
  compressedCount: number
  savedBytes: number
}> {
  const compressed = await compressSiteMedia(rawSite)
  const sanitized = sanitizeSiteForCloud(compressed.site)
  const bytes = estimateBytes(sanitized)
  if (bytes > FIRESTORE_HARD_SITE_BYTES) {
    throw new Error(
      `Site media is still too large for cloud storage (${formatBytes(bytes)}, limit ${formatBytes(FIRESTORE_HARD_SITE_BYTES)}). Replace or remove a large inline image and try again.`,
    )
  }
  return {
    site: sanitized,
    compressedCount: compressed.compressedCount,
    savedBytes: compressed.savedBytes,
  }
}

export async function syncUserProfile(user: User, activeProjectId?: string): Promise<void> {
  const path = `users/${user.uid}`
  const ref = doc(db, 'users', user.uid)
  try {
    const existing = await getDoc(ref)
    const displayName = (user.displayName || 'Builder User').slice(0, 100)
    const photoURL = (user.photoURL || '').slice(0, 500)
    const nextActiveId = activeProjectId ? safeId(activeProjectId) : ''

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

export type SaveCloudProjectResult = {
  compressedCount: number
  savedBytes: number
}

export async function saveCloudProject(user: User, project: ProjectRecord): Promise<SaveCloudProjectResult> {
  const pid = safeId(project.id)
  const projectPath = `projects/${pid}`
  const projectRef = doc(db, 'projects', pid)

  const currentIdx = Math.max(0, Math.min(project.versions.length - 1, project.current))
  const preparedActive = await prepareSiteForFirestore(project.versions[currentIdx]?.site ?? project.versions[0].site)
  const activeSite = preparedActive.site
  const boundedVersions = project.versions.slice(-MAX_CLOUD_VERSIONS)
  const boundedMessages = project.messages.slice(-MAX_CLOUD_MESSAGES)

  let existingExists = false
  let existingCreatedAt: unknown = undefined
  try {
    const existing = await getDoc(projectRef)
    existingExists = existing.exists()
    existingCreatedAt = existing.exists() ? existing.data()?.createdAt : undefined
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, projectPath)
  }

  const safeVersionCount = Math.max(1, Math.min(50, Math.floor(boundedVersions.length)))
  const safeCurrentVersion = Math.max(
    0,
    Math.min(
      safeVersionCount - 1,
      Math.floor(currentIdx - Math.max(0, project.versions.length - MAX_CLOUD_VERSIONS)),
    ),
  )
  const safeMessageCount = Math.max(0, Math.min(100, Math.floor(boundedMessages.length)))
  const safeName = (String(project.name || 'Untitled').trim() || 'Untitled').slice(0, 100)
  const safeActivePageId = (String(activeSite.activePageId || 'home').trim() || 'home').slice(0, 64)

  try {
    await setDoc(projectRef, {
      ownerId: user.uid,
      name: safeName,
      activePageId: safeActivePageId,
      currentVersion: safeCurrentVersion,
      versionCount: safeVersionCount,
      messageCount: safeMessageCount,
      siteState: activeSite,
      createdAt: existingExists && existingCreatedAt ? existingCreatedAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    handleFirestoreError(error, existingExists ? OperationType.UPDATE : OperationType.CREATE, projectPath)
  }

  // Save latest version snapshot in subcollection
  const latestV = boundedVersions[boundedVersions.length - 1]
  if (latestV) {
    const vIdx = boundedVersions.length - 1
    const vId = `v-${vIdx}`
    const vPath = `projects/${pid}/versions/${vId}`
    const vRef = doc(db, 'projects', pid, 'versions', vId)
    const preparedLatest =
      latestV === project.versions[currentIdx]
        ? preparedActive
        : await prepareSiteForFirestore(latestV.site)
    try {
      const existingV = await getDoc(vRef)
      await setDoc(vRef, {
        ownerId: user.uid,
        index: vIdx,
        label: String(latestV.label || `Version ${vIdx + 1}`).slice(0, 140),
        time: String(latestV.time || '').slice(0, 32),
        published: Boolean(latestV.published),
        siteState: preparedLatest.site,
        createdAt: existingV.exists() ? existingV.data()?.createdAt ?? serverTimestamp() : serverTimestamp(),
      })
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, vPath)
    }
  }

  // Save latest message in subcollection if present
  const latestM = boundedMessages[boundedMessages.length - 1]
  if (latestM) {
    const mIdx = boundedMessages.length - 1
    const mId = `m-${mIdx}`
    const mPath = `projects/${pid}/messages/${mId}`
    const mRef = doc(db, 'projects', pid, 'messages', mId)
    try {
      const existingM = await getDoc(mRef)
      await setDoc(mRef, {
        ownerId: user.uid,
        index: mIdx,
        prompt: String(latestM.prompt || '').slice(0, 1000),
        reply: String(latestM.reply || '').slice(0, 1200),
        target: String(latestM.target || '').slice(0, 120),
        followUps: Array.isArray(latestM.followUps)
          ? latestM.followUps.slice(0, 4).map(f => ({
              label: String(f.label || '').slice(0, 100),
              prompt: String(f.prompt || '').slice(0, 300),
              ...(f.action ? { action: f.action } : {}),
            }))
          : [],
        createdAt: existingM.exists() ? existingM.data()?.createdAt ?? serverTimestamp() : serverTimestamp(),
      })
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, mPath)
    }
  }

  return {
    compressedCount: preparedActive.compressedCount,
    savedBytes: preparedActive.savedBytes,
  }
}

export async function loadCloudProjects(user: User): Promise<ProjectRecord[]> {
  const path = 'projects'
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', user.uid),
      limit(MAX_CLOUD_PROJECTS),
    )
    const snap = await getDocs(q)
    const results: ProjectRecord[] = []

    for (const docSnap of snap.docs) {
      const data = docSnap.data()
      const pid = docSnap.id

      const versionsQ = query(
        collection(db, 'projects', pid, 'versions'),
        where('ownerId', '==', user.uid),
        orderBy('index', 'asc'),
        limit(MAX_CLOUD_VERSIONS),
      )
      const versionsSnap = await getDocs(versionsQ)
      const versions: Version[] = versionsSnap.docs.map(vDoc => {
        const vd = vDoc.data()
        return {
          site: normalizeSite(vd.siteState as Site),
          label: String(vd.label || 'Saved version'),
          time: String(vd.time || ''),
          published: Boolean(vd.published),
        }
      })

      if (versions.length === 0 && data.siteState) {
        versions.push({
          site: normalizeSite(data.siteState as Site),
          label: 'Cloud snapshot',
          time: '',
        })
      }

      const messagesQ = query(
        collection(db, 'projects', pid, 'messages'),
        where('ownerId', '==', user.uid),
        orderBy('index', 'asc'),
        limit(MAX_CLOUD_MESSAGES),
      )
      const messagesSnap = await getDocs(messagesQ)
      const messages: Message[] = messagesSnap.docs.map(mDoc => {
        const md = mDoc.data()
        return {
          prompt: String(md.prompt || ''),
          reply: String(md.reply || ''),
          target: md.target ? String(md.target) : undefined,
          followUps: Array.isArray(md.followUps) ? md.followUps : [],
        }
      })

      if (versions.length > 0) {
        const currentIdx = Math.max(0, Math.min(versions.length - 1, Number(data.currentVersion || 0)))
        results.push({
          id: pid,
          name: String(data.name || 'Untitled'),
          updatedAt: new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          versions,
          current: currentIdx,
          messages,
        })
      }
    }

    return results
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function deleteCloudProject(user: User, projectId: string): Promise<void> {
  const pid = safeId(projectId)
  const path = `projects/${pid}`
  try {
    // Delete bounded subcollection docs owned by the user first
    const vSnap = await getDocs(
      query(collection(db, 'projects', pid, 'versions'), where('ownerId', '==', user.uid), limit(MAX_CLOUD_VERSIONS)),
    )
    for (const vDoc of vSnap.docs) {
      await deleteDoc(vDoc.ref)
    }
    const mSnap = await getDocs(
      query(collection(db, 'projects', pid, 'messages'), where('ownerId', '==', user.uid), limit(MAX_CLOUD_MESSAGES)),
    )
    for (const mDoc of mSnap.docs) {
      await deleteDoc(mDoc.ref)
    }
    await deleteDoc(doc(db, 'projects', pid))
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path)
  }
}

export type PublishedSiteRecord = {
  slug: string
  title: string
  versionLabel: string
  site: Site
}

export type PublishedSiteSummary = {
  slug: string
  title: string
  versionLabel: string
  updatedAtLabel: string
  url: string
}

export function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
  return cleaned || `site-${Date.now().toString(36)}`
}

export async function publishSiteToCloud(
  user: User,
  rawSlug: string,
  title: string,
  versionLabel: string,
  site: Site,
): Promise<{ slug: string; url: string; compressedCount: number; savedBytes: number }> {
  const slug = sanitizeSlug(rawSlug)
  const path = `published/${slug}`
  const ref = doc(db, 'published', slug)
  const prepared = await prepareSiteForFirestore(site)
  let writeAcknowledged = false
  const expected = { ownerId: user.uid, slug, title: String(title || 'Published site').slice(0, 100), versionLabel: String(versionLabel || 'V1').slice(0, 80), siteState: prepared.site }

  try {
    const existing = await getDoc(ref)
    if (existing.exists() && existing.data()?.ownerId !== user.uid) {
      throw new Error(`The link slug "${slug}" is already claimed by another user. Choose a different slug.`)
    }
    await setDoc(ref, {
      ...expected,
      createdAt: existing.exists() ? existing.data()?.createdAt ?? serverTimestamp() : serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    writeAcknowledged = true
    // Acknowledged write is not enough for a success indicator: read exact snapshot back from the server.
    const verified = await getDocFromServer(ref)
    const data = verified.data()
    if (!verified.exists() || !matchesPublishedSnapshot(data, expected)) {
      throw new Error('The write was acknowledged, but exact live-link readback could not be confirmed. Check Published links before retrying.')
    }
  } catch (error) {
    if (writeAcknowledged) throw new Error('The write was acknowledged, but exact live-link readback could not be confirmed. Check Published links before retrying.')
    if (error instanceof Error && (error.message.includes('already claimed') || error.message.includes('too large'))) {
      throw error
    }
    handleFirestoreError(error, OperationType.WRITE, path)
  }

  const url = `${window.location.origin}/?preview=${encodeURIComponent(slug)}`
  return {
    slug,
    url,
    compressedCount: prepared.compressedCount,
    savedBytes: prepared.savedBytes,
  }
}

export async function listPublishedSites(user: User): Promise<PublishedSiteSummary[]> {
  const path = 'published'
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', user.uid),
      limit(MAX_PUBLISHED_SITES),
    )
    const snap = await getDocsFromServer(q)
    const rows: Array<PublishedSiteSummary & { sortMs: number }> = snap.docs.map(docSnap => {
      const data = docSnap.data()
      const slug = String(data.slug || docSnap.id)
      const updatedTs = data.updatedAt as { toDate?: () => Date } | undefined
      const updatedDate = updatedTs && typeof updatedTs.toDate === 'function' ? updatedTs.toDate() : null
      return {
        slug,
        title: String(data.title || 'Published site'),
        versionLabel: String(data.versionLabel || 'Version unavailable'),
        updatedAtLabel: updatedDate
          ? updatedDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
          : 'Date unavailable',
        url: `${window.location.origin}/?preview=${encodeURIComponent(slug)}`,
        sortMs: updatedDate ? updatedDate.getTime() : 0,
      }
    })
    return rows
      .sort((a, b) => b.sortMs - a.sortMs)
      .map(({ sortMs: _sortMs, ...rest }) => rest)
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function unpublishSiteFromCloud(user: User, rawSlug: string): Promise<void> {
  const slug = sanitizeSlug(rawSlug)
  const path = `published/${slug}`
  const ref = doc(db, 'published', slug)
  try {
    const existing = await getDoc(ref)
    if (!existing.exists()) return
    if (existing.data()?.ownerId !== user.uid) {
      throw new Error('You do not have permission to unpublish this link.')
    }
    await deleteDoc(ref)
  } catch (error) {
    if (error instanceof Error && error.message.includes('permission to unpublish')) {
      throw error
    }
    handleFirestoreError(error, OperationType.DELETE, path)
  }
}

export async function loadPublishedSite(rawSlug: string): Promise<PublishedSiteRecord | null> {
  const slug = sanitizeSlug(rawSlug)
  const path = `published/${slug}`
  try {
    const snap = await getDoc(doc(db, 'published', slug))
    if (!snap.exists()) return null
    const data = snap.data()
    if (!data?.siteState) return null
    return {
      slug: String(data.slug || slug),
      title: String(data.title || 'Published site'),
      versionLabel: String(data.versionLabel || 'Live'),
      site: normalizeSite(data.siteState as Site),
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path)
  }
}

