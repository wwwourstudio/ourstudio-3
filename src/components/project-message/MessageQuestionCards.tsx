import type {CardProps} from './types'
import {auth} from '../../firebase'
import {BrandKitWorkflowCard} from '../BrandKitWorkflowCard'
import {BRAND_KIT_LEAF} from '../../brandKitWorkflow'
import {AssumptionChecklist} from '../../AssumptionChecklist'
export function MessageQuestionCards({message,i,scope}:CardProps){
  const {site,activeProjectId,current,guest,authUser,verifiedAccountReady,cloudHydratedRef,acknowledgedCloud,conflicts,approveGuidedBrandKit,closeGuidedBrandKit,openGuidedBrandKit,activeRun,handleAnswerClarifyingQuestion,handleSubmitClarifyingQuestions,handleEditClarifyingQuestions,openDepMapForNode,setMessages,setNotice}=scope
  return <>
                {message.brandKitWorkflow?.status==='pending'&&<BrandKitWorkflowCard key={message.brandKitWorkflow.revision} site={site} available={message.brandKitWorkflow.projectId===activeProjectId&&message.brandKitWorkflow.versionIndex===current} canApprove={(guest&&!authUser)||Boolean(authUser&&verifiedAccountReady&&cloudHydratedRef.current&&auth.currentUser?.uid===authUser.uid&&acknowledgedCloud.current.has(activeProjectId)&&!conflicts.current.has(activeProjectId))} onApprove={choice=>approveGuidedBrandKit(i,message.brandKitWorkflow!,choice)} onCancel={()=>closeGuidedBrandKit(i,message.brandKitWorkflow!)} onReopen={()=>void openGuidedBrandKit(i)}/>}
                {!message.brandKitWorkflow&&message.repairQuestion?.nodeId===BRAND_KIT_LEAF&&<button type="button" onClick={()=>void openGuidedBrandKit(i)} className="mt-2 min-h-10 rounded-lg border border-line px-3 text-xs font-medium text-white hover:bg-white/10">Review current Brand Kit</button>}
                {!message.brandKitWorkflow&&message.repairQuestion?.nodeId!==BRAND_KIT_LEAF&&message.clarifyingQuestions && message.clarifyingQuestions.length > 0 && (
                  <AssumptionChecklist
                    items={message.clarifyingQuestions}
                    originalBrief={message.clarifyAction?.originalPrompt}
                    disabled={Boolean(activeRun)}
                    submitted={Boolean(message.clarifySubmitted)}
                    headingLabel={message.clarifyAction ? 'Answer before drafting your plan' : undefined}
                    submitLabel={message.repairQuestion?"Submit answer":"Generate Plan"}
                    allowSkip={!message.clarifyAction&&!message.repairQuestion}
                    recommendFirst={!message.clarifyAction&&!message.repairQuestion}
                    onAnswer={(qi, opt, isCustom) => handleAnswerClarifyingQuestion(i, qi, opt, isCustom)}
                    onSubmit={() => handleSubmitClarifyingQuestions(i)}
                    onEdit={() => handleEditClarifyingQuestions(i)}
                    onShowMap={depNodeId => openDepMapForNode({ level: 'warning', depNodeId })}
                  />
                )}
                {!message.brandKitWorkflow&&message.repairQuestion&&message.clarifyingQuestions?.length&&!message.clarifySubmitted&&<button type="button" onClick={()=>{setMessages(prev=>prev.map((m,idx)=>idx===i?{...m,clarifyingQuestions:undefined,reply:'Scoped repair canceled. The dependency is unchanged.'}:m));setNotice('Scoped repair canceled. No dependency changed.')}} className="mt-1 min-h-8 rounded-md px-2 text-xs text-muted hover:text-white">Cancel scoped repair</button>}
  </>
}
