import type {RejectionLedgerEntry} from '../codropsParallelHarness'
import type {DraftSession} from './draftSession'
import type {Envelope} from './draftTypes'
export function draftCodropsLedger(session:DraftSession){
 const {db,check,address,seal,unseal}=session
 return {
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


 }
}
