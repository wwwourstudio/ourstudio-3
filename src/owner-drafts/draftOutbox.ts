import type {DraftSession} from './draftSession'
import type {Envelope,OutboxEntry} from './draftTypes'
export function draftOutbox(session:DraftSession){
 const {db,account,check,address,seal,unseal,enqueue,waitForWrites}=session
 return {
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
      await waitForWrites();check()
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


 }
}
