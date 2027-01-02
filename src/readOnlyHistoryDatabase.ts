/** Never initialize an archive or encryption key merely by opening History.
 * A browser without existing database inventory fails closed; a concurrent
 * deletion is independently caught by the aborted upgrade in each reader. */
export async function requireExistingHistoryDatabase(name:string){
 if(typeof indexedDB==='undefined'||typeof indexedDB.databases!=='function')throw Error('Existing archive inventory unavailable.')
 if(!(await indexedDB.databases()).some(db=>db.name===name&&db.version===1))throw Error('No existing archive on this device.')
}
/** Shared fail-closed reader. A dropped database cannot become an empty archive. */
export async function openExistingHistoryDatabase(name:string){
 await requireExistingHistoryDatabase(name)
 return (await import('idb')).openDB(name,1,{upgrade(_db,_old,_next,tx){void tx.done.catch(()=>{});tx.abort()}})
}
