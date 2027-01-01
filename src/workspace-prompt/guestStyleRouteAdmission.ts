import type {Site} from '../builderData'
import type {parseProjectGraphRequest} from '../project-graph/plan'
import {planDojoGraphEdit} from '../dojoGraphEdit'

// Guest drafts may use already-qualified local typed style leaves only.
// Explicit project commands, unresolved requests, and signed-in owner graphs
// retain their existing project-graph admission/review workflow.
export function allowsExistingGuestStyleEdit(request:NonNullable<ReturnType<typeof parseProjectGraphRequest>>,text:string,site:Site,guestWithoutOwner:boolean,hasDraft:boolean):boolean {
  if(!guestWithoutOwner||!hasDraft||(request.kind!=='site-operation-plan'&&request.kind!=='site-operation-plan-style'))return false
  try {
    const edit=planDojoGraphEdit(site,[],text)?.plan
    return edit?.kind==='style'&&(edit.key==='color'||edit.key==='fontSize')
  }catch{return false}
}
