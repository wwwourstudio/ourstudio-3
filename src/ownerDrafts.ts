import { openDB } from 'idb'
import type { ProjectRecord } from './projectStorage'
import type { Message } from './builderData'
import { canonicalJson, sha256 } from './releaseProtocol'
import { createReceiptEnvelope, verifyReceiptEnvelope, type ReceiptEnvelope } from './receiptEnvelope'
import type { RejectionLedgerEntry } from './codropsParallelHarness'

type Draft = {project: ProjectRecord; pending: boolean}
type Envelope = {tag: string; iv: Uint8Array<ArrayBuffer>; body: ArrayBuffer}
export type OutboxEntry = {
  id: string
  projectId: string
  kind: 'save' | 'site-dna' | 'delete'
  payload: unknown
  queuedAt: string
}
export type ChatSegmentManifest = Readonly<{
  projectId: string
  totalMessages: number
  segmentCount: number
  segmentSize: number
  segmentDigests: readonly string[]
}>
const bytes = new TextEncoder()
export const CHAT_SEGMENT_SIZE = 100

// The key never leaves this browser profile. This protects stored payloads, not
// against scripts executing in the same origin, or loss of browser site data.
export async function openOwnerDrafts(scope: string[], current: () => boolean) {
  const check = () => { if (!current()) throw Error('Owner session changed.') }
  check()
  const account = await sha256(JSON.stringify(scope))
  const db = await openDB('ourstudio-drafts-v1', 2, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('keys')) db.createObjectStore('keys')
      if (!db.objectStoreNames.contains('drafts')) db.createObjectStore('drafts')
      if (!db.objectStoreNames.contains('outbox')) db.createObjectStore('outbox')
      if (!db.objectStoreNames.contains('chatSegments')) db.createObjectStore('chatSegments')
      if (!db.objectStoreNames.contains('codropsLedger')) db.createObjectStore('codropsLedger')
    },
  })
  const fresh = await crypto.subtle.generateKey({name:'AES-GCM', length:256}, false, ['encrypt','decrypt'])
  check()
  const keys = db.transaction('keys','readwrite')
  const stored = await keys.store.get(account)
  if (!stored) await keys.store.add(fresh, account)
  await keys.done
  const key: CryptoKey = stored ?? fresh
  const tags = new Map<string,string>()
  const address = (id:string) => [account,id]
  const aad = (storeName:string,id:string,tag:string) =>
    storeName === 'drafts'
      ? bytes.encode(JSON.stringify([account,id,tag]))
      : bytes.encode(JSON.stringify([storeName,account,id,tag]))
  async function seal(storeName:string, id:string, value:unknown):Promise<Envelope> {
    const tag = crypto.randomUUID()
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const body = await crypto.subtle.encrypt(
      {name:'AES-GCM', iv, additionalData: aad(storeName, id, tag)},
      key,
      bytes.encode(JSON.stringify(value)),
    )
    return {tag, iv, body}
  }
  async function unseal<T>(storeName:string, id:string, row:Envelope):Promise<T> {
    const plain = await crypto.subtle.decrypt(
      {name:'AES-GCM', iv: row.iv, additionalData: aad(storeName, id, row.tag)},
      key,
      row.body,
    )
    check()
    return JSON.parse(new TextDecoder().decode(plain)) as T
  }
  async function read(id:string, row:Envelope):Promise<Draft> {
    const draft = await unseal<Draft>('drafts', id, row)
    if (draft.project.id !== id || !draft.project.versions[draft.project.current] || typeof draft.pending !== 'boolean')
      throw Error('Invalid local checkpoint.')
    return draft
  }

  // Atomic per-project compare-and-swap also detects a second browser tab.
  async function replace(id:string, row?:Envelope) {
    check()
    const tx = db.transaction('drafts','readwrite',{durability:'strict'})
    const previous:Envelope|undefined = await tx.store.get(address(id))
    if (previous?.tag !== tags.get(id)) throw Error('Local draft changed in another window.')
    check()
    if (row) await tx.store.put(row,address(id))
    else await tx.store.delete(address(id))
    await tx.done
    if (!row) { tags.delete(id); return }
    tags.set(id,row.tag)
    const saved = await db.get('drafts',address(id))
    if (saved?.tag !== row.tag) throw Error('Local checkpoint could not be verified.')
    await read(id,saved)
  }
  let queue = Promise.resolve()
  function enqueue(work:()=>Promise<void>) {
    const result = queue.then(work)
    queue = result.catch(()=>{})
    return result
  }
  return {
    async load() {
      check()
      const ids = await db.getAllKeys('drafts',IDBKeyRange.bound([account],[account,[]]))
      return Promise.all(ids.map(async k=>{
        const id = (k as string[])[1]
        const row:Envelope = await db.get('drafts',k)
        const draft = await read(id,row)
        tags.set(id,row.tag)
        return draft
      }))
    },
    save(project:ProjectRecord,pending:boolean) {
      return enqueue(async()=>{
        check()
        const row = await seal('drafts', project.id, {project, pending})
        await replace(project.id, row)
      })
    },
    remove(id:string) { return enqueue(()=>replace(id)) },

    /** Encrypted outbox queue for durable retry when cloud sync is interrupted. */
    enqueueOutbox(entry: OutboxEntry) {
      return enqueue(async () => {
        check()
        const row = await seal('outbox', entry.id, entry)
        const tx = db.transaction('outbox', 'readwrite', { durability: 'strict' })
        await tx.store.put(row, address(entry.id))
        await tx.done
      })
    },
    async readOutbox(): Promise<OutboxEntry[]> {
      check()
      const ids = await db.getAllKeys('outbox', IDBKeyRange.bound([account], [account, []]))
      const rows = await Promise.all(ids.map(async k => {
        const id = (k as string[])[1]
        const row: Envelope = await db.get('outbox', k)
        return unseal<OutboxEntry>('outbox', id, row)
      }))
      return rows.sort((a, b) => a.queuedAt.localeCompare(b.queuedAt))
    },
    removeOutbox(id: string) {
      return enqueue(async () => {
        check()
        const tx = db.transaction('outbox', 'readwrite', { durability: 'strict' })
        await tx.store.delete(address(id))
        await tx.done
      })
    },

    /** Segmented, digest-chained encrypted chat storage supporting transcripts past 100 messages / 8 MB. */
    async saveChatSegments(projectId: string, messages: readonly Message[]): Promise<ReceiptEnvelope<ChatSegmentManifest>> {
      check()
      const chunks: Message[][] = []
      for (let i = 0; i < messages.length; i += CHAT_SEGMENT_SIZE) {
        chunks.push(messages.slice(i, i + CHAT_SEGMENT_SIZE))
      }
      const segmentDigests: string[] = []
      const tx = db.transaction('chatSegments', 'readwrite', { durability: 'strict' })
      for (let i = 0; i < chunks.length; i += 1) {
        const segId = `${projectId}:${i}`
        const digest = await sha256(canonicalJson(chunks[i]))
        segmentDigests.push(digest)
        const row = await seal('chatSegments', segId, { digest, messages: chunks[i] })
        await tx.store.put(row, address(segId))
      }
      const manifest = await createReceiptEnvelope<ChatSegmentManifest>('chat-segment-manifest', `${account}/${projectId}`, {
        projectId,
        totalMessages: messages.length,
        segmentCount: chunks.length,
        segmentSize: CHAT_SEGMENT_SIZE,
        segmentDigests,
      })
      const manifestRow = await seal('chatSegments', `${projectId}:manifest`, manifest)
      await tx.store.put(manifestRow, address(`${projectId}:manifest`))
      await tx.done
      return manifest
    },
    async loadChatSegments(projectId: string): Promise<{ ok: true; messages: Message[]; manifest: ReceiptEnvelope<ChatSegmentManifest> } | { ok: false; reason: string }> {
      check()
      const manifestRow: Envelope | undefined = await db.get('chatSegments', address(`${projectId}:manifest`))
      if (!manifestRow) return { ok: false, reason: 'No segmented chat manifest stored for this project.' }
      const manifest = await unseal<ReceiptEnvelope<ChatSegmentManifest>>('chatSegments', `${projectId}:manifest`, manifestRow)
      const verified = await verifyReceiptEnvelope(manifest, 'chat-segment-manifest', `${account}/${projectId}`)
      if (!verified.ok) return { ok: false, reason: verified.reason }
      const combined: Message[] = []
      for (let i = 0; i < manifest.payload.segmentCount; i += 1) {
        const segId = `${projectId}:${i}`
        const row: Envelope | undefined = await db.get('chatSegments', address(segId))
        if (!row) return { ok: false, reason: `Missing chat segment ${i}.` }
        const chunk = await unseal<{ digest: string; messages: Message[] }>('chatSegments', segId, row)
        const digest = await sha256(canonicalJson(chunk.messages))
        if (digest !== chunk.digest || digest !== manifest.payload.segmentDigests[i]) {
          return { ok: false, reason: `Integrity mismatch in chat segment ${i}.` }
        }
        combined.push(...chunk.messages)
      }
      return { ok: true, messages: combined, manifest }
    },

    /** Append-only encrypted Codrops rejection ledger persisted locally per owner scope. */
    async saveCodropsLedger(entries: readonly RejectionLedgerEntry[]) {
      check()
      const row = await seal('codropsLedger', 'ledger', entries)
      const tx = db.transaction('codropsLedger', 'readwrite', { durability: 'strict' })
      await tx.store.put(row, address('ledger'))
      await tx.done
    },
    async loadCodropsLedger(): Promise<RejectionLedgerEntry[]> {
      check()
      const row: Envelope | undefined = await db.get('codropsLedger', address('ledger'))
      if (!row) return []
      return unseal<RejectionLedgerEntry[]>('codropsLedger', 'ledger', row)
    },

    close() { void queue.then(()=>db.close()) },
  }
}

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
  for (const {project,pending} of local) {
    const server = projects.get(project.id)
    if (remote && (!pending || (server && draftContent(server)===draftContent(project)))) continue
    // Preserve the old base on a conflict. Never rebase unsent work onto a
    // newer remote pointer. The owner can export it for separate review.
    if (remote && (server?.cloudRevision !== project.cloudRevision || (server && !project.cloudRevision)))
      conflicts.add(project.id)
    projects.set(project.id,project)
  }
  return {projects:[...projects.values()],conflicts}
}
