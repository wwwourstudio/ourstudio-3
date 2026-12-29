import { openDB } from 'idb'
import type { ProjectRecord } from './projectStorage'
import { canonicalJson, sha256 } from './releaseProtocol'

type Draft = {project: ProjectRecord; pending: boolean}
type Envelope = {tag: string; iv: Uint8Array<ArrayBuffer>; body: ArrayBuffer}
const bytes = new TextEncoder()

// The key never leaves this browser profile. This protects stored payloads, not
// against scripts executing in the same origin, or loss of browser site data.
export async function openOwnerDrafts(scope: string[], current: () => boolean) {
  const check = () => { if (!current()) throw Error('Owner session changed.') }
  check()
  const account = await sha256(JSON.stringify(scope))
  const db = await openDB('ourstudio-drafts-v1', 1, {
    upgrade(db) {
      db.createObjectStore('keys')
      db.createObjectStore('drafts')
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
  const aad = (id:string,tag:string) => bytes.encode(JSON.stringify([account,id,tag]))
  async function read(id:string, row:Envelope):Promise<Draft> {
    const plain = await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad(id,row.tag)},key,row.body)
    const draft:Draft = JSON.parse(new TextDecoder().decode(plain))
    check()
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
        const tag = crypto.randomUUID()
        const iv = crypto.getRandomValues(new Uint8Array(12))
        const body = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(project.id,tag)},key,
          bytes.encode(JSON.stringify({project,pending})))
        await replace(project.id,{tag,iv,body})
      })
    },
    remove(id:string) { return enqueue(()=>replace(id)) },
    close() { void queue.then(()=>db.close()) },
  }
}

// Display timestamps and server acknowledgements are not edits.
export function draftContent({updatedAt,cloudRevision,...content}:ProjectRecord) {
  return canonicalJson(content)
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
