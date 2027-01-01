import type {CardProps} from './types'
import {ImplementationPlanCard} from '../ImplementationPlanCard'
import {readSavedTimeline} from '../../dependencyTimeline'
import {LocalDojoMotion} from '../LocalDojoMotion'
import {PlanReviewCard} from '../../PlanReviewCard'
export function MessagePlanCards({message,i,scope}:CardProps){
  const {messages,hasDraft,site,guest,authUser,activeProjectId,current,setLocalMotionPreview,setMobilePanel,activeRun,localBuildBusy,approveLocalGraphPlan,handleApprovePlan,handleAdjustPlanAnswers,handleDismissPlan}=scope
  return <>
                {message.implementationPlan && <ImplementationPlanCard artifact={message.implementationPlan} messageState={readSavedTimeline(message.dependencyTimeline)?.state ?? 'unverified'} localBuildReady={Boolean(message.localBuildPlan&&!message.localBuildReceipt&&i===messages.length-1&&(!hasDraft||site.sourceKind==='axiom.local-preview.v2'))} />}
                {(message.localPreviewExecution||message.localCapabilityPlan)&&guest&&!authUser&&hasDraft&&site.sourceKind==='axiom.local-preview.v2'&&i===messages.length-1&&<LocalDojoMotion key={activeProjectId+':'+current} projectId={activeProjectId} version={current} serializedSite={JSON.stringify(site)} brief={message.prompt} onVerified={capabilities=>{setLocalMotionPreview({projectId:activeProjectId,version:current,site:JSON.stringify(site),capabilities});setMobilePanel('preview')}}/>}
                {message.localBuildPlan && !message.localBuildReceipt && i===messages.length-1 && (!hasDraft||site.sourceKind==='axiom.local-preview.v2') && (
                  <button type="button" disabled={Boolean(activeRun)||localBuildBusy} onClick={()=>void approveLocalGraphPlan(i)} className="mt-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-black disabled:opacity-50">Approve &amp; Build</button>
                )}
                {message.planReview && (
                  <PlanReviewCard
                    plan={message.planReview}
                    disabled={Boolean(activeRun)}
                    onApprove={() => handleApprovePlan(i)}
                    onAdjustAnswers={
                      typeof message.planReview.clarifyMsgIndex === 'number'
                        ? () => handleAdjustPlanAnswers(i)
                        : undefined
                    }
                    onDismiss={() => handleDismissPlan(i)}
                  />
                )}
  </>
}
