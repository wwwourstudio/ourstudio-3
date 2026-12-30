import {useMemo} from 'react'
import {InkPreview} from './InkPreview'
import {KineticPreview} from './KineticPreview'
import {revalidateMotionDraft,type LocalApproval,type MotionScope} from './registry'
/** Local visual draft leaf, designed for embedding in a site-edit preview. Never runs arbitrary code. */
export function VerifiedMotionPreview({draft,scope,approval}:{draft:unknown;scope:MotionScope;approval:LocalApproval}){
 const valid=useMemo(()=>revalidateMotionDraft(draft,scope,approval),[draft,scope,approval])
 if(!valid)return <div data-motion-view="rejected" role="status">Motion preview unavailable: invalid recipe or project scope.</div>
 return <div data-motion-recipe={valid.id} data-source-digest={valid.sourceDigest} data-canonical-execution="false" style={{containerType:'inline-size',width:'100%'}}>{valid.parameters.kind==='ink'?<InkPreview parameters={valid.parameters.values} approvedDeviceCompute={valid.approvedDeviceCompute}/>:<KineticPreview parameters={valid.parameters.values}/>}</div>
}
