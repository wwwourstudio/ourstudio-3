/** Scope-neutral identifier syntax; no protected graph data or task planner. */
export const validOwnerGraphUid=(uid:unknown):uid is string=>typeof uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(uid)
export const validOwnerTaskId=(id:unknown):id is string=>typeof id==='string'&&/^task-[a-f0-9-]{36}$/.test(id)
