import {ReleaseProgressPanel} from '../ReleaseProgressPanel'
import type {PublishModalProps} from './publishModalTypes'
import type {PublishModalModel} from './usePublishModal'
export function PublishWorkflowPanel({model,props}:{model:Pick<PublishModalModel,'workflow'|'setWorkflow'|'publishExact'|'attempt'|'fix'|'failedAttempt'|'fixDescription'|'displayName'|'publishedList'|'slug'|'review'|'chosen'>;props:Pick<PublishModalProps,'versionLabel'|'versionSnapshot'>}){
 const {workflow,setWorkflow,publishExact,attempt,fix,failedAttempt,fixDescription,displayName,publishedList,slug,review,chosen}=model
 const {versionLabel,versionSnapshot}=props
 if(!workflow)return null
 return (
<ReleaseProgressPanel state={workflow} onBack={()=>setWorkflow(null)} onPublish={()=>void publishExact(workflow,attempt.current)} onRetry={fix} failed={failedAttempt} fixDescription={fixDescription} projectName={displayName} versionLabel={versionLabel} publishedAt={publishedList.find(item=>item.slug===slug&&item.versionLabel===versionSnapshot?.label)?.updatedAtLabel} onRepublish={()=>void review(chosen.current,false)} details={<><p>Selected project: {displayName}</p><p className="break-all">Platform link: {chosen.current}</p><p>Qualification and public artifact readback use this exact selected project revision. Repository and optional domain connections remain separate.</p><p>Rollback requires an approved recovery path. No automatic rollback or additional domain change has been requested.</p></>}/>
 )
}
