import {openDB} from 'idb'
import {prepareHistoryArchive,restoreHistoryArchive,type HistoryArchivePlan} from '../privateHistoryArchive'
import type {ProjectRecord} from '../projectStorage'
import type {Envelope} from './draftTypes'
import type {DraftSession} from './draftSession'
import {MAX_LOCAL_BYTES} from './draftCipher'
const MAX_OWNER_HISTORY_ARCHIVES=4

/** Immutable archive database under the same encrypted owner scope. */
export function draftHistoryArchives(session:DraftSession){
 const {account,check,address,seal,unseal,enqueue,waitForWrites}=session
  const historyStore=()=>openDB('ourstudio-history-archives-v1',1,{
    upgrade(archive){if(!archive.objectStoreNames.contains('historyArchives'))archive.createObjectStore('historyArchives')}
  })

 return {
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
      await waitForWrites();check()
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


 }
}
