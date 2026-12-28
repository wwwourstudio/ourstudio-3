import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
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
import type { ProjectRecord } from './projectStorage'

const MAX_CLOUD_PROJECTS = 25
const MAX_CLOUD_VERSIONS = 12
const MAX_CLOUD_MESSAGES = 30

function safeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100)
  return cleaned || `id-${Date.now().toString(36)}`
}

/**
 * Strip base64 data URLs and logo data URLs before persisting to Firestore so
 * documents stay compact and well under Firestore's 1MB limit.
 */
export function sanitizeSiteForCloud(rawSite: Site): Site {
  const site = normalizeSite(rawSite)
  const cleanMedia: Site['mediaOverrides'] = {}
  for (const [k, v] of Object.entries(site.mediaOverrides ?? {})) {
    if (v && typeof v.src === 'string' && !v.src.startsWith('data:') && !v.src.startsWith('blob:')) {
      cleanMedia[k] = { src: v.src.slice(0, 500), kind: v.kind }
    }
  }
  const cleanLogo =
    site.logo && site.logo.kind === 'upload' && site.logo.src?.startsWith('data:')
      ? null
      : (site.logo ?? null)

  return {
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

export async function saveCloudProject(user: User, project: ProjectRecord): Promise<void> {
  const pid = safeId(project.id)
  const projectPath = `projects/${pid}`
  const projectRef = doc(db, 'projects', pid)

  const currentIdx = Math.max(0, Math.min(project.versions.length - 1, project.current))
  const activeSite = sanitizeSiteForCloud(project.versions[currentIdx]?.site ?? project.versions[0].site)
  const boundedVersions = project.versions.slice(-MAX_CLOUD_VERSIONS)
  const boundedMessages = project.messages.slice(-MAX_CLOUD_MESSAGES)

  try {
    const existing = await getDoc(projectRef)
    await setDoc(projectRef, {
      ownerId: user.uid,
      name: String(project.name || 'Untitled').slice(0, 100),
      activePageId: activeSite.activePageId || 'home',
      currentVersion: Math.max(0, Math.min(boundedVersions.length - 1, currentIdx - Math.max(0, project.versions.length - MAX_CLOUD_VERSIONS))),
      versionCount: boundedVersions.length,
      messageCount: boundedMessages.length,
      siteState: activeSite,
      createdAt: existing.exists() ? existing.data()?.createdAt ?? serverTimestamp() : serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, projectPath)
  }

  // Save latest version snapshot in subcollection
  const latestV = boundedVersions[boundedVersions.length - 1]
  if (latestV) {
    const vIdx = boundedVersions.length - 1
    const vId = `v-${vIdx}`
    const vPath = `projects/${pid}/versions/${vId}`
    const vRef = doc(db, 'projects', pid, 'versions', vId)
    try {
      const existingV = await getDoc(vRef)
      await setDoc(vRef, {
        ownerId: user.uid,
        index: vIdx,
        label: String(latestV.label || `Version ${vIdx + 1}`).slice(0, 140),
        time: String(latestV.time || '').slice(0, 32),
        published: Boolean(latestV.published),
        siteState: sanitizeSiteForCloud(latestV.site),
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
): Promise<{ slug: string; url: string }> {
  const slug = sanitizeSlug(rawSlug)
  const path = `published/${slug}`
  const ref = doc(db, 'published', slug)
  const sanitizedSite = sanitizeSiteForCloud(site)

  try {
    const existing = await getDoc(ref)
    if (existing.exists() && existing.data()?.ownerId !== user.uid) {
      throw new Error(`The link slug "${slug}" is already claimed by another user. Choose a different slug.`)
    }
    await setDoc(ref, {
      slug,
      ownerId: user.uid,
      title: String(title || 'Published site').slice(0, 100),
      versionLabel: String(versionLabel || 'V1').slice(0, 80),
      siteState: sanitizedSite,
      createdAt: existing.exists() ? existing.data()?.createdAt ?? serverTimestamp() : serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    if (error instanceof Error && error.message.includes('already claimed')) {
      throw error
    }
    handleFirestoreError(error, OperationType.WRITE, path)
  }

  const url = `${window.location.origin}/?preview=${encodeURIComponent(slug)}`
  return { slug, url }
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

