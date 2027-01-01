import type {Dispatch,SetStateAction,RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site,Message,Version,SelectedElement,LogLevel,ElementStyle} from '../builderData'
import type {ProjectRecord} from '../projectStorage'
import type {RepairQuestionBinding} from '../repairQuestion'
import type {ResponsiveEvidence} from '../responsiveVerification'
import type {deriveProjectChecklist} from '../projectChecklist'
import type {buildDependencyMap} from '../dependencyMap'
import type {builderComposerDrafts} from '../builderComposerDrafts'
import type {GraphEditPlan} from '../dojoGraphEdit'
import type {GoalPass} from '../localGoalPass'
import type {SiteNeoMode} from '../siteNeoDependencyDag'
import type {NeoDagExecution} from '../neoDagPresentation'
import type {ContextMenuTab,ContextMenuMediaTab} from '../PreviewContextMenu'
import type {workspacePlanRunActions} from '../workspacePlanRunActions'
import type {CapabilityBindings} from '../capabilityInstallFlow'
import type {FooterSocialLink} from '../footerSocial'
import type {LogoPairRequest} from '../logoStudio'
import type {useCloudStatus} from '../workspace-owner/useCloudStatus'
import type {useOwnedProjectGraphWorkspace} from '../project-graph/useProjectGraphWorkspace'
type Setter<T>=Dispatch<SetStateAction<T>>
export type PromptContext={
 incoming:string;text:string;overrideItems?:SelectedElement[]
}
export type PromptSnapshot={snapshotItems:SelectedElement[];snapshotSite:Site}
export type PromptScope=Pick<ReturnType<typeof useCloudStatus>,'setCloudStatus'|'recordCloudFailure'|'settleCloudPhase'> & {
 selectedItems:SelectedElement[];pendingAttachment:{name:string;kind:'image'|'video';file:File}|null;repairDraftRef:RefObject<RepairQuestionBinding|null>;setPrompt:Setter<string>;setMobilePanel:Setter<'chat'|'preview'>;localBuildLock:RefObject<boolean>;setLocalBuildBusy:Setter<boolean>;projectGraphWorkspace:ReturnType<typeof useOwnedProjectGraphWorkspace>['projectGraphWorkspace'];setMessages:Setter<Message[]>;activeProjectIdRef:RefObject<string>;currentRef:RefObject<number>;siteRef:RefObject<Site>;hasDraft:boolean;authUser:User|null;verifiedAccountReady:boolean;cloudHydratedRef:RefObject<boolean>;setNotice:Setter<string>;activeProject:ProjectRecord;checklist:ReturnType<typeof deriveProjectChecklist>;checklistGraph?:ReturnType<typeof buildDependencyMap>;responsiveEvidenceRef:RefObject<ResponsiveEvidence|undefined|null>;
 startGraphPair:(text:string,items:SelectedElement[],send:boolean,incoming:string)=>unknown;goalPassOwnerReady:(owner:string|null)=>boolean;commitSite:(site:Site,label:string,source?:string,logMessage?:string,depNodeId?:string,capabilityBindings?:CapabilityBindings,keepLivePreview?:boolean)=>void;
 executeSiteNeoDag:(mode:SiteNeoMode,options:{nodeIds?:readonly string[];source:'chat'|'map'|'automatic';text:string;submittedPrompt?:string;scopeLabel?:string;unresolvedNote?:string;quality?:boolean})=>Promise<NeoDagExecution|null>;executeGoalPass:(text:string,plan:GoalPass,scopeLabel?:string,unresolvedNote?:string,submittedPrompt?:string)=>unknown;
 guest:boolean;activeRun:unknown;localBuildBusy:boolean;setRequestedTodo:Setter<{projectId:string;revision:number;owner:string|null}|null>;chat:RefObject<HTMLDivElement|null>;localMessagesRef:RefObject<Message[]>;revealMapQuestion:(index:number,questionIndex?:number)=>void;openGuidedBrandKit:(index?:number)=>unknown;openMapOwnerInput:(nodeId:string)=>void;handleInspectFromDepMap:(id:string,pageId?:string,tab?:ContextMenuTab,mediaTab?:ContextMenuMediaTab)=>void;startFirstDraftPair:(text:string,id:string,owner:string|null)=>unknown;runPlanFlow:ReturnType<typeof workspacePlanRunActions>['runPlanFlow'];builderDraftOptions:ReturnType<typeof builderComposerDrafts>;
 ownerNameSave:RefObject<{owner:User;project:string}|null>;cloudSnapshotRef:RefObject<{projects:ProjectRecord[];versions:Version[];current:number;messages:Message[]}>;acknowledgedCloud:RefObject<Map<string,string>>;conflicts:RefObject<Set<string>>;confirmed:RefObject<Map<string,string>>;cloudWrites:RefObject<Promise<unknown>>;queuePixelWave:(before:Site,after:Site)=>void;versionsRef:RefObject<Version[]>;setProjects:Setter<ProjectRecord[]>;setHoverPreviewSite:Setter<Site|null>;setVersions:Setter<Version[]>;setCurrent:Setter<number>;setWavePulse:Setter<number>;addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void;reconnect:Setter<number>;formatTime:()=>string;updateElementStyle:(id:string,style:ElementStyle,label:string)=>void;updateElementText:(id:string,text:string)=>void;
 executeTypedGraphEdit:(site:Site,plan:GraphEditPlan,text:string,incoming?:string)=>Promise<{ok:boolean;message:string}>;commitFooterSocialLinks:(links:FooterSocialLink[])=>boolean;current:number;scopedModuleRemoval:(site:Site,moduleId:string)=>Site['dojoIntent'];setSelectedItems:Setter<SelectedElement[]>;setNoticeUndoIndex:Setter<number|null>;handleGenerateLogoPair:(request:LogoPairRequest)=>unknown;startAiImageTurn:(prompt:string,targetId:string,targetLabel:string,batch?:number,index?:number)=>unknown
}
