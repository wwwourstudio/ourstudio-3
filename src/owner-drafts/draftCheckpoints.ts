import {sha256} from '../releaseProtocol'
import type {ProjectRecord} from '../projectStorage'
import type {Draft,Envelope,OutboxEntry} from './draftTypes'
import type {DraftSession} from './draftSession'
import {draftContent} from './draftRecovery'

/** Exact local CAS: latest, prior and pending retry pointer share one
 * strict durable transaction. No stale-window write can overwrite a draft. */
export function draftCheckpoints(session:DraftSession){
 const {db,account,check,address,seal,unseal,enqueue,waitForWrites}=session
 const tags=new Map<string,string>()
 const damagedLatest=new Set<string>()
  async function read(id:string,row:Envelope):Promise<Draft>{
    const draft=await unseal<Draft>('drafts',id,row)
    if(draft.project.id!==id||!draft.project.versions[draft.project.current]||typeof draft.pending!=='boolean')throw Error('Invalid local checkpoint.')
    const contentDigest=await sha256(draftContent(draft.project))
    if(draft.contentDigest&&draft.contentDigest!==contentDigest||row.contentDigest&&row.contentDigest!==contentDigest)throw Error('Local checkpoint content digest mismatch.')
    return {...draft,contentDigest}
  }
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

 return {
    async load(recoverPrior=false) {
      await waitForWrites();check()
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
 }
}
