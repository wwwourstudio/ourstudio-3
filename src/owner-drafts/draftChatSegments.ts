import type {Message} from '../builderData'
import {canonicalJson,sha256} from '../releaseProtocol'
import {createReceiptEnvelope,verifyReceiptEnvelope,type ReceiptEnvelope} from '../receiptEnvelope'
import type {DraftSession} from './draftSession'
import {CHAT_SEGMENT_SIZE,type Envelope,type ChatSegmentManifest} from './draftTypes'

/** Digest-chained chat segments and manifest under the exact owner/project scope. */
export function draftChatSegments(session:DraftSession){
 const {db,account,check,address,seal,unseal}=session
 return {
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


 }
}
