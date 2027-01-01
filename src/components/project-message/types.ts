import type {Dispatch,SetStateAction,RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site,Message,Version,SelectedElement,LogLevel,LogEntry} from '../../builderData'
import type {NeoDagExecution} from '../../neoDagPresentation'
import type {GoalPassReceipt} from '../../localGoalPass'
import type {DomainFormDraft} from '../DomainChoicePanel'
import type {workspacePlanQuestionnaireActions} from '../../workspace-interaction/workspacePlanQuestionnaireActions'
import type {workspaceCapabilityQuestionnaireActions} from '../../workspace-interaction/workspaceCapabilityQuestionnaireActions'
import type {workspaceMediaActions} from '../../workspaceMediaActions'
import type {workspaceGraphPairActions} from '../../workspaceGraphPairActions'
import type {workspacePreviewPairActions} from '../../workspacePreviewPairActions'
import type {workspaceElementMutationActions} from '../../workspaceElementMutationActions'
import type {workspaceBrandActions} from '../../workspace-interaction/workspaceBrandActions'
import type {workspaceMessageActions} from '../../workspace-interaction/workspaceMessageActions'
import type {useWorkspacePreviewDocument} from '../../useWorkspacePreviewDocument'
type Setter<T>=Dispatch<SetStateAction<T>>
export type MessageCardScope = Pick<ReturnType<typeof workspacePlanQuestionnaireActions>,'handleRetryAction'|'handleApprovePlan'|'handleAdjustPlanAnswers'|'handleDismissPlan'|'handleAnswerClarifyingQuestion'|'handleSubmitClarifyingQuestions'|'handleEditClarifyingQuestions'>
 & Pick<ReturnType<typeof workspaceCapabilityQuestionnaireActions>,'saveFooterSocialRequest'|'finishCapabilityQuestionnaire'|'confirmCapabilityRemoval'>
 & Pick<ReturnType<typeof workspaceMediaActions>,'handleChooseLogo'|'handleNextLogoPair'|'handleChooseAiImage'|'startAiImageTurn'|'handleSwitchToCuratedVisual'|'handleChooseVisualPreset'>
 & Pick<ReturnType<typeof workspaceGraphPairActions>,'cancelGraphPair'|'previewGraphPair'>
 & Pick<ReturnType<typeof workspacePreviewPairActions>,'handleChooseAB'>
 & Pick<ReturnType<typeof workspaceElementMutationActions>,'applyMediaFile'>
 & Pick<ReturnType<typeof workspaceBrandActions>,'approveGuidedBrandKit'|'closeGuidedBrandKit'|'openGuidedBrandKit'>
 & Pick<ReturnType<typeof workspaceMessageActions>,'copyAssistantMessage'|'reuseAssistantMessage'|'requestRewind'|'handleRewindPreview'|'handleRewindResetSiteAndChat'>
 & Pick<ReturnType<typeof useWorkspacePreviewDocument>,'setLocalMotionPreview'>
 & {
 messages:Message[];current:number;activeRun:unknown;localBuildBusy:boolean;activeProjectId:string;activeProjectIdRef:RefObject<string>;currentRef:RefObject<number>;authUser:User|null;localMessagesRef:RefObject<Message[]>;prompt:string;input:RefObject<HTMLTextAreaElement|null>;pendingAttachment:unknown;repairDraftRef:RefObject<unknown>;setNotice:Setter<string>;setSelectedItems:Setter<SelectedElement[]>;setPrompt:Setter<string>;setMobilePanel:Setter<'chat'|'preview'>;setMessages:Setter<Message[]>;
 openDepMapForNode:(entry?:Pick<LogEntry,'level'|'depNodeId'>)=>void;prefillBuilderDraft:(text:string)=>void;neoDagUndo:RefObject<{before:Site;execution:NeoDagExecution;projectId:string;version:number;owner:string|null}|null>;goalUndo:RefObject<{before:Site;receipt:GoalPassReceipt;projectId:string;version:number;owner:string|null}|null>;undoNeoDag:(execution:NeoDagExecution)=>Promise<void>;undoGoalPass:(receipt:GoalPassReceipt)=>Promise<void>;
 site:Site;addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void;imageUrls:string[];graphPairFocus:{project:string;version:number;index:number;choice:'A'|'B'}|null;setHoverPreviewSite:Setter<Site|null>;rollbackToVersion:(index:number)=>void;
 hasDraft:boolean;openCurrentReleaseReview:()=>void;domainDraftAt:(index:number)=>DomainFormDraft;updateDomainDraft:(index:number,draft:DomainFormDraft)=>void;guest:boolean;approveLocalGraphPlan:(index:number)=>Promise<void>;verifiedAccountReady:boolean;cloudHydratedRef:RefObject<boolean>;acknowledgedCloud:RefObject<Map<string,string>>;conflicts:RefObject<Set<string>>;
 versions:Version[];messageClock:number;rewindConfirm:{projectId:string;revision:number;messageIndex:number;message:Message;target:Version;targetIndex:number}|null;setRewindConfirm:Setter<{projectId:string;revision:number;messageIndex:number;message:Message;target:Version;targetIndex:number}|null>
}
export type CardProps={message:Message;i:number;scope:MessageCardScope}
