import {openDB} from 'idb'
import {sha256} from '../releaseProtocol'
import {createDraftCipher} from './draftCipher'

/** Owner-only IndexedDB connection, address scope and shared serialized writes.
 * Key and owner scope never leave the browser profile. */
export async function openDraftSession(scope:string[],current:()=>boolean){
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

 const address=(id:string)=>[account,id]
 const {seal,unseal}=createDraftCipher(key,account,check)
  let queue = Promise.resolve()
  function enqueue<T>(work:()=>Promise<T>) {
    const result = queue.then(work)
    queue = result.then(()=>{},()=>{})
    return result
  }

 return {db,account,check,address,seal,unseal,enqueue,waitForWrites:()=>queue,close:()=>{void queue.then(()=>db.close())}}
}
export type DraftSession=Awaited<ReturnType<typeof openDraftSession>>
