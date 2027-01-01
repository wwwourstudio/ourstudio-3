import type {Dispatch,SetStateAction,RefObject} from 'react'
import type {Site,Message,TodoStepItem,RetryAction} from './builderData'
import type {TodoRunState} from './ThinkingTodo'
import type {GraphTimelineSnapshot} from './dependencyTimeline'
import type {CapabilityBindings} from './capabilityInstallFlow'

export type Set<T>=Dispatch<SetStateAction<T>>
export type ComparisonMutationScope={
 siteRef:RefObject<Site>;activeProjectIdRef:RefObject<string>;currentRef:RefObject<number>
 localBuildLock:RefObject<boolean>;mediaTurnRef:RefObject<unknown>;activeAbortRef:RefObject<AbortController|null>
 activeRunMetaRef:RefObject<{prompt:string;target?:string;startedAt:number;retryBaseVersion?:number;retryAction?:RetryAction;steps:TodoStepItem[]}|null>
 setActiveRun:Set<{prompt:string;target?:string;run:TodoRunState;dependencyTimeline?:GraphTimelineSnapshot}|null>
 setLocalBuildBusy:Set<boolean>;setMessages:Set<Message[]>;setPrompt:Set<string>;setMobilePanel:Set<'chat'|'preview'>;setNotice:Set<string>;setHoverPreviewSite:Set<Site|null>
 commitSite:(next:Site,label:string,source?:string,message?:string,depNodeId?:string,capabilityBindings?:CapabilityBindings,keepLivePreview?:boolean,quiet?:boolean)=>void
}
export type ComparisonSpotlight=(label:string,base:Site,next:Site)=>void
