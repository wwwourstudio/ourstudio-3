import {openDraftSession} from './owner-drafts/draftSession'
import {draftCheckpoints} from './owner-drafts/draftCheckpoints'
import {draftHistoryArchives} from './owner-drafts/draftHistoryArchives'
import {draftOutbox} from './owner-drafts/draftOutbox'
import {draftChatSegments} from './owner-drafts/draftChatSegments'
import {draftCodropsLedger} from './owner-drafts/draftCodropsLedger'
export type {Draft,DraftSavePointer,OutboxEntry,ChatSegmentManifest} from './owner-drafts/draftTypes'
export {CHAT_SEGMENT_SIZE} from './owner-drafts/draftTypes'
export {draftContent,verifyTwoCopyRestore,recoverDrafts} from './owner-drafts/draftRecovery'

/** Compatible owner-local backup interface. Each data workflow shares the same
 * authenticated, encrypted session and original strict write queue. */
export async function openOwnerDrafts(scope:string[],current:()=>boolean){
 const session=await openDraftSession(scope,current)
 return {
  ...draftCheckpoints(session),
  ...draftHistoryArchives(session),
  ...draftOutbox(session),
  ...draftChatSegments(session),
  ...draftCodropsLedger(session),
  close:session.close
 }
}
