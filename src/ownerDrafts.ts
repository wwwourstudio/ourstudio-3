import { openDB } from 'idb'
import type { ProjectRecord } from './projectStorage'
import type { Message } from './builderData'
import { canonicalJson, sha256 } from './releaseProtocol'
import { createReceiptEnvelope, verifyReceiptEnvelope, type ReceiptEnvelope } from './receiptEnvelope'
import type { RejectionLedgerEntry } from './codropsParallelHarness'
import {prepareHistoryArchive,restoreHistoryArchive,type HistoryArchivePlan} from './privateHistoryArchive'

export type Draft = {project: ProjectRecord; pending: boolean; contentDigest?:string; recoveredFromPrior?:true}
type Envelope = {tag: string; iv: Uint8Array<ArrayBuffer>; body: ArrayBuffer; codec?:'gzip-v1'|'raw-v1'; digest?:string; contentDigest?:string}
export type DraftSavePointer={schema:'ourstudio.pending-draft.v1';contentDigest:string;baseRevision:string|null}
const MAX_LOCAL_BYTES=128_000_000
const MAX_OWNER_HISTORY_ARCHIVES=4
const boundedRead=async(stream:ReadableStream<Uint8Array>)=>{
 const reader=stream.getReader(),parts:Uint8Array[]=[];let size=0
 try{while(true){const item=await reader.read();if(item.done)break;size+=item.value.byteLength;if(size>MAX_LOCAL_BYTES)throw Error('Local encrypted backup exceeds device budget.');parts.push(item.value)}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 const out=new Uint8Array(size);let offset=0;for(const part of parts){out.set(part,offset);offset+=part.byteLength}return out
}
async function pack(plain:Uint8Array<ArrayBuffer>){if(plain.byteLength>MAX_LOCAL_BYTES)throw Error('Local encrypted backup exceeds device budget.');if(typeof CompressionStream==='undefined')return {codec:'raw-v1' as const,payload:plain};return {codec:'gzip-v1' as const,payload:await boundedRead(new Blob([plain]).stream().pipeThrough(new CompressionStream('gzip')))}}
async function unpack(codec:Envelope['codec'],plain:ArrayBuffer){if(codec==='gzip-v1'){if(typeof DecompressionStream==='undefined')throw Error('Compressed backup reader unavailable.');return boundedRead(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip')))}return new Uint8Array(plain)}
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
  const db = await openDB('ourstudio-drafts-v1', 3, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('keys')) db.createObjectStore('keys')
      if (!db.objectStoreNames.contains('drafts')) db.createObjectStore('drafts')
      if (!db.objectStoreNames.contains('priorDrafts')) db.createObjectStore('priorDrafts')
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
  const damagedLatest=new Set<string>()
  const address = (id:string) => [account,id]
  const aad = (storeName:string,id:string,tag:string,codec?:Envelope['codec'],digest?:string) =>
    codec?bytes.encode(JSON.stringify([storeName,account,id,tag,codec,digest])):
    storeName === 'drafts'
      ? bytes.encode(JSON.stringify([account,id,tag]))
      : bytes.encode(JSON.stringify([storeName,account,id,tag]))
  async function seal(storeName:string, id:string, value:unknown):Promise<Envelope> {
    check()
    const tag = crypto.randomUUID(),iv=crypto.getRandomValues(new Uint8Array(12))
    const json=JSON.stringify(value),digest=await sha256(json),packed=await pack(bytes.encode(json))
    check()
    const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(storeName,id,tag,packed.codec,digest)},key,packed.payload)
    return {tag,iv,body,codec:packed.codec,digest}
  }
  async function unseal<T>(storeName:string, id:string, row:Envelope):Promise<T>{
    if(row.codec!==undefined&&row.codec!=='gzip-v1'&&row.codec!=='raw-v1')throw Error('Backup codec invalid.')
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad(storeName,id,row.tag,row.codec,row.digest)},key,row.body)
    const json=new TextDecoder().decode(await unpack(row.codec,plain));check()
    if(row.codec&&await sha256(json)!==row.digest)throw Error('Backup digest mismatch.')
    return JSON.parse(json) as T
  }
  async function read(id:string,row:Envelope):Promise<Draft>{
    const draft=await unseal<Draft>('drafts',id,row)
    if(draft.project.id!==id||!draft.project.versions[draft.project.current]||typeof draft.pending!=='boolean')throw Error('Invalid local checkpoint.')
    const contentDigest=await sha256(draftContent(draft.project))
    if(draft.contentDigest&&draft.contentDigest!==contentDigest||row.contentDigest&&row.contentDigest!==contentDigest)throw Error('Local checkpoint content digest mismatch.')
    return {...draft,contentDigest}
  }
  const historyStore=()=>openDB('ourstudio-history-archives-v1',1,{
    upgrade(archive){if(!archive.objectStoreNames.contains('historyArchives'))archive.createObjectStore('historyArchives')}
  })
  const saveId=(id:string)=>'save:'+id
  // Atomically retain latest and protected prior checkpoint and retry pointer.
  // All encryption/compression happens before the IDB transaction begins.
  async function replace(id:string,row?:Envelope,pointer?:Envelope){
    check()
    const tx=db.transaction(['drafts','priorDrafts','outbox'],'readwrite',{durability:'strict'})
    try{
      const latest=tx.objectStore('drafts'),prior=tx.objectStore('priorDrafts'),outbox=tx.objectStore('outbox'),addr=address(id)
      const previous:Envelope|undefined=await latest.get(addr)
      if(previous?.tag!==tags.get(id))throw Error('Local draft changed in another window.')
      check()
      if(row){
        if(previous&&!damagedLatest.has(id)&&previous.contentDigest!==row.contentDigest)await prior.put(previous,addr)
        await latest.put(row,addr)
      }else await latest.delete(addr)
      if(pointer)await outbox.put(pointer,address(saveId(id)))
      else await outbox.delete(address(saveId(id)))
      await tx.done
    }catch(e){try{tx.abort()}catch{};await tx.done.catch(()=>{});throw e}
    if(!row){tags.delete(id);damagedLatest.delete(id);return}
    damagedLatest.delete(id)
    tags.set(id,row.tag)
    const saved=await db.get('drafts',address(id))
    if(saved?.tag!==row.tag)throw Error('Local checkpoint could not be verified.')
    await read(id,saved)
  }
  async function checkpoint(project:ProjectRecord,pending:boolean){
    const contentDigest=await sha256(draftContent(project)),row=await seal('drafts',project.id,{project,pending,contentDigest})
    row.contentDigest=contentDigest
    const pointer=pending?await seal('outbox',saveId(project.id),{id:saveId(project.id),projectId:project.id,kind:'save',queuedAt:new Date().toISOString(),payload:{schema:'ourstudio.pending-draft.v1',contentDigest,baseRevision:project.cloudRevision??null}} satisfies OutboxEntry):undefined
    await replace(project.id,row,pointer)
  }
  let queue = Promise.resolve()
  function enqueue<T>(work:()=>Promise<T>) {
    const result = queue.then(work)
    queue = result.then(()=>{},()=>{})
    return result
  }
  return {
    async load(recoverPrior=false) {
      await queue;check()
      const ids = await db.getAllKeys('drafts',IDBKeyRange.bound([account],[account,[]]))
      return Promise.all(ids.map(async k=>{
        const id = (k as string[])[1]
        const row:Envelope = await db.get('drafts',k)
        tags.set(id,row.tag)
        try{return await read(id,row)}catch(error){
          if(!recoverPrior)throw error
          const prior:Envelope|undefined=await db.get('priorDrafts',address(id))
          if(!prior)throw error
          const recovered=await read(id,prior)
          damagedLatest.add(id)
          return {...recovered,pending:true,recoveredFromPrior:true as const}
        }
      }))
    },
    save(project:ProjectRecord,pending:boolean) {
      return enqueue(async()=>{
        check()
        await checkpoint(project,pending)
      })
    },
    remove(id:string) { return enqueue(()=>replace(id)) },
    async restorePrior(id:string){check();const row:Envelope|undefined=await db.get('priorDrafts',address(id));return row?read(id,row):null},
    acknowledge(projectId:string,contentDigest:string,revision:string){
      return enqueue(async()=>{
        check();const row:Envelope|undefined=await db.get('drafts',address(projectId))
        if(!row||row.tag!==tags.get(projectId))throw Error('Local draft changed in another window.')
        const draft=await read(projectId,row)
        if(draft.contentDigest!==contentDigest)return false // newer local draft remains pending
        if(!draft.pending&&draft.project.cloudRevision===revision)return true // threshold checkpoint already confirmed
        await checkpoint({...draft.project,cloudRevision:revision},false);return true
      })
    },

    /** Immutable encrypted archive in a separate database: no active draft
     * mutation, and browser readback alone never authorizes eviction. */
    saveHistoryArchive(project:ProjectRecord) {
      return enqueue(async()=>{
        check()
        const plan=await prepareHistoryArchive(project,account),id=project.id+':'+plan.digest
        const row=await seal('historyArchives',id,plan)
        check()
        const archive=await historyStore()
        try{
          check()
          const tx=archive.transaction('historyArchives','readwrite',{durability:'strict'})
          try{
            const existing=await tx.store.get(address(id))
            check()
            if(!existing){
              const owned=await tx.store.getAllKeys(IDBKeyRange.bound([account],[account,[]]))
              if(owned.length>=MAX_OWNER_HISTORY_ARCHIVES)throw Error('Encrypted history archive count budget reached. Preserve existing archives; no history was evicted.')
              let total=row.body.byteLength
              for(const k of owned){const saved:Envelope|undefined=await tx.store.get(k);if(!saved)throw Error('Encrypted history archive index changed.');total+=saved.body.byteLength}
              if(total>MAX_LOCAL_BYTES)throw Error('Encrypted history archive storage budget reached. Preserve existing archives; no history was evicted.')
              check();await tx.store.add(row,address(id))
            }
            await tx.done
          }catch(e){try{tx.abort()}catch{};await tx.done.catch(()=>{});throw e}
          check()
          const saved:Envelope|undefined=await archive.get('historyArchives',address(id))
          if(!saved)throw Error('Encrypted history archive could not be verified.')
          const decoded=await unseal<HistoryArchivePlan>('historyArchives',id,saved)
          const restored=await restoreHistoryArchive(decoded,account,project.id)
          check()
          if(restored.digest!==plan.digest)throw Error('Encrypted history archive integrity mismatch.')
          return {digest:restored.digest,versionCount:plan.sourceVersions,messageCount:plan.sourceMessages,destination:'encrypted-browser' as const,promotionAllowed:false as const}
        }finally{archive.close()}
      })
    },
    async loadHistoryArchive(projectId:string,digest:string) {
      await queue;check()
      if(!/^[a-f0-9]{64}$/.test(digest))throw Error('Invalid history archive identity.')
      const id=projectId+':'+digest,archive=await historyStore()
      try{
        check()
        const row:Envelope|undefined=await archive.get('historyArchives',address(id));check()
        if(!row)return null
        const restored=await restoreHistoryArchive(await unseal<HistoryArchivePlan>('historyArchives',id,row),account,projectId)
        check()
        if(restored.digest!==digest)throw Error('Encrypted history archive identity mismatch.')
        return restored
      }finally{archive.close()}
    },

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
      await queue;check()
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
      const rows:{id:string;row:Envelope}[]=[]
      for(let i=0;i<chunks.length;i++){
        const segId=projectId+':'+i,digest=await sha256(canonicalJson(chunks[i]))
        segmentDigests.push(digest)
        rows.push({id:segId,row:await seal('chatSegments',segId,{digest,messages:chunks[i]})})
      }
      const manifest=await createReceiptEnvelope<ChatSegmentManifest>('chat-segment-manifest',account+'/'+projectId,{projectId,totalMessages:messages.length,segmentCount:chunks.length,segmentSize:CHAT_SEGMENT_SIZE,segmentDigests})
      const manifestRow=await seal('chatSegments',projectId+':manifest',manifest)
      check()
      const tx=db.transaction('chatSegments','readwrite',{durability:'strict'})
      for(const entry of rows)await tx.store.put(entry.row,address(entry.id))
      await tx.store.put(manifestRow,address(projectId+':manifest'))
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
