import type {FooterSocialRequest} from '../footerSocial'
import type {LogoPairRequest} from '../logoStudio'
import type {ModuleType,PendingBuildPlan} from '../site-modules/types'
import type {Site,SectionId,VisualABTest} from './site-types'

export type TodoStepStatus = 'pending' | 'in_progress' | 'done' | 'waiting' | 'failed'

export type TodoStepItem = {
  label: string
  status: TodoStepStatus
  detail?: string
  durationMs?: number
  error?: string
}

export type PlanReviewData = {
  title: string
  summary: string
  intent: 'new-site' | 'add-module' | 'edit'
  originalPrompt: string
  targetModuleType?: ModuleType
  scopeItems: Array<{ label: string; detail: string }>
  decisions: Array<{ question: string; answer: string }>
  plannedSteps: string[]
  status: 'pending' | 'approved' | 'dismissed'
  clarifyMsgIndex?: number
}

export type RetryAction =
  | { kind: 'edit'; prompt: string }
  | {
      kind: 'plan'
      phase: 'auto' | 'review' | 'build'
      intent: 'new-site' | 'add-module'
      originalPrompt: string
      targetModuleType?: ModuleType
      answeredAssumptions?: Array<{ question: string; answer: string }>
      clarifyMsgIndex?: number
    }
  | { kind: 'expand-graph'; msgIndex: number; choice: 'A' | 'B' }

export type Message = {
  speaker?:string
  /** Exact attempt starting revision, separate from successful rewind version. */
  retryBaseVersion?: number
  /** Local time of the actually recorded assistant turn, never backfilled. */
  recordedAtMs?: number
  /** Actual elapsed monotonic runtime; legacy UI duration floors are not evidence. */
  processingElapsedMs?: number
  footerSocialRequest?: FooterSocialRequest
  repairQuestion?: import('../repairQuestion').RepairQuestionBinding
  brandKitWorkflow?: import('../brandKitWorkflow').BrandKitWorkflowBinding
  releaseChatAction?: import('../releaseChatAction').ReleaseChatAction
  localBuildPlan?: import('../graphSiteCompiler').LocalBuildPlan
  localNameExecution?: Awaited<ReturnType<typeof import('../localCompute').runLocalNameEdit>>['execution']
  localStyleExecution?: Awaited<ReturnType<typeof import('../localCompute').runLocalStyleEdit>>['execution']
  graphEditExecution?: import('../dojoGraphEdit').GraphEditExecution
  localCopyExecution?: Awaited<ReturnType<typeof import('../localCompute').runLocalCopyEdit>>['execution']
  localPreviewExecution?: import('../localCompute').LocalPreviewExecution
  localCapabilityPlan?: boolean
  qualityAudit?: import('../dojoQuality').QualityAudit
  featureSuggestions?: {name:string;prompt:string}[]
  neoDagExecution?: import('../neoDagPresentation').NeoDagExecution
  automaticRepair?: import('../automaticRepairPresentation').AutomaticRepairMarker
  goalPassReceipt?: import('../localGoalPass').GoalPassReceipt
  axiomChatReceipt?: import('../axiomBrowserRuntime/chat').AxiomChatReceipt
  siteEvidenceReceipt?: import('../dojoEvidenceQuestion').SiteEvidenceResult
  tutorialStudy?:{reference:string;logicalInstanceId:string;graph:{id:string;deps:string[];state:string}[]}
  researchReceipt?: import('../neoResearch').ResearchReceipt
  githubAuditReceipt?: import('../neoGithubAudit').GithubAuditReceipt
  localExecution?: Awaited<ReturnType<typeof import('../localCompute').runLocalGraph>>['execution']
  localBuildReceipt?: import('../graphSiteCompiler').LocalBuildReceipt
  capabilityInstall?: import('../capabilityInstallFlow').InstallRequest
  capabilityRemove?: { id: string; projectId: string; versionIndex: number; status: 'pending' | 'complete' | 'cancelled' }
  dependencyTimeline?: import('../dependencyTimeline').GraphTimelineSnapshot
  implementationPlan?: import('../implementationPlanArtifact').ImplementationPlanArtifact
  prompt: string
  reply: string
  target?: string
  siteSnapshot?: Site
  versionIndex?: number
  todo?: {
    steps: string[]
    stepItems?: TodoStepItem[]
    thoughts: string[]
    durationMs: number
    failed?: boolean
    stopped?: boolean
    retryAction?: RetryAction
  }
  clarifyingQuestions?: Array<{
    question: string
    options: string[]
    answered?: string
    isCustom?: boolean
    depNodeId?: string
    detail?: string
  }>
  clarifySubmitted?: boolean
  clarifyAction?: {
    kind: 'new-site' | 'add-module'
    originalPrompt: string
    targetModuleType?: ModuleType
    priorAnswers?: Array<{question: string; answer: string}>
  }
  planReview?: PlanReviewData
  retryAction?: RetryAction
  deletedModule?: {
    name: string
    dependencyCount: number
    undoVersionIndex: number
  }
  visualTest?: VisualABTest
  imageTest?: {
    targetId: string
    targetLabel: string
    prompt: string
    aspectRatio: '16:9' | '4:3' | '1:1'
    batch: number
    loading?: boolean
    error?: string
    selected?: 'A' | 'B'
    a?: { title: string; prompt: string; src: string }
    b?: { title: string; prompt: string; src: string }
  }
  logoTest?: {
    request: LogoPairRequest
    batch: number
    selected?: 'A' | 'B'
  }
  followUps?: Array<{
    label: string
    prompt: string
    action?: 'open-logo' | 'upload-logo'
  }>
  localGraphPair?: import('../dojoGraphPair').GraphPairReceipt
  abChoices?: {
    selected: 'A' | 'B'
    kind?: 'edit' | 'homepage' | 'local-preview' | 'local-edit'
    cancelled?: boolean
    locked?: boolean
    scope?: AbTargetScope
    plan?: PendingBuildPlan
    a: { title: string; summary: string; swatch?: string; site: Site }
    b: { title: string; summary: string; swatch?: string; site: Site }
  }
}

export type AbTargetScope = {
  pageId: string
  pageName: string
  sectionId?: SectionId
  sectionLabel: string
  allowedElementIds?: string[]
  isGlobalHomepage?: boolean
}
export type LogLevel = 'error' | 'warning' | 'info'
export type LogFilter = 'all' | LogLevel
export type LogEntry = { id: number; level: LogLevel; source: string; message: string; time: string; depNodeId?: string }
