import type {ProjectRecord} from '../projectStorage'
export type Draft = {project: ProjectRecord; pending: boolean; contentDigest?:string; recoveredFromPrior?:true}
export type Envelope = {tag: string; iv: Uint8Array<ArrayBuffer>; body: ArrayBuffer; codec?:'gzip-v1'|'raw-v1'; digest?:string; contentDigest?:string}
export type DraftSavePointer={schema:'ourstudio.pending-draft.v1';contentDigest:string;baseRevision:string|null}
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
export const CHAT_SEGMENT_SIZE=100
