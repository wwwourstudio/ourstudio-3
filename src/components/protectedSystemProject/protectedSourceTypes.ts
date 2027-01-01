import type {User} from 'firebase/auth'
import type {RefObject} from 'react'
import type {SourceLabelRequest} from '../../dojoSourceLabelRequest'
import type {SourceChange,SourceFile,SourceProposal,SystemProject} from '../../protectedSystemProject'
import type {DojoSourceReceipt} from '../../dojoSourceContract'
import type {ImportRepairEvidence} from '../../dojoImportRepairContract'
import type {SourceQualification,SourcePushReceipt} from '../../server/sourcePromotion'

export type ProtectedSystemProjectProps={user:User;autoOpenQueue?:boolean;showQueue?:boolean;autoOpenSource?:boolean;showUnavailable?:boolean;requestedSourceLabel?:SourceLabelRequest}
export type SourceOperationContext={
 project:SystemProject|undefined
 file:SourceFile|null
 change:SourceChange|null
 candidate:string|null
 question:string
 busy:boolean
 repairJobEnabled:boolean
 leaf:DojoSourceReceipt|null
 receipt:SourceProposal|null
 qualification:SourceQualification|null
 request:(path:string,signal:AbortSignal,body?:unknown)=>Promise<any>
 requestRef:RefObject<AbortController|null>
 isCurrent:()=>boolean
 clear:()=>void
 setBusy:(next:boolean)=>void
 setBefore:(next:string)=>void
 setAfter:(next:string)=>void
 setReceipt:(next:SourceProposal|null)=>void
 setLeaf:(next:DojoSourceReceipt|null)=>void
 setDiagnostic:(next:ImportRepairEvidence|null)=>void
 setQualification:(next:SourceQualification|null)=>void
 setPushed:(next:SourcePushReceipt|null)=>void
 setRepairJobEnabled:(next:boolean)=>void
 setMessage:(next:string)=>void
}
