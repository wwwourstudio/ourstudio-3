import type {Site} from './builderData'

/** Identity and revision for one selected project’s uncommitted logo read. */
export type LogoUploadScope={owner:object|null;projectId:string;revision:number;site:Site;selectionCount:number;navigationEpoch:number}
type PinnedLogoUploadScope=LogoUploadScope & {snapshot:string}

export function pinLogoUploadScope(scope:LogoUploadScope):PinnedLogoUploadScope|null{
 if(scope.selectionCount!==0)return null
 return {...scope,snapshot:JSON.stringify(scope.site)}
}

/** Reject changes in owner, project, revision, selected element, snapshot or cancellation before any write. */
export function currentLogoUploadScope(pinned:PinnedLogoUploadScope,live:LogoUploadScope,signal:AbortSignal):boolean{
 return !signal.aborted&&pinned.owner===live.owner&&pinned.projectId===live.projectId&&pinned.revision===live.revision&&
   pinned.site===live.site&&pinned.selectionCount===live.selectionCount&&pinned.navigationEpoch===live.navigationEpoch&&
   JSON.stringify(live.site)===pinned.snapshot
}
