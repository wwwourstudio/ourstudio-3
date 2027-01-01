import {parseTutorialSkillCommand,techniqueScope,intakeTutorialReference,applyVerifiedHeroTrace,requestedHeroTraceInBrief} from './neoTechniqueClient'
import {classifyEvidenceQuestion,snapshotSiteEvidence,resolveEvidenceRepair,compoundRepairIntent,normalizeDojoAddress,isNextPillQuestion} from './dojoEvidenceQuestion'
import {runDojoSiteEvidence} from './dojoSiteEvidenceClient'
import {planDojoGraphEdit,planImageAppearanceEdit,graphEditReply,type GraphEditPlan} from './dojoGraphEdit'
import {runDojoGraphEdit} from './dojoGraphEditClient'
import {isGraphPairRequest,planGraphPair,runGraphPair,verifyGraphPair,type GraphPairDecision} from './dojoGraphPair'
import {createBuilderEditBrief,resolveBuilderEditBrief,type BuilderEditBrief} from './builderEditBrief'
import {isAxiomChatCommand,parseAxiomChatCommand,runAxiomChat,validAxiomChatReceipt,axiomChatReply,specialistHelp} from './axiomBrowserRuntime/chat'
import {researchReply,researchProviderLabel,validResearchSource,verifyResearchReceipt} from './neoResearch'
import {isGithubAuditRequest,parseGithubAuditIntent,githubAuditReply} from './neoGithubAudit'
import {runGithubAudit} from './neoGithubAuditClient'
import {GithubAuditCard} from './GithubAuditCard'
import {runDojoResearch} from './neoResearchClient'
import {appendGoalLedger} from './localGoalLedger'
import {LiveDojoPass} from './components/LiveDojoPass'
import {parseGoalPass,verifyGoalUndo,type GoalPass,type GoalPassReceipt} from './localGoalPass'
import {runLocalGoalPass} from './localGoalPassClient'
import {responsiveGeometryCandidates,verifyGeometryRepair} from './responsiveGeometryRepair'
import {planLocalCapabilityBrief} from './localCapabilityPlan'
import {verifyOwnerLocalSession} from './localMotionClient'
import {OWNER_LOCAL_ONLY} from './localOnlyMode'
import {MOTION,PEEL} from '../kits/axiom-site-dojo-scoped-companion-v1/capability-catalog.mjs'
import {LocalDojoMotion} from './components/LocalDojoMotion'
import {generalNewSiteScope,scopeForSite,followUpForScope} from './generalDojoIntent'
import {GENERAL_CAPABILITIES,planCapabilityRemoval,compileGeneralDojo} from './generalDojoGraph'
import {originalLocalPrompt,advisoryPromptFor} from './promptBrief'
import {detectCategory} from './plannerContract'
import {startBlog} from './localBlog'
import {BlogEditor} from './components/BlogEditor'
import {verifySavedPreviewPair} from './initialPreviewVerifier'
import {canonicalJson,sha256} from './releaseProtocol'
import {bindSiteNeoDagScope,planSiteNeoDag,runSiteNeoDependencyDag,type SiteNeoMode} from './siteNeoDependencyDag'
import {makeNeoDagExecution,neoDagSummary,neoNodeUi,neoJobLabel,type NeoDagExecution,type NeoDagMapRun} from './neoDagPresentation'
import {neoIdForNode} from './neoDependencyDag'
import { runLocalGraph, runLocalRepair, runLocalInitialPreview, runLocalCopyEdit, runLocalStyleEdit, runLocalNameEdit } from './localCompute'
import { assistantPlainText, exactRewindVersion, messageTiming, reuseMessagePrompt, timestampAppendedMessages } from './chatMessageActions'
import {checkBrandParameters,type BrandParameterDraft} from './brandKitParameters'
import {BrandKitWorkflowCard} from './components/BrandKitWorkflowCard'
import {BRAND_KIT_LEAF,bindBrandKit,exactBrandKitBinding,checkBrandKitCandidate,validExistingBrandKit,type BrandKitChoices,type BrandKitWorkflowBinding} from './brandKitWorkflow'
import {cloudFailureFor,currentCloudFailures,runCloudRetry,settleCloudFailure,type CloudFailure,type CloudFailures,type CloudSyncPhase} from './cloudSyncRecovery'
import {FooterSocialCard} from './components/FooterSocialCard'
import {detectFooterSocialRequest,normalizeFooterSocialLinks,validSocialUrl,type FooterSocialLink} from './footerSocial'
import {draftRepairQuestion,resolveRepairQuestion,applyRepairAnswer,validRepairAnswer,typedRepairQuestionKind,type RepairQuestionBinding} from './repairQuestion'
import {canRequestOwnerAnswer} from './dependencyMap'
import {deriveProjectChecklist} from './projectChecklist'
import {ProjectChecklistCard} from './components/ProjectChecklistCard'
import {WorkspaceEditor} from './components/WorkspaceEditor'
import {ProjectPreviewCanvas} from './components/ProjectPreviewCanvas'
import {ProjectChatTranscript,ProjectChatControls} from './components/ProjectChatSurface'
import {sourceProjectCompileResult,sourceProjectDependencyRoot,sourceProjectElement,sourceProjectLogs,sourceProjectMetadata,sourceProjectEditPrompt} from './sourceProjectGraph'
import {buildMatrixGraph} from './matrixGraph'
import type {GraphLeafValue} from './components/GraphParameters'
import {sourceProjectTaskGraph} from './sourceProjectTaskGraph'
import {sourceModulesAsDependencyTree,pathFromModuleId,sourceFunctionById} from './sourceModuleGraph'
import {asksEngineeringNotes,dojoEngineeringNotesReply} from './dojoEngineeringNotes'
import {planComponentCodeRequest,validComponentPlacement,type ComponentPlacement} from './dojoComponentGraph'
const SourceProjectCanvas=lazy(()=>import('./components/SourceProjectCanvas').then(m=>({default:m.SourceProjectCanvas})))
import {Assistant,OurStudioSparkle,projectAssistantPresentation,activeProjectAssistantPresentation} from './components/StudioAssistant'
import {StudioComposerFrame,StudioComposerTextarea} from './components/StudioComposer'
import {builderNextActions,isTodoListRequest,nextLeafAction,type BuilderNextAction} from './builderNextActions'
import {availableFeaturePrompts,inspectDojoQuality,isFeaturesRequest,isFixSelected,isQualityRequest,qualityReply,selectedRepairIds,siteRepairChatIntent} from './dojoQuality'
import {rankDojoSuggestions,type SuggestionRequest} from './neoComposerRank'
import {builderComposerDrafts,matchRequirementReview} from './builderComposerDrafts'
import {DomainChoicePanel,initialDomainDraft,type DomainFormDraft} from './components/DomainChoicePanel'
import {detectReleaseChatAction,validReleaseChatAction} from './releaseChatAction'
import {ReleaseChatActionCard} from './components/ReleaseChatActionCard'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminAccess'
import {useSystemEditorScope,systemEditorIdentity,systemEditorPages} from './useSystemEditorScope'
import {SYSTEM_PROJECT_ID} from './protectedSystemProject'
import {PromptAssistActions} from './components/PromptAssistActions'
import {ComposerSuggestionRail} from './components/ComposerSuggestionRail'
import {queueQuestionBlock as composerQuestionBlock} from './promptQueue'
import {PrivateChatMemoryCard,usePrivateChatMemory} from './components/PrivateChatMemoryCard'
import {BrandKitSummary} from './components/BrandKitSummary'
import { buildElementGraph,elementGraphReference } from './elementGraph'
import {selectedElementRole,graphSelectionShape} from './selectedElementRole'
import {resolvePreviewDependency} from './todoContext'
import {historicalProgress} from './chatProgressPresentation'
import { RESPONSIVE_LEAF_ID, responsiveKey, validResponsiveEvidence, verifyResponsiveSite, type ResponsiveEvidence } from './responsiveVerification'
import { createLocalBuildPlan, compileApprovedGraph, repairApprovedGraphLeaf, GRAPH_RECIPE_VERSION } from './graphSiteCompiler'
import { discoverPrivateDojoStage, executePrivateDojoStage } from './privateDojoStageClient'
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode, type SetStateAction } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import {
  buildHomepageSiteFromVariant,
  convertBlueprintToModule,
  requestAiExpandGraph,
  requestAiImages,
  requestAiPlan,
  slugifyPage,
} from './aiClient'
import { computeVariantDiff } from './abDiff'
import { extractVariantVisualPreview } from './abScope'
import { AssumptionChecklist } from './AssumptionChecklist'
import { ChangeABCard } from './ChangeABCard'
import { deleteCloudProject, loadCloudProjects, saveCloudProject, syncUserProfile } from './cloudProjects'
import {
  autoCompileSite,
  buildDependencyMap,
  findFailingLeafPath,
  getNodeAncestors,
  fixDependencyNode,
  requiresOwnerInput,
  type AccountDepContext,
  type AccountViewId,
} from './dependencyMap'
import { AuthModal } from './components/AuthModal'
import { BuilderHeader } from './components/BuilderHeader'
import { DiagnosticsDrawer } from './components/DiagnosticsDrawer'
import { Icon, icons, minimalIcon } from './components/Icon'
import { PreviewToolbar } from './components/PreviewToolbar'
import { SendStopButton } from './components/SendStopButton'
import { ComposerAttachmentButton } from './components/ComposerAttachmentButton'
import { HOME_MEDIA_ACCEPT, validateHomeAttachment, answerHomeContext, homeRevisionKey } from './homeComposerContext'
import {mobilePlanningPanel} from './mobilePlanningPanel'
import {PlanningWorkingMap} from './components/PlanningWorkingMap'
import type {GraphNodeProgress} from './graphSiteCompiler'
import {previewNameEdit} from './previewNameEdit'
import {applyNameProposal} from './localNameEdit'
import {saveVerifiedOwnerName} from './ownerNameCommit'
import {saveVerifiedOwnerBrandKit,saveVerifiedOwnerBrandParameters} from './ownerBrandKitCommit'
import {resolveNewerBuiltVersion,planningStarterSuggestions} from './revisionCoherence'
import {bindAxiomInstancePair,type AxiomInstancePair} from './axiomSiteInstance'
import {OnboardingTour,readTourPersistence} from './components/OnboardingTour'
import {previewStyleEdit} from './previewStyleEdit'
import {previewCopyEdit} from './previewCopy'
import {mapLeafAction} from './mapLeafAction'
import { DependencyMapView } from './DependencyMapView'
import { EditInspector, type SavedElementStyle } from './EditInspector'
import {materializeLegacyHeroRoles} from './previewHeroRoles'
import { openOwnerDrafts, recoverDrafts, draftContent } from './ownerDrafts'
import { saveOwnerPrimary,type OwnerSaveOutcome } from './ownerPrimarySave'
import { auth, firebaseTarget, signOutUser } from './firebase'
import { clearOtherVerificationRequest } from './emailVerificationFlow'
import { compressImageDataUrl, formatBytes } from './imageCompression'
import {
  getFollowUpsForLogoChoice,
  getFollowUpsForLogoTest,
  getFollowUpsForLogoUpload,
  type FollowUpOption,
} from './followUps'
import { ImageABCard, type AiImageOption } from './ImageABCard'
import { LogoABCard } from './LogoABCard'
import { type CustomLogoSpec, type LogoPairRequest } from './logoStudio'
import { SiteBrandingCard, type BrandingTabId } from './SiteBrandingCard'
import { attachModuleToSite, cascadeDeleteModule, classifyChatIntent, countModuleDependencies, type ModuleType } from './modules'
import { currentDeviceDraft, prepareGuestRecovery, recoveryDisposition, assertGuestRecoveryCapacity, bindGuestHandoff, readGuestHandoff, handoffSource, finishGuestHandoff, type GuestHandoff } from './guestDraftRecovery'
import {projectDisplayName,projectNameAfterBuild,isPlaceholderProjectName} from './projectDisplayName'
import { createBlankProject, isEmptyPlanningProject, loadProjectsState, saveProjectsState, freshProjectsState, exportProjectBackup, importProjectBackup, type ProjectRecord } from './projectStorage'
import { PlanReviewCard } from './PlanReviewCard'
import { CapabilityInstallCard } from './components/CapabilityInstallCard'
import { buildCapabilityPreview, removeCapabilityPreview, detectInstallRequest, capabilityReleaseBlockers, type CapabilityBindings, type InstallAnswers } from './capabilityInstallFlow'
import { PreviewContextMenu, type ContextMenuMediaTab, type ContextMenuTab } from './PreviewContextMenu'
import { canHideElement, hiddenOnPage, setElementHidden, safeDeleteTarget, deleteOwnedElement } from './elementVisibility'
import { PublishModal } from './PublishModal'
import { ThinkingTodo, type TodoRunState } from './ThinkingTodo'
import { VisualABCard, type VisualPreset } from './VisualABCard'
import { WaveguideBackground } from './WaveguideBackground'
import { StudioHome } from './components/StudioHome'
import { HomeTypingPlaceholder } from './components/HomeTypingPlaceholder'
import { ImplementationPlanCard } from './components/ImplementationPlanCard'
import { artifactFromAdvisoryResponse } from './implementationPlanArtifact'
import { DependencyGraphTimeline } from './components/DependencyGraphTimeline'
import { graphTimelinePending, graphTimelineBlocked, timelineFromPlanResponse, readSavedTimeline, type GraphTimelineSnapshot } from './dependencyTimeline'
import { StudioLoader } from './components/StudioLoader'
import { PortalTransition, type RouteEntrance } from './components/PortalTransition'
import { DOJO_RUNTIME_NODE_ID, DOJO_UNAVAILABLE,isDojoUnavailableMessage } from './dojoCapabilities'
import { readWorkspaceLocation, workspaceHref, isSystemGraphLocation, SYSTEM_PREVIEW_HREF, SYSTEM_TODO_HREF, systemWorkspaceReturnState, systemWorkspaceReturnProject } from './workspaceRoute'
import {
  assets,
  defaultFaq,
  defaultPricing,
  defaultTestimonials,
  diffSiteChangedTargets,
  documentFor,
  getActivePage,
  getElementLabel,
  getParentElementId,
  normalizeSite,
  original,
  reorderArray,
  sectionLabels,
  type ElementAnimation,
  type ElementStyle,
  type HeroBlockId,
  type LogEntry,
  type LogFilter,
  type LogLevel,
  type Message,
  type RetryAction,
  type SectionId,
  type SelectedElement,
  type Site,
  type TodoStepItem,
  type Version,
} from './builderData'

function formatTime() {
  return new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

const OwnerScopeChat=lazy(()=>import('./components/AdminDojoChat').then(m=>({default:m.AdminDojoChat})))
const OwnerScopeSource=lazy(()=>import('./components/BrowserSystemSource').then(m=>({default:m.BrowserSystemSource})))
const OwnerScopePublish=lazy(()=>import('./components/OwnerSourcePublishReview').then(m=>({default:m.OwnerSourcePublishDrawer})))
const scopeNoop=()=>{}
/** The owner is the lifecycle boundary for every editor state, ref, async callback and cache. */
export default function App() {
  const [identity, setIdentity] = useState<User | null | undefined>(OWNER_LOCAL_ONLY?null:undefined)
  const [authError, setAuthError] = useState(false)
  const [guestHandoff,setGuestHandoff]=useState<GuestHandoff|null>(null)
  const [guestHandoffError,setGuestHandoffError]=useState<{owner:string;message:string}|null>(null)
  useEffect(() => OWNER_LOCAL_ONLY?undefined:onAuthStateChanged(auth, user => { clearOtherVerificationRequest(user?.uid); setAuthError(false); setIdentity(user) }, () => setAuthError(true)), [])
  if (authError) return <main className="grid min-h-dvh place-items-center bg-shell text-sm text-ink" role="alert">Account identity could not be confirmed. Reload to retry.</main>
  if (identity === undefined) return <StudioLoader />
  return <WorkspaceApp key={identity ? 'owner:'+identity.uid : 'guest'} authUser={identity} guestHandoff={identity?(guestHandoff?.owner===identity.uid?guestHandoff:readGuestHandoff(window.sessionStorage,identity.uid)):null} onGuestHandoff={h=>{setGuestHandoff(h);setGuestHandoffError(null)}} guestHandoffError={identity&&guestHandoffError?.owner===identity.uid?guestHandoffError.message:null} onGuestHandoffError={setGuestHandoffError} />
}

export function WorkspaceApp({ authUser,guestHandoff,onGuestHandoff,guestHandoffError,onGuestHandoffError }: { authUser: User | null;guestHandoff:GuestHandoff|null;onGuestHandoff:(h:GuestHandoff|null)=>void;guestHandoffError:string|null;onGuestHandoffError:(e:{owner:string;message:string})=>void }) {
  const guest = authUser === null
  const recoveryAttempt=useRef('')
  const [recoveryBusy,setRecoveryBusy]=useState(false)
  const [recoveryMessage,setRecoveryMessage]=useState('')
  const recoveryLock=useRef(false)
  const [initialStore] = useState(() => guest ? loadProjectsState() : freshProjectsState())
  const [projects, setProjects] = useState<ProjectRecord[]>(initialStore.projects)
  const [initialLocation] = useState(() => readWorkspaceLocation(window.location))
  const [workspaceView, setWorkspaceView] = useState<'home' | 'builder'>(() =>
    initialLocation.view === 'builder' && (!initialLocation.projectId || initialStore.projects.some(p => p.id === initialLocation.projectId))
      ? 'builder' : 'home',
  )
  const [activeProjectId, setActiveProjectId] = useState<string>(() =>
    initialStore.projects.some(p => p.id === initialLocation.projectId) ? initialLocation.projectId! : initialStore.activeId,
  )
  // A single loader follows actual workspace page identity, not edits, modal
  // controls, preview navigation, or other ordinary in-page interactions.
  const routeSequence = useRef(0)
  const workspaceViewRef = useRef(workspaceView)
  const workspaceProjectRef=useRef<string|null>(workspaceView==='builder'?activeProjectId:null)
  const routeTargetRef = useRef<HTMLDivElement>(null)
  const completedEntranceRef=useRef<RouteEntrance|null>(null)
  const [routeLoading,setRouteLoading]=useState<RouteEntrance|null>(()=>({id:0,portal:workspaceView==='builder',waitForPreview:workspaceView==='builder'}))
  const [routePreviewReady,setRoutePreviewReady]=useState<number|null>(null)
  const [routeSettledId,setRouteSettledId]=useState<number|null>(null)
  const [routeParticleKey,setRouteParticleKey]=useState(0)
  const routeScene=routeLoading?'loading':routeSettledId===routeSequence.current?'settled':'entering'
  function showRouteLoader(options:Omit<RouteEntrance,'id'>) {
    if(routeTargetRef.current?.contains(document.activeElement)&&document.activeElement instanceof HTMLElement)document.activeElement.blur()
    completedEntranceRef.current=null
    setRouteLoading({id:++routeSequence.current,...options})
  }
  function transitionWorkspace(nextView:'home'|'builder',nextProject:string|null,verifiedBuild=false,opening:'new'|'saved'='saved') {
    const previous=workspaceViewRef.current
    const changed=previous!==nextView||(nextView==='builder'&&workspaceProjectRef.current!==nextProject)
    if(changed)showRouteLoader({portal:previous==='home'&&nextView==='builder',waitForPreview:nextView==='builder',verifiedBuild,opening})
    workspaceViewRef.current=nextView
    workspaceProjectRef.current=nextProject
    return changed
  }
  function finishRouteLoader(entrance:RouteEntrance) {
    if(routeSequence.current!==entrance.id)return
    completedEntranceRef.current=entrance
    setRouteLoading(null)
  }
  // Commit the uncovered destination first. A RAF scheduled by the loader's
  // animationend can otherwise run before React removes its inert overlay,
  // leaving the route stuck in entering forever. Monitor only committed groups.
  useLayoutEffect(()=>{
    const entrance=completedEntranceRef.current,root=routeTargetRef.current
    if(routeScene!=='entering'||!entrance||!root||routeSequence.current!==entrance.id)return
    let cancelled=false,frame=0,frame2=0
    const complete=()=>{
      if(cancelled||routeSequence.current!==entrance.id||routeTargetRef.current!==root)return
      setRouteSettledId(entrance.id)
      if(['home','builder'].includes(root.dataset.studioRouteView??'')&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)setRouteParticleKey(entrance.id+1)
    }
    const inspect=()=>{
      if(cancelled)return
      const moving=root.getAnimations?.({subtree:true}).filter(animation=>{
        if(typeof CSSTransition==='undefined'||!(animation instanceof CSSTransition))return false
        const element=(animation.effect as KeyframeEffect|null)?.target
        return element instanceof Element&&element.matches('[data-studio-route-group],.os-studio-chat,.os-studio-preview,header')&&['opacity','translate'].includes(animation.transitionProperty)
      })??[]
      if(moving.length)void Promise.allSettled(moving.map(animation=>animation.finished)).then(complete)
      else complete()
    }
    frame=requestAnimationFrame(()=>{frame2=requestAnimationFrame(inspect)})
    // A suspended browser must not leave the workspace permanently inert.
    const deadline=window.setTimeout(complete,1200)
    return()=>{cancelled=true;cancelAnimationFrame(frame);cancelAnimationFrame(frame2);window.clearTimeout(deadline)}
  },[routeScene])
  useLayoutEffect(()=>{
    const entrance=completedEntranceRef.current,root=routeTargetRef.current
    if(routeScene!=='settled'||!entrance||!root||root.inert||routeSequence.current!==entrance.id)return
    completedEntranceRef.current=null
    if(document.activeElement!==root&&root.contains(document.activeElement))return
    const account=entrance.restoreAccount?root.querySelector<HTMLElement>('[aria-label="Account menu"]'):null
    ;(account??root).focus({preventScroll:true})
  },[routeScene])
  const launchLockRef = useRef(false)
  const homeHandoffRef=useRef<{kind:'new'|'selected';projectId:string;owner:string|null;text:string;revisionKey:string}|null>(null)
  const activeProject = projects.find(p => p.id === activeProjectId) ?? projects[0]

  const [versions, setVersions] = useState<Version[]>(activeProject.versions)
  const [current, setCurrent] = useState<number>(activeProject.current)
  const [messages, setStoredMessages] = useState<Message[]>(activeProject.messages)
  const setMessages = useCallback((next:SetStateAction<Message[]>)=>{
    if(typeof next!=='function'){setStoredMessages(next);return}
    const now=Date.now()
    setStoredMessages(previous=>timestampAppendedMessages(previous,next(previous),now))
  },[])
  const [messageClock,setMessageClock]=useState(()=>Date.now())
  useEffect(()=>{const timer=window.setInterval(()=>setMessageClock(Date.now()),30000);return()=>window.clearInterval(timer)},[])
  const memoryProject=useMemo(()=>({...activeProject,id:activeProjectId,versions,current,messages}),[activeProjectId,activeProject.cloudRevision,activeProject.initialPrompt,versions,current,messages])
  const conversationMemory=usePrivateChatMemory(memoryProject,authUser?.uid??null,false)
  const [memoryExpanded,setMemoryExpanded]=useState(false)
  useEffect(()=>setMemoryExpanded(false),[activeProjectId])

  const localMessagesRef = useRef(messages)
  localMessagesRef.current = messages
  const localBuildLock = useRef(false)
  const [localBuildBusy,setLocalBuildBusy] = useState(false)
  const [neoDagMapRun,setNeoDagMapRun]=useState<NeoDagMapRun|null>(null)
  const neoDagUndo=useRef<{before:Site;execution:NeoDagExecution;projectId:string;version:number;owner:string|null}|null>(null)
  const goalUndo=useRef<{before:Site;receipt:GoalPassReceipt;projectId:string;version:number;owner:string|null}|null>(null)
  const [localBuildError,setLocalBuildError] = useState('')
  const [planningProgress,setPlanningProgress]=useState<{projectId:string;revision:number;seal:string;nodes:GraphNodeProgress[]}|null>(null)
  const [prompt, setPrompt] = useState(() => activeProject.messages.length === 0 ? activeProject.initialPrompt ?? '' : '')
  const repairDraftRef=useRef<RepairQuestionBinding|null>(null)
  const brandKitReviewSerial=useRef(0)
  const brandKitApprovalLock=useRef(false)
  const attemptedAutomaticRepairs=useRef(new Set<string>())
  const [requestedTodo,setRequestedTodo]=useState<{projectId:string;revision:number;owner:string|null}|null>(null)
  const [automaticRepairBlocked,setAutomaticRepairBlocked]=useState<{projectId:string;revision:number;ids:string[]}|null>(null)
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')
  const [mobilePanel, setMobilePanel] = useState<'chat' | 'preview'>(() => mobilePlanningPanel(activeProject.versions[activeProject.current]?.site,activeProject.messages,activeProject.id,activeProject.current))
  const [expanded, setExpanded] = useState(false)
  const mobileChatToggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const small = window.matchMedia('(max-width:1023px)')
    const update = () => { if (small.matches) { setExpanded(false); if(mobilePlanningPanel(siteRef.current,localMessagesRef.current,activeProjectIdRef.current,currentRef.current)==='chat')setMobilePanel('chat') } }
    update(); small.addEventListener('change', update)
    return () => small.removeEventListener('change', update)
  }, [])
  const [editMode, setEditMode] = useState(false)
  const [selectedItems, setSelectedItems] = useState<SelectedElement[]>([])
  const selected = selectedItems[selectedItems.length - 1] ?? null
  const [revision, setRevision] = useState(0)
  const [wavePulse, setWavePulse] = useState(0)
  const [notice, setNotice] = useState('')
  const [backupError,setBackupError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [privateAdminOwner,setPrivateAdminOwner]=useState<string|null>(null)
  const systemUser=authUser&&privateAdminOwner===authUser.uid?authUser:null
  const systemScope=useSystemEditorScope(systemUser)
  const sourceHomeHandoff=useRef<{owner:string;text:string;attachment?:File}|null>(null)
  useEffect(()=>{if(sourceHomeHandoff.current?.owner!==authUser?.uid)sourceHomeHandoff.current=null},[authUser?.uid])
  const sourceProjectSite=useMemo(()=>{if(!systemUser)return null;try{return sourceProjectMetadata()}catch{return null}},[systemUser])
  const sourceModulesTree=useMemo(()=>systemUser&&systemScope.sourceDiagnostics?.moduleGraph?sourceModulesAsDependencyTree(systemScope.sourceDiagnostics.moduleGraph):null,[systemUser,systemScope.sourceDiagnostics?.moduleGraph]);
  const sourceTree=useMemo(()=>{const root=systemScope.renderedGraph?.root??sourceProjectDependencyRoot(),modules=sourceModulesTree;const candidates:import('./dependencyMap').DepNode[]=systemScope.generatedComponents.map(c=>({id:'draft-component:'+c.graph.component,label:c.graph.component,sublabel:'Neo-generated reusable source graph · pending project compilation',kind:'group',status:'warning',ownStatus:'warning',issues:[],issueCount:c.files.length,errorCount:0,warningCount:c.files.length,children:c.files.map(file=>({id:'generated-code:'+file.path,label:file.path.split('/').at(-1)??file.path,sublabel:file.path,kind:'leaf',elementId:'generated-code:'+file.path,requirementIds:(c.graph.leaves.find(n=>n.id===file.leafId)?.children??[]).flatMap(id=>{const dependency=c.files.find(f=>f.leafId===id);return dependency?['generated-code:'+dependency.path]:[]}),status:'warning',ownStatus:'warning',issues:[{id:'generated-code:'+file.path+':compile',severity:'warning',code:'SOURCE_COMPONENT_NOT_COMPILED',message:'Neo code generated and independently checked as a leaf; source project compilation and publication are pending.',fixLabel:'Review code'}],issueCount:1,errorCount:0,warningCount:1,children:[]}))}))
 const conversation=systemScope.conversationGraph,agentIds=new Set(['dojo-execution-map','neo-execution-map']),agents=conversation?.children.filter(n=>agentIds.has(n.id))??[],conversationOnly=conversation?{...conversation,children:conversation.children.filter(n=>!agentIds.has(n.id))}:null;
 const tasks=systemScope.queue?sourceProjectTaskGraph(systemScope.queue):null;return sourceProjectCompileResult(systemUser?buildMatrixGraph({rendered:root.children,modules,agents,tasks,conversation:conversationOnly,candidates},systemScope.matrixDraft):root)},[systemUser,systemScope.renderedGraph,sourceModulesTree,systemScope.sourceDiagnostics?.diagnostics,systemScope.generatedComponents,systemScope.queue,systemScope.conversationGraph,systemScope.matrixDraft])
  const sourceLogs=useMemo(()=>[...sourceProjectLogs(sourceTree.root,sourceTree),...(systemScope.sourceDiagnostics?.diagnostics??[]).map((d,i)=>({id:10000+i,level:'error' as const,source:'Local source compiler',message:d.path+':'+d.line+':'+d.column+' · TS'+d.code,time:'Current',depNodeId:sourceTree.nodeMap['source-module:'+d.path]?'source-module:'+d.path:'design-393'})),...(systemScope.sourceStatus?[{id:20000,level:'info' as const,source:'Dojo / Neo',message:systemScope.sourceStatus.message,time:'Current'}]:[])],[sourceTree,systemScope.sourceDiagnostics,systemScope.sourceStatus])
  const editSourceGraphLeaf=(node:import('./dependencyMap').DepNode):GraphLeafValue|null=>{
    const element=systemScope.renderedGraph?.elements.find(e=>e.id===(node.elementId??node.id));if(!element)return null
    const kind=element.kind==='className'||!element.textValue?'className':'label',initial=kind==='className'?element.classValue:element.textValue
    if(!initial)return null
    return {value:initial,label:kind==='className'?'CSS classes':'Text',actionLabel:'Prepare change with Dojo',onCommit:value=>{const prompt=sourceProjectEditPrompt(element,value,kind);if(!prompt)return false;systemScope.askDojo(prompt);setMobilePanel('chat');return true}}
  }
  const [sourceDrawerOpen,setSourceDrawerOpen]=useState(false),[sourceLogFilter,setSourceLogFilter]=useState<LogFilter>('all'),[sourceMapFocusKey,setSourceMapFocusKey]=useState(0),[focusedMatrixGraph,setFocusedMatrixGraph]=useState<string|null>(null)
  const openSystemLogComponent=(entry:LogEntry)=>{const id=entry.depNodeId;if(!id||!sourceTree.nodeMap[id]){setNotice('This diagnostic has no exact mapped component yet. Audit the source graph first.');return}systemScope.selectElement(id);systemScope.navigate('dependencies');setSourceMapFocusKey(v=>v+1);setSourceDrawerOpen(false);setMobilePanel('preview')}

  const [verifiedPlatformAdmin,setVerifiedPlatformAdmin]=useState(false)
  const privateAdminToken=useMemo(()=>async()=>{
    if(!authUser||auth.currentUser?.uid!==authUser.uid)throw Error('Account changed.')
    const token=await authUser.getIdToken()
    if(auth.currentUser?.uid!==authUser.uid)throw Error('Account changed.')
    return token
  },[authUser])
  const adminRouteAttempt=useRef(0),[systemRouteEpoch,setSystemRouteEpoch]=useState(0)
  const openPrivateAdmin=useCallback(()=>{if(!authUser||auth.currentUser?.uid!==authUser.uid)return;const attempt=++adminRouteAttempt.current,from=window.location.pathname+window.location.search;void checkOwnerAdminGraphAccess(authUser).then(allowed=>{if(adminRouteAttempt.current!==attempt||auth.currentUser?.uid!==authUser.uid||window.location.pathname+window.location.search!==from)return;if(!allowed){setVerifiedPlatformAdmin(false);setNotice('Verified Super Admin graph access is unavailable.');return}if(!isSystemGraphLocation(window.location)){const returnProject=workspaceViewRef.current==='builder'?workspaceProjectRef.current??undefined:undefined;window.history.pushState(systemWorkspaceReturnState(authUser.uid,returnProject),'',SYSTEM_PREVIEW_HREF);setMobilePanel('preview')}showRouteLoader({portal:false});setPrivateAdminOwner(authUser.uid)}).catch(()=>{})},[authUser])
  useEffect(()=>{setVerifiedPlatformAdmin(false);if(!authUser)return;let active=true;const check=()=>{void checkOwnerAdminGraphAccess(authUser).then(ok=>{if(active){setVerifiedPlatformAdmin(ok)}})};check();window.addEventListener('ourstudio-local-admin-paired',check);window.addEventListener('focus',check);return()=>{active=false;window.removeEventListener('ourstudio-local-admin-paired',check);window.removeEventListener('focus',check)}},[authUser?.uid,privateAdminToken])
  const closePrivateAdmin=(homeOnly=false)=>{adminRouteAttempt.current++;const requested=homeOnly||!authUser?undefined:systemWorkspaceReturnProject(window.history.state,authUser.uid);const target=requested&&(!cloudHydratedRef.current||projects.some(p=>p.id===requested))?requested:undefined;setPrivateAdminOwner(null);if(target&&projects.some(p=>p.id===target))switchProject(target,false);navigateWorkspace(target,true);showRouteLoader({portal:false,waitForPreview:Boolean(target)})}

  const [projectsOpen, setProjectsOpen] = useState(false)
  const [pagesOpen, setPagesOpen] = useState(false)
  const [deviceOpen, setDeviceOpen] = useState(false)
  const [newPageName, setNewPageName] = useState('')
  const [hoverPreviewSite, setHoverPreviewSite] = useState<Site | null>(null)
  const graphPairPreviewEpoch=useRef(0)
  const [graphPairFocus,setGraphPairFocus]=useState<{project:string;version:number;index:number;choice:'A'|'B'}|null>(null)
  const [abClickSpotlight, setAbClickSpotlight] = useState<{ label: string; ids: string[] } | null>(null)
  const [savedElementStyles, setSavedElementStyles] = useState<SavedElementStyle[]>(() => {
    try {
      const raw = guest ? window.localStorage.getItem('ourstudio.guest.savedElementStyles.v2') : null
      return raw ? (JSON.parse(raw) as SavedElementStyle[]) : []
    } catch {
      return []
    }
  })
  const [noticeUndoIndex, setNoticeUndoIndex] = useState<number | null>(null)
  const abSpotlightTimerRef = useRef<number | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const lastSingleSelectedRef = useRef<SelectedElement | null>(null)
  const [logFilter, setLogFilter] = useState<LogFilter>('all')
  const [composerDragActive, setComposerDragActive] = useState(false)
  const [logoStudioOpen, setLogoStudioOpen] = useState(false)
  const [brandingTab, setBrandingTab] = useState<BrandingTabId>('logo')
  const [drawerView, setDrawerView] = useState<'logs' | 'map'>('logs')
  const [isolatedDepNodeId, setIsolatedDepNodeId] = useState<string | null>(null)
  const [mapFocusKey, setMapFocusKey] = useState(0)
  const [mapInitialTodo,setMapInitialTodo]=useState(false)
  const [renamingActiveProject, setRenamingActiveProject] = useState(false)
  const [editingProjectName, setEditingProjectName] = useState('')
  const [verifiedAccountReady,setVerifiedAccountReady]=useState(Boolean(authUser?.emailVerified))
  const [authModalOpen, setAuthModalOpen] = useState(Boolean(authUser&&!authUser.emailVerified))
  const [authModalView, setAuthModalView] = useState<AccountViewId>(authUser&&!authUser.emailVerified?'verify':'signin')
  const [publishModalOpen, setPublishModalOpen] = useState(false)
  const [publishConnectionsOpen,setPublishConnectionsOpen]=useState(false)
  const [domainDraftRecord,setDomainDraftRecord]=useState<{scope:string;draft:DomainFormDraft}|null>(null)
  const domainScope=(index:number)=>JSON.stringify([authUser?.uid??null,activeProjectId,index])
  const domainDraftAt=(index:number)=>domainDraftRecord?.scope===domainScope(index)?domainDraftRecord.draft:initialDomainDraft()
  const updateDomainDraft=(index:number,draft:DomainFormDraft)=>setDomainDraftRecord({scope:domainScope(index),draft})
  useEffect(()=>setDomainDraftRecord(null),[authUser?.uid,activeProjectId,current])

  const [publishCompletion,setPublishCompletion]=useState(0)
  const [publishProgress, setPublishProgress] = useState<'idle' | 'publishing' | 'confirmed'>('idle')
  const activeProjectIdRef = useRef(activeProjectId)
  activeProjectIdRef.current = activeProjectId
  useEffect(() => { setPublishProgress('idle') }, [activeProjectId, current])
  const [publishTarget, setPublishTarget] = useState<{ site: Site; versionIndex: number } | null>(null)
  const [rewindConfirm,setRewindConfirm]=useState<{projectId:string;revision:number;messageIndex:number;message:Message;target:Version;targetIndex:number}|null>(null)
  useEffect(()=>setRewindConfirm(null),[activeProjectId,current])
  const [pendingAttachment, setPendingAttachment] = useState<{ name: string; kind: 'image' | 'video'; file: File } | null>(null)
  const [activeRun, setActiveRun] = useState<{ prompt: string; target?: string; run: TodoRunState; dependencyTimeline?: GraphTimelineSnapshot } | null>(null)
  const [builderComposerFocused,setBuilderComposerFocused]=useState(false)
  const [builderAttachmentOpen,setBuilderAttachmentOpen]=useState(false)
  const mediaTurnRef=useRef<{projectId:string;owner:string|null;revision:number}|null>(null)
  const [mediaTurn,setMediaTurn]=useState<{projectId:string;owner:string|null;revision:number}|null>(null)
  useEffect(()=>{setBuilderComposerFocused(false);setBuilderAttachmentOpen(false)},[activeProjectId])
  const [authTick, setAuthTick] = useState(0)
  const [cloudStatus, setCloudStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>(guest ? 'idle' : 'syncing')
  const [cloudFailures,setCloudFailures]=useState<CloudFailures>({})
  const cloudFailuresRef=useRef<CloudFailures>({})
  const cloudRetryInFlight=useRef(false)
  function settleCloudPhase(phase:CloudSyncPhase,failure?:CloudFailure,projectId?:string){
    const next=settleCloudFailure(cloudFailuresRef.current,phase,failure,projectId)
    cloudFailuresRef.current=next;setCloudFailures(next)
    setCloudStatus(currentCloudFailures(next).length?'error':'synced')
  }
  function recordCloudFailure(phase:CloudSyncPhase,error:unknown,projectId?:string){
    const failure=cloudFailureFor(phase,error,projectId);settleCloudPhase(phase,failure);return failure.reason
  }
  const accountDepContext = useMemo<AccountDepContext>(() => {
    void authTick
    const providerId = authUser?.providerData[0]?.providerId
    const providerLabel =
      providerId === 'github.com'
        ? 'GitHub'
        : providerId === 'password'
          ? 'Email & Password'
          : providerId === 'google.com'
            ? 'Google'
            : 'Google · GitHub · Email'
    return {
      signedIn: Boolean(authUser),
      email: authUser?.email,
      displayName: authUser?.displayName,
      emailVerified: authUser?.emailVerified,
      providerLabel,
      isPasswordUser: Boolean(authUser?.providerData.some(p => p.providerId === 'password')),
      cloudStatus,
      cloudFailureReason: currentCloudFailures(cloudFailures).map(f=>f.projectId&&f.projectId!==activeProjectId?'Another private project save was not confirmed. Open that project to retry.':f.reason).join(' '),
      cloudRetryable: currentCloudFailures(cloudFailures).some(f=>f.retryable&&f.phase!=='hydrate'&&(!f.projectId||f.projectId===activeProjectId)),
    }
  }, [authUser, authTick, cloudStatus,cloudFailures,activeProjectId])
  const openAuthModal = (view: AccountViewId = 'signin') => {
    if(OWNER_LOCAL_ONLY){setNotice('Cloud accounts are disabled in the owner-local build.');return}
    setAuthModalView(view)
    setAuthModalOpen(true)
  }
  useEffect(()=>{if(OWNER_LOCAL_ONLY||!isSystemGraphLocation(window.location))return;if(!authUser){setAuthModalView('signin');setAuthModalOpen(true);return}if(verifiedAccountReady&&verifiedPlatformAdmin&&privateAdminOwner!==authUser.uid){setAuthModalOpen(false);openPrivateAdmin()}},[authUser?.uid,verifiedAccountReady,verifiedPlatformAdmin,privateAdminOwner,systemRouteEpoch,openPrivateAdmin])
  const cloudHydratedRef = useRef(false)
  const cloudSaveTimerRef = useRef<number | null>(null)
  const runTimersRef = useRef<number[]>([])
  const runIntervalRef = useRef<number | null>(null)
  const activeAbortRef = useRef<AbortController | null>(null)
  useEffect(() => () => {
    activeAbortRef.current?.abort()
    runTimersRef.current.forEach(id=>window.clearTimeout(id))
    if (runIntervalRef.current) window.clearInterval(runIntervalRef.current)
  }, [])
  const activeRunMetaRef = useRef<{ prompt: string; target?: string; startedAt: number; retryBaseVersion?:number; retryAction?: RetryAction; steps: TodoStepItem[] } | null>(null)
  const prevMsgCountRef = useRef(0)
  const prevRunningRef = useRef(false)
  const [logs, setLogs] = useState<LogEntry[]>(() => {
    const latest = activeProject.messages.at(-1)
    const restoredRuntimeBlock = readSavedTimeline(latest?.dependencyTimeline)?.state === 'blocked' &&
      latest?.todo?.stepItems?.some(step => isDojoUnavailableMessage(step.error??''))
    return [
      ...(restoredRuntimeBlock ? [{ id: 2, level: 'error' as const, source: 'Dojo runtime', message: DOJO_UNAVAILABLE, time: formatTime(), depNodeId: DOJO_RUNTIME_NODE_ID }] : []),
      { id: 1, level: 'info', source: 'Preview', message: activeProject.versions[activeProject.current]?.site.buildPhase === 'awaiting-clarification' ? 'Planning workspace ready. No website built.' : `Rendered ${activeProject.name} draft (Version ${activeProject.current + 1}).`, time: formatTime() },
    ]
  })
  const nextLogId = useRef(3)
  const dragDepthRef = useRef(0)
  const accountRef = useRef<HTMLDivElement>(null)
  const projectsRef = useRef<HTMLDivElement>(null)
  const pagesMenuRef = useRef<HTMLDivElement>(null)
  const deviceMenuRef = useRef<HTMLDivElement>(null)
  const chat = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const enhancedBuilderDraft=useRef<{brief:BuilderEditBrief;owner:string|null;projectId:string;version:number;site:string}|null>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const mapPreviewFocusRef=useRef<{projectId:string;version:number;pageId:string;elementId:string}|null>(null)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; elementId: string } | null>(null)
  const [inspectorFocus, setInspectorFocus] = useState<{ tab?: ContextMenuTab; mediaTab?: ContextMenuMediaTab; token: number }>({ token: 0 })
  const rawSite=versions[Math.min(current,versions.length-1)]?.site??original
  const site=useMemo(()=>normalizeSite(rawSite),[rawSite])
  const hasDraft = site.buildPhase !== 'awaiting-clarification'
  const activePage = getActivePage(site)
  const selectionGraph=useMemo(()=>{if(!selected||selectedItems.length!==1)return null;try{return buildElementGraph(site)}catch{return null}},[versions,current,Boolean(selected),selectedItems.length===1,activePage.id])
  const selectedRole=selected?selectedElementRole(selectionGraph,selected,activePage.id):'unknown'
  const sitePages = site.pages ?? []
  const [hostInstancePair,setHostInstancePair]=useState<AxiomInstancePair|null>(null)
  const [siteInstancePair,setSiteInstancePair]=useState<AxiomInstancePair|null>(null)
  const [tourOpen,setTourOpen]=useState(false)
  useEffect(()=>{
    let alive=true
    const scope=authUser?`private:${authUser.uid}`:'guest'
    void bindAxiomInstancePair('ourstudio-host',scope,'ourstudio-shell').then(pair=>{if(alive)setHostInstancePair(pair)}).catch(()=>{})
    return()=>{alive=false}
  },[authUser?.uid])
  useEffect(()=>{
    let alive=true
    const scope=authUser?`private:${authUser.uid}`:'guest'
    void bindAxiomInstancePair('site',scope,systemUser?SYSTEM_PROJECT_ID:activeProjectId).then(pair=>{if(alive)setSiteInstancePair(pair)}).catch(()=>{})
    return()=>{alive=false}
  },[authUser?.uid,activeProjectId,systemUser?.uid])
  useEffect(()=>{
    if(workspaceView==='builder'&&!readTourPersistence().dismissed){
      setTourOpen(true)
    }
  },[workspaceView])

  const siteRef = useRef(site)
  siteRef.current = site
  const versionsRef = useRef(versions)
  versionsRef.current = versions
  const currentRef = useRef(current)
  currentRef.current = current
  const selectedRef = useRef(selected)
  selectedRef.current = selected
  const selectedItemsRef = useRef(selectedItems)
  selectedItemsRef.current = selectedItems
  const editModeRef = useRef(editMode)
  editModeRef.current = editMode
  const waveSeqRef = useRef(0)
  const pendingWaveRef = useRef<{ ids: string[]; accent: string; key: number; at: number } | null>(null)
  const aiSkeletonRef = useRef<{ ids: string[]; accent: string } | null>(null)
  const lastScrollYRef = useRef(0)
  const liveManualPreviewSite=useRef<Site|null>(null)

  function setAiSkeleton(ids: string[], accent?: string) {
    const clean = Array.from(new Set(ids.filter(id => /^[a-z0-9_-]+$/i.test(id))))
    if (!clean.length) return
    const nextAccent = accent || siteRef.current.accent || '#e6f66a'
    aiSkeletonRef.current = { ids: clean, accent: nextAccent }
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'os-set-skeleton', ids: clean, accent: nextAccent },
      '*',
    )
  }

  function clearAiSkeleton() {
    if (!aiSkeletonRef.current) return
    aiSkeletonRef.current = null
    iframeRef.current?.contentWindow?.postMessage({ type: 'os-clear-skeleton' }, '*')
  }

  function queuePixelWave(prevSite: Site, nextSite: Site) {
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){pendingWaveRef.current=null;clearAiSkeleton();return}
    const changedIds = diffSiteChangedTargets(prevSite, nextSite)
    if (!changedIds.length) {
      clearAiSkeleton()
      return
    }
    aiSkeletonRef.current = null
    pendingWaveRef.current = {
      ids: changedIds,
      accent: nextSite.accent || '#e6f66a',
      key: ++waveSeqRef.current,
      at: Date.now(),
    }
  }

  function handleIframeLoad() {
    if(routeLoading?.waitForPreview)setRoutePreviewReady(routeLoading.id)
    const win = iframeRef.current?.contentWindow
    if (!win) return
    win.postMessage(
      {
        type: 'os-set-edit-mode',
        enabled: editModeRef.current,
        selectedIds: selectedItemsRef.current.map(item => item.id),
      },
      '*',
    )
    const focus=mapPreviewFocusRef.current
    if(focus&&focus.projectId===activeProjectIdRef.current&&focus.version===currentRef.current&&focus.pageId===getActivePage(siteRef.current).id&&selectedItemsRef.current.some(item=>item.id===focus.elementId)){win.postMessage({type:'os-focus-element',id:focus.elementId},'*');mapPreviewFocusRef.current=null}
    const pending = pendingWaveRef.current
    if (pending && Date.now() - pending.at < 5000) {
      pendingWaveRef.current = null
      win.postMessage(
        { type: 'os-play-wave', ids: pending.ids, accent: pending.accent, key: pending.key },
        '*',
      )
      return
    }
    if (aiSkeletonRef.current && aiSkeletonRef.current.ids.length > 0) {
      win.postMessage(
        { type: 'os-set-skeleton', ids: aiSkeletonRef.current.ids, accent: aiSkeletonRef.current.accent },
        '*',
      )
    }
  }

  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      {
        type: 'os-set-edit-mode',
        enabled: editMode,
        selectedIds: selectedItemsRef.current.map(item => item.id),
      },
      '*',
    )
  }, [editMode])

  useEffect(() => {
    if (selectedItems.length !== 1) {
      setToolsOpen(false)
    }
    if (!editModeRef.current) return
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'os-set-selected', ids: selectedItems.map(item => item.id) },
      '*',
    )
  }, [selectedItems])

  function setSelectedSingle(next: SelectedElement | null) {
    const items = next ? [next] : []
    setSelectedItems(items)
    iframeRef.current?.contentWindow?.postMessage({ type: 'os-set-selected', ids: items.map(item => item.id) }, '*')
  }

  function patchSelectedItem(id: string, updater: (item: SelectedElement) => SelectedElement) {
    setSelectedItems(prev => prev.map(item => (item.id === id ? updater(item) : item)))
  }

  function removeSelectedItem(id: string) {
    setSelectedItems(prev => {
      const next = prev.filter(item => item.id !== id)
      iframeRef.current?.contentWindow?.postMessage({ type: 'os-set-selected', ids: next.map(item => item.id) }, '*')
      return next
    })
  }

  function focusSelectedItem(id: string) {
    setSelectedItems(prev => {
      const match = prev.find(item => item.id === id)
      if (!match) return prev
      const next = [...prev.filter(item => item.id !== id), match]
      return next
    })
  }

  function persistGuestProjects(next: ProjectRecord[], id: string) {
    if (!guest || auth.currentUser) return
    if (!saveProjectsState(next, id)) setNotice('Local storage is full. Export a private project backup before closing.')
  }
  function persistGuestStyles(styles: SavedElementStyle[]) {
    if (guest && !auth.currentUser) window.localStorage.setItem('ourstudio.guest.savedElementStyles.v2', JSON.stringify(styles))
  }

  // Sync active project state into the private workspace; persist locally only for guests
  useEffect(() => {
    setProjects(prev => {
      const next = prev.map(p =>
        p.id === activeProjectId
          ? { ...p, versions, current, messages, updatedAt: formatTime() }
          : p,
      )
      persistGuestProjects(next, activeProjectId)
      return next
    })
  }, [versions, current, messages, activeProjectId])

  const drafts = useRef<Awaited<ReturnType<typeof openOwnerDrafts>> | null>(null)
  const confirmed = useRef(new Map<string,string>())
  const conflicts = useRef(new Set<string>())
  const [connectionTick,reconnect] = useState(0)
  const localFailure = 'Local recovery unavailable. Export a private backup before closing.'
  useEffect(()=>{
    if (!authUser) return
    const online = () => reconnect(n=>n+1)
    window.addEventListener('online',online)
    return ()=>window.removeEventListener('online',online)
  },[authUser])

  // Keep the account, database and staging storage mode in separate namespaces.
  useEffect(() => {
    if (!authUser || !verifiedAccountReady) return
    let active = true
    const sameOwner = () => active && auth.currentUser?.uid === authUser.uid
    confirmed.current.clear();conflicts.current.clear();acknowledgedCloud.current.clear()
    setCloudStatus('syncing')
    void (async () => {
      try {
        const target = firebaseTarget
        const scope = [target.config.projectId,target.config.firestoreDatabaseId,
          target.mode==='staging'?target.draftStorage:'legacy',authUser.uid]
        let local:Awaited<ReturnType<NonNullable<typeof drafts.current>['load']>> = []
        try {
          const store = await openOwnerDrafts(scope,sameOwner)
          if (!sameOwner()) { store.close(); return }
          drafts.current = store
          local = await store.load(true)
        } catch {
          drafts.current?.close()
          drafts.current = null
          if (sameOwner()) setNotice(localFailure)
        }
        if (!sameOwner()) return
        let remote:ProjectRecord[]|null = null
        try {
          if (!navigator.onLine && local.length) throw Error('offline')
          remote = await loadCloudProjects(authUser)
        } catch (error) {
          if (!sameOwner()) return
          const code = String((error as {code?:string})?.code ?? '')
          if (!local.length || (navigator.onLine && !/unavailable|deadline-exceeded|network|offline|Failed to fetch/i.test(code+' '+String(error)))) throw error
          setNotice('Recovered this device’s drafts. Cloud changes are unconfirmed. Reconnect to sync.')
          recordCloudFailure('hydrate',error)
        }
        if (!sameOwner()) return
        const recovered = recoverDrafts(remote,local)
        conflicts.current = recovered.conflicts
        for (const p of remote??[]) {
          confirmed.current.set(p.id,draftContent(p))
          if (p.cloudRevision && !recovered.conflicts.has(p.id)) acknowledgedCloud.current.set(p.id,p.cloudRevision)
        }
        if (!remote) for (const d of local) {
          if (!d.pending) confirmed.current.set(d.project.id,draftContent(d.project))
        }
        const restored = recovered.projects.length ? recovered.projects : initialStore.projects
        const route = readWorkspaceLocation(window.location)
        const preferred=isSystemGraphLocation(window.location)?systemWorkspaceReturnProject(window.history.state,authUser.uid):route.projectId;const chosen=restored.find(p=>p.id===preferred)??restored[0]
        setProjects(restored)
        setActiveProjectId(chosen.id)
        setVersions(chosen.versions)
        setCurrent(chosen.current)
        setMessages(chosen.messages)
        setPrompt(chosen.messages.length === 0 ? chosen.initialPrompt ?? '' : '')
        setMobilePanel(mobilePlanningPanel(chosen.versions[chosen.current]?.site,chosen.messages,chosen.id,chosen.current))
        if (route.view === 'builder'&&!isSystemGraphLocation(window.location)) navigateWorkspace(chosen.id, true)
        setRevision(r => r + 1)
        cloudHydratedRef.current = true
        if (!remote) return
        await syncUserProfile(authUser, chosen.id)
        if(sameOwner())settleCloudPhase('profile')
      } catch(error) {
        if (!sameOwner()) return
        setNotice(recordCloudFailure(cloudHydratedRef.current?'profile':'hydrate',error))
      }
    })()
    return () => {
      active=false
      drafts.current?.close()
      drafts.current=null
      cloudHydratedRef.current=false
      activeAbortRef.current?.abort()
      runTimersRef.current.forEach(id=>window.clearTimeout(id))
      if (runIntervalRef.current) window.clearInterval(runIntervalRef.current)
    }
  }, [authUser,verifiedAccountReady])

  // Serialize autosaves to avoid stale writes winning over newer local revisions.
  const cloudSnapshotRef=useRef({projects,versions,current,messages})
  cloudSnapshotRef.current={projects,versions,current,messages}
  // The actual Firebase receipt is independent of encrypted browser availability.
  // A stale work item may acknowledge its cloud revision, but never overwrite a newer local draft.
  async function coordinateCurrentDraft(owner:User,snapshot:ProjectRecord,scope:()=>boolean,exact:()=>boolean){
    const store=drafts.current
    const current=()=>scope()&&auth.currentUser===owner&&drafts.current===store
    const result=await saveOwnerPrimary(snapshot,{
      current,online:()=>navigator.onLine,staging:firebaseTarget.mode==='staging',
      saveCloud:p=>saveCloudProject(owner,p),
      retainLocal:store?async(p,pending)=>{
        if(!current()||drafts.current!==store||!exact())throw Error('Local checkpoint superseded.')
        await store.save(p,pending)
      }:undefined
    })
    if(result.state==='cloud-confirmed'&&current()){
      confirmed.current.set(snapshot.id,draftContent(snapshot))
      acknowledgedCloud.current.set(snapshot.id,result.revision)
      setProjects(prev=>prev.map(p=>p.id===snapshot.id?{...p,cloudRevision:result.revision}:p))
      if(store&&drafts.current===store){
        try{await store.acknowledge(snapshot.id,await sha256(draftContent(snapshot)),result.revision)}
        catch{if(current()&&exact())setNotice('Firebase save confirmed. Encrypted browser checkpoint not confirmed.')}
      }
    }
    return result
  }
  function currentDraftSaveError(result:Exclude<OwnerSaveOutcome,{state:'cloud-confirmed'}>){
    if(result.state==='scope-changed')return Error('Account changed.')
    if(result.state==='invalid')return Error('Invalid private project.')
    const fallback=result.state==='backup-failed'?result.fallback:result.state
    const reason=fallback==='review-copy'?'changed on another session':fallback==='overflow-local'?'Firebase capacity exceeded':result.reason
    return Error(reason+(result.localBackup==='confirmed'?'; encrypted browser checkpoint confirmed':'; encrypted browser checkpoint not confirmed'))
  }
  // Explicit user action only. Uses the same private CAS-guarded save as
  // autosave, and never rehydrates/overwrites the current local editor.
  async function retryCloudSync(){
    if(!authUser||!verifiedAccountReady||!cloudHydratedRef.current||auth.currentUser?.uid!==authUser.uid){openAuthModal(authUser?'profile':'signin');return}
    if(cloudRetryInFlight.current||cloudStatus==='syncing'||ownerNameSave.current?.owner.uid===authUser.uid&&ownerNameSave.current.project===activeProjectIdRef.current)return
    const owner=authUser.uid,projectId=activeProjectIdRef.current
    if(conflicts.current.has(projectId)){setNotice('Export your local changes and review the newer cloud revision before retrying.');return}
    const scopeCurrent=()=>auth.currentUser?.uid===owner&&activeProjectIdRef.current===projectId&&cloudHydratedRef.current
    const failures=currentCloudFailures(cloudFailuresRef.current).filter(f=>f.retryable&&f.phase!=='hydrate'&&(!f.projectId||f.projectId===projectId))
    if(!failures.length){setNotice('Cloud sync needs account review before another save. Preserve a private backup and open account settings.');openAuthModal('profile');return}
    cloudRetryInFlight.current=true;setCloudStatus('syncing')
    const work=cloudWrites.current.catch(()=>{}).then(async()=>{
      for(const original of failures){
        const failure=cloudFailuresRef.current[original.phase]
        if(!failure||!scopeCurrent())continue
        const retrySnapshot:{value:typeof cloudSnapshotRef.current|null}={value:null}
        const result=await runCloudRetry(failure,scopeCurrent,async()=>{
          if(failure.phase==='profile'){await syncUserProfile(authUser,projectId);return}
          const data=cloudSnapshotRef.current
          retrySnapshot.value=data;const project=data.projects.find(p=>p.id===projectId)
          if(!project)throw Error('Private project not found.')
          const snapshot={...project,versions:data.versions,current:data.current,messages:data.messages,cloudRevision:acknowledgedCloud.current.get(projectId)??project.cloudRevision}
          if(isEmptyPlanningProject(snapshot))throw Error('Private project not found.')
          const exact=()=>{const latest=cloudSnapshotRef.current;return latest.versions===data.versions&&latest.current===data.current&&latest.messages===data.messages&&latest.projects.find(p=>p.id===projectId)?.name===project.name}
          const result=await coordinateCurrentDraft(authUser,snapshot,scopeCurrent,exact)
          if(result.state!=='cloud-confirmed'){
            if(result.state==='review-copy'||result.state==='backup-failed'&&result.fallback==='review-copy')conflicts.current.add(projectId)
            throw currentDraftSaveError(result)
          }
        })
        if(!scopeCurrent())break
        if(result.kind==='failure'){settleCloudPhase(failure.phase,result.failure);setNotice(result.failure.reason);continue}
        if(result.kind==='success'){
          // A newer local edit is not proven synced by an older save receipt.
          if(failure.phase==='save'&&retrySnapshot.value){
            const exactSnapshot=retrySnapshot.value,latest=cloudSnapshotRef.current
            if(latest.versions!==exactSnapshot.versions||latest.current!==exactSnapshot.current||latest.messages!==exactSnapshot.messages)continue
          }
          settleCloudPhase(failure.phase,undefined,projectId);setNotice(currentCloudFailures(cloudFailuresRef.current).length?'One cloud operation confirmed; another still needs attention.':'Cloud sync confirmed.')
        }
      }
    })
    cloudWrites.current=work
    try{await work}finally{
      cloudRetryInFlight.current=false
      if(auth.currentUser?.uid===owner)setCloudStatus(currentCloudFailures(cloudFailuresRef.current).length?'error':'synced')
    }
  }

  const cloudWrites = useRef<Promise<unknown>>(Promise.resolve())
  const ownerNameSave=useRef<{owner:User;project:string}|null>(null)
  const acknowledgedCloud = useRef(new Map<string,string>())
  useEffect(() => {
    if (!authUser || !verifiedAccountReady || !cloudHydratedRef.current) return
    let active=true
    const sameOwner=()=>active && auth.currentUser?.uid===authUser.uid
    const proj=projects.find(p=>p.id===activeProjectId)
    if(!proj || !sameOwner() || deletingProjects.current.has(proj.id)||ownerNameSave.current?.owner.uid===authUser.uid&&ownerNameSave.current.project===proj.id) return
    const snapshot={...proj,versions,current,messages}
    if(isEmptyPlanningProject(snapshot)) return
    const content=draftContent(snapshot)
    const pending=confirmed.current.get(snapshot.id)!==content
    const conflict=conflicts.current.has(snapshot.id)
    if(conflict){
      void drafts.current?.save(snapshot,true).catch(()=>{if(sameOwner())setNotice(localFailure)})
      recordCloudFailure('save',Error('changed on another session'),snapshot.id)
      setNotice('Recovered local edits. The cloud copy differs. Export a private backup before reviewing the other copy.')
      return
    }
    // Keep the existing immediate encrypted checkpoint during the debounce.
    // A checkpoint failure never prevents the actual Firebase save.
    void drafts.current?.save({...snapshot,cloudRevision:acknowledgedCloud.current.get(snapshot.id)??snapshot.cloudRevision},pending).catch(()=>{if(sameOwner()&&!pending)setNotice(localFailure)})
    if(!pending) return
    setCloudStatus('syncing')
    cloudSaveTimerRef.current=window.setTimeout(() => {
      if(!sameOwner()) return
      cloudWrites.current=cloudWrites.current.catch(()=>{}).then(async()=>{
        if(!sameOwner()||deletingProjects.current.has(snapshot.id)||ownerNameSave.current?.owner.uid===authUser.uid&&ownerNameSave.current.project===snapshot.id) return
        try {
          const scope=()=>auth.currentUser?.uid===authUser.uid&&cloudHydratedRef.current&&!deletingProjects.current.has(snapshot.id)
          const exact=()=>{const latest=cloudSnapshotRef.current;return sameOwner()&&activeProjectIdRef.current===snapshot.id&&latest.versions===versions&&latest.current===current&&latest.messages===messages}
          const result=await coordinateCurrentDraft(authUser,{...snapshot,cloudRevision:acknowledgedCloud.current.get(snapshot.id)??snapshot.cloudRevision},scope,exact)
          if(result.state==='cloud-confirmed'){if(sameOwner())settleCloudPhase('save',undefined,snapshot.id);return}
          if(result.state==='scope-changed'||!sameOwner())return
          if(result.state==='review-copy'||result.state==='backup-failed'&&result.fallback==='review-copy')conflicts.current.add(snapshot.id)
          throw currentDraftSaveError(result)
        }catch(error){
          if(!sameOwner()) return
          const msg=recordCloudFailure('save',error,snapshot.id)
          setNotice(msg); addLog('error','Cloud Sync',msg,'leaf-account-session')
        }
      })
    },navigator.onLine?1800:0)
    return ()=>{
      active=false
      if(cloudSaveTimerRef.current)window.clearTimeout(cloudSaveTimerRef.current)
    }
  }, [authUser, activeProjectId, versions, current, messages, activeProject.name, activeProject.initialPrompt, activeProject.homePlanning, activeProject.cloudRevision, connectionTick])

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (accountOpen && accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false)
      }
      if (projectsOpen && projectsRef.current && !projectsRef.current.contains(event.target as Node)) {
        setProjectsOpen(false)
      }
      if (pagesOpen && pagesMenuRef.current && !pagesMenuRef.current.contains(event.target as Node)) {
        setPagesOpen(false)
      }
      if (deviceOpen && deviceMenuRef.current && !deviceMenuRef.current.contains(event.target as Node)) {
        setDeviceOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountOpen(false)
        setProjectsOpen(false)
        setHistoryOpen(false)
        setPagesOpen(false)
        setDeviceOpen(false)
        return
      }
      if(systemUser)return
      const target = event.target as HTMLElement | null
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      if (isEditable) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) {
          redoVersion()
        } else {
          undoVersion()
        }
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        redoVersion()
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [accountOpen, projectsOpen, pagesOpen, deviceOpen, current, versions.length,systemUser])

  function navigateWorkspace(projectId?: string, replace = false, verifiedBuild = false, opening:'new'|'saved'='saved') {
    const href = workspaceHref(projectId)
    const nextView=projectId?'builder':'home'
    transitionWorkspace(nextView,projectId??null,verifiedBuild,opening)
    if (window.location.pathname + window.location.search !== href) {
      if (replace) window.history.replaceState(null, '', href)
      else window.history.pushState(null, '', href)
    }
    setWorkspaceView(nextView)
    if (!projectId) launchLockRef.current = false
  }

  function cancelProjectRun() {
    brandKitReviewSerial.current++
    repairDraftRef.current=null
    homeHandoffRef.current=null
    setPendingAttachment(null)
    activeAbortRef.current?.abort()
    activeAbortRef.current = null
    activeRunMetaRef.current = null
    runTimersRef.current.forEach(id => window.clearTimeout(id))
    runTimersRef.current = []
    if (runIntervalRef.current) window.clearInterval(runIntervalRef.current)
    runIntervalRef.current = null
    clearAiSkeleton()
    setActiveRun(null)
  }

  useEffect(() => {
    const onPopState = () => {
      adminRouteAttempt.current++;if(isSystemGraphLocation(window.location)){setSystemRouteEpoch(n=>n+1);return}const leavingAdmin=privateAdminOwner!==null;setPrivateAdminOwner(null);
      const location = readWorkspaceLocation(window.location)
      if (location.view === 'home') {
        if(!transitionWorkspace('home',null)&&leavingAdmin)showRouteLoader({portal:false})
        launchLockRef.current = false
        setWorkspaceView('home')
        return
      }
      const targetId = location.projectId ?? activeProjectId
      if (!projects.some(p => p.id === targetId)) {
        navigateWorkspace(undefined, true)
        return
      }
      if(!transitionWorkspace('builder',targetId)&&leavingAdmin)showRouteLoader({portal:false,waitForPreview:true})
      switchProject(targetId, false)
      setWorkspaceView('builder')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [projects, activeProjectId, privateAdminOwner])

  function switchProject(projectId: string, navigate = true) {
    const target = projects.find(p => p.id === projectId)
    if (!target) {
      setProjectsOpen(false)
      return
    }
    if (navigate) navigateWorkspace(target.id)
    if (target.id === activeProjectId) {
      setProjectsOpen(false)
      return
    }
    cancelProjectRun()
    setPrompt(target.messages.length === 0 ? target.initialPrompt ?? '' : '')
    setMobilePanel(mobilePlanningPanel(target.versions[target.current]?.site,target.messages,target.id,target.current))
    setPublishModalOpen(false)
    setPublishTarget(null)
    setDrawerView('logs')
    setActiveProjectId(target.id)
    setVersions(target.versions)
    setCurrent(Math.min(target.current, target.versions.length - 1))
    setMessages(target.messages)
    setSelectedItems([])
    setEditMode(false)
    setEditDirty(false)
    setHoverPreviewSite(null)
    setRevision(r => r + 1)
    setProjectsOpen(false)
    setNotice(`Switched to ${target.name}.`)
    addLog('info', 'Project', `Opened ${target.name} (V${target.current + 1}).`)
  }

  function createProject(firstPrompt: string) {
    const text = firstPrompt.trim()
    if (!text) return
    const name = 'Untitled project'
    setNotice('') // Clear stale notice before persisting; preserve a real storage failure.
    setLocalBuildError('')
    cancelProjectRun()
    const created = { ...createBlankProject(name, text), homePlanning: false }
    // Drop only unused empty placeholders, not actual customer projects.
    const next = [created, ...projects.filter(p => !isEmptyPlanningProject(p))]
    // Exact blank snapshot must be ready synchronously before the first request runs.
    siteRef.current = created.versions[0].site
    versionsRef.current = created.versions
    currentRef.current = 0
    setPrompt('')
    setMobilePanel('chat')
    setExpanded(false)
    setDrawerOpen(false)
    setPublishModalOpen(false)
    setPublishTarget(null)
    setDrawerView('logs')
    setProjects(next)
    activeProjectIdRef.current=created.id
    setActiveProjectId(created.id)
    setVersions(created.versions)
    setCurrent(0)
    setMessages([])
    setSelectedItems([])
    setEditMode(false)
    setEditDirty(false)
    setHoverPreviewSite(null)
    setProjectsOpen(false)
    setRevision(r => r + 1)
    persistGuestProjects(next, created.id)
    // Home is only the handoff. Persist the exact brief, then navigate. The
    // first planning request starts once the exact builder is fully settled.
    homeHandoffRef.current={kind:'new',projectId:created.id,owner:authUser?.uid??null,text,revisionKey:homeRevisionKey(created)}
    navigateWorkspace(created.id,false,false,'new')
    // Header identifies the new project; the diagnostic receipt is sufficient.
    addLog('info', 'Project', `Created new project ${created.name}.`)
  }

  function startFromHome(firstPrompt: string, attachment?: File) {
    if (!firstPrompt.trim() || launchLockRef.current) return
    launchLockRef.current = true
    createProject(firstPrompt)
    if (attachment && !validateHomeAttachment(attachment)) setPendingAttachment({ name: attachment.name, kind: attachment.type.startsWith('video/')?'video':'image', file: attachment })
  }

  function openHomeProject(projectId: string, text?: string, attachment?: File) {
    const project = projects.find(p => p.id === projectId && !isEmptyPlanningProject(p))
    if (!project || (authUser ? auth.currentUser?.uid !== authUser.uid : !!auth.currentUser)) return
    switchProject(projectId)
    // Resuming an existing unresolved initial questionnaire must reveal it,
    // even when the chosen project is already active behind the home route.
    if(mobilePlanningPanel(project.versions[project.current]?.site,project.messages,project.id,project.current)==='chat'){setMobilePanel('chat');setExpanded(false);setDrawerOpen(false);setDrawerView('logs')}
    if (text !== undefined) {
      setPrompt('')
      setMobilePanel('chat')
      if(text.trim())homeHandoffRef.current={kind:'selected',projectId,owner:authUser?.uid??null,text:text.trim(),revisionKey:homeRevisionKey(project)}
    }
    setProjects(prev=>prev.map(p=>p.id===projectId&&p.homePlanning?{...p,homePlanning:false}:p))
    if (attachment && !validateHomeAttachment(attachment)) {
      setPendingAttachment({name: attachment.name,kind: attachment.type.startsWith('video/')?'video':'image',file:attachment})
      setMobilePanel('chat')
    } else if (projectId !== activeProjectId) setPendingAttachment(null)
  }

  async function ownerStageToken() {
    if(!authUser||auth.currentUser?.uid!==authUser.uid||!verifiedAccountReady||!cloudHydratedRef.current)throw Error('Verified owner session required.')
    const token=await authUser.getIdToken()
    if(auth.currentUser?.uid!==authUser.uid)throw Error('Account changed.')
    return token
  }

  const directHosting = firebaseTarget.mode === 'staging' && firebaseTarget.draftStorage === 'firebase-owner-direct'

  async function approveLocalGraphPlan(messageIndex: number) {
    if(localBuildLock.current || activeRun || (siteRef.current.buildPhase !== 'awaiting-clarification'&&siteRef.current.sourceKind!=='axiom.local-preview.v2')) return
    const plan=messages[messageIndex]?.localBuildPlan
    if(!plan || messageIndex!==messages.length-1 || plan.projectId!==activeProjectId || plan.baseVersion!==currentRef.current) {
      setNotice('This plan is stale. Review the current required information first.');return
    }
    const projectId=activeProjectId,version=currentRef.current,baseSite=siteRef.current
    const buildStartedAt=performance.now()
    localBuildLock.current=true;setLocalBuildBusy(true);setLocalBuildError('')
    setPlanningProgress({projectId,revision:version,seal:plan.seal,nodes:[]})
    const observeProgress=(progress:GraphNodeProgress)=>{
      if(activeProjectIdRef.current!==projectId||currentRef.current!==version||localMessagesRef.current.at(-1)?.localBuildPlan?.seal!==plan.seal)return
      setPlanningProgress(prev=>prev?.projectId===projectId&&prev.revision===version&&prev.seal===plan.seal?{...prev,nodes:[...prev.nodes.filter(n=>n.id!==progress.id),progress]}:prev)
    }
    try {
      // Remote private execution is optional and only discovered for a verified owner. No graph or prompt is uploaded.
      const stage=!directHosting&&authUser&&verifiedAccountReady&&cloudHydratedRef.current?await discoverPrivateDojoStage(projectId,ownerStageToken):null
      let approved
      let localExecution: Message['localExecution']
      if(stage){
        if(stage.index!==version||stage.planSeal!==plan.seal||stage.revision!==acknowledgedCloud.current.get(projectId))throw Error('Current approved graph has not been saved to the private staging authority.')
        approved=await executePrivateDojoStage(stage,ownerStageToken,'build',null,true)
        const checked=await compileApprovedGraph(plan,{projectId,baseVersion:version,planSeal:plan.seal,explicit:true},approved.receipt,observeProgress)
        if(JSON.stringify(checked.site)!==JSON.stringify(approved.site)||JSON.stringify(checked.receipt)!==JSON.stringify(approved.receipt)||checked.metrics.reused!==8)throw Error('Independent draft readback failed.')
        if(auth.currentUser?.uid!==authUser?.uid)throw Error('Owner session changed.')
      } else {
        const run=await runLocalGraph(plan,{projectId,baseVersion:version,planSeal:plan.seal,explicit:true},observeProgress)
        approved=run.result
        localExecution=run.execution
      }
      if((auth.currentUser?.uid??null)!==(authUser?.uid??null) || activeProjectIdRef.current!==projectId || currentRef.current!==version || JSON.stringify(siteRef.current)!==JSON.stringify(baseSite) || localMessagesRef.current.at(-1)?.localBuildPlan?.seal!==plan.seal) return
      // Confirm the actual rendered editor dependency tree without invoking default-fill auto-repair.
      const compiled=buildDependencyMap(approved.site)
      // Browser geometry is checked only after this draft is mounted; any other error blocks the preview.
      const structuralErrors = Object.values(compiled.nodeMap).some(node=>node.id!==RESPONSIVE_LEAF_ID && node.issues.some(issue=>issue.severity==='error'))
      if(structuralErrors) throw new Error('The generated draft still has unresolved dependency errors.')
      commitSite({...approved.site,...(baseSite.dojoIntent?{dojoIntent:baseSite.dojoIntent}:{}),...(localExecution&&baseSite.previewArt?{previewArt:baseSite.previewArt}:{})},'Built approved website draft','Dojo','Verified bounded text-only dependency graph. No external generation or publication.')
      const measuredElapsedMs=Math.max(0,Math.round(performance.now()-buildStartedAt))
      setMessages(prev=>[...prev,{prompt:'Approve & Build',processingElapsedMs:measuredElapsedMs,reply:'Your approved website draft is built and editable. It uses only the public details and visual direction you supplied; no stock media, bookings, payments or publication implied.'+(localExecution?' Dojo verified all eight text-only Neo outputs on this device. The broader application plan and owner dashboard remain separate, unqualified requirements.':''),localBuildPlan:plan,localExecution,localBuildReceipt:approved.receipt,versionIndex:versionsRef.current.length-1,dependencyTimeline:{state:'draft-ready',steps:['complete','complete','complete','complete']}}])
      setProjects(prev=>prev.map(p=>p.id===projectId?{...p,name:projectNameAfterBuild(p.name,approved.site.title),homePlanning:false}:p))
      setMobilePanel('preview');setSelectedItems([]);setEditMode(false)
      navigateWorkspace(projectId,false,true)
    } catch(e) {
      if(activeProjectIdRef.current===projectId){const message=e instanceof Error?e.message:'The graph compiler could not verify this draft.';setNotice(message);setLocalBuildError(message)}
    } finally {localBuildLock.current=false;setLocalBuildBusy(false)}
  }

  function finishHomePlanning(openEditor: boolean) {
    if (!openEditor) { if (activeRun) stopActiveRun(); setPendingAttachment(null) }
    // Only the local handoff marker changes. Retain the project, exact initial prompt and answers.
    setProjects(prev => {
      const next = prev.map(p => p.id === activeProjectId ? { ...p, homePlanning: false } : p)
      persistGuestProjects(next, activeProjectId)
      return next
    })
    setProjectsOpen(false)
    if (openEditor) navigateWorkspace(activeProjectId)
    else navigateWorkspace()
  }

  function renameActiveProject(rawName: string) {
    const trimmed = rawName.trim()
    if (isPlaceholderProjectName(trimmed)||trimmed.length>100) {
      setNotice('Enter a distinct site name up to 100 characters.')
      setRenamingActiveProject(false)
      setEditingProjectName('')
      return
    }
    const next = projects.map(proj =>
      proj.id === activeProjectId ? { ...proj, name: trimmed, updatedAt: new Date().toISOString() } : proj,
    )
    setProjects(next)
    persistGuestProjects(next, activeProjectId)
    setRenamingActiveProject(false)
    setEditingProjectName('')
    setNotice(`Renamed site to ${trimmed}.`)
    addLog('info', 'Project', `Renamed active site to "${trimmed}".`, 'site-root')
  }

  // The index selector does not change the active editor. Rename its exact owner-scoped
  // record; signed-in inactive projects must be saved explicitly, not by the active autosave.
  async function renameHomeProject(projectId: string, rawName: string): Promise<void> {
    const name=rawName.trim()
    if(isPlaceholderProjectName(name)||name.length>100)throw new Error('Enter a distinct site name up to 100 characters.')
    if(activeRun||localBuildBusy)throw new Error('Wait for the current project action to finish.')
    const project=projects.find(p=>p.id===projectId&&!isEmptyPlanningProject(p))
    if(!project)throw new Error('This site is no longer in your workspace.')
    if(name===project.name)return
    const renamed={...project,name,updatedAt:new Date().toISOString(),
      ...(projectId===activeProjectId?{versions,current,messages}:{})}
    if(guest&&!auth.currentUser){
      const next=projects.map(p=>p.id===projectId?renamed:p)
      if(!saveProjectsState(next,activeProjectId))throw new Error('Local storage is full. The site name was not saved.')
      setProjects(next)
      return
    }
    if(!authUser||!verifiedAccountReady||!cloudHydratedRef.current||auth.currentUser?.uid!==authUser.uid)
      throw new Error('Your private workspace is not ready. Reopen it before renaming.')
    if(conflicts.current.has(projectId)) throw Error('Review your local and cloud copies before renaming.')
    const owner=authUser.uid
    const write=cloudWrites.current.catch(()=>{}).then(async()=>{
      if(auth.currentUser?.uid!==owner||!cloudHydratedRef.current)throw new Error('Your private workspace changed. No rename was requested.')
      const result=await saveCloudProject(authUser,{...renamed,cloudRevision:acknowledgedCloud.current.get(projectId)??renamed.cloudRevision})
      if(auth.currentUser?.uid!==owner||!cloudHydratedRef.current)throw new Error('The workspace changed before the save could be displayed.')
      confirmed.current.set(projectId,draftContent(renamed))
      acknowledgedCloud.current.set(projectId,result.revision)
      setProjects(prev=>prev.map(p=>p.id===projectId?{...p,name,updatedAt:renamed.updatedAt,cloudRevision:result.revision}:p))
    })
    cloudWrites.current=write
    await write
  }

  function downloadPrivateBackup() {
    const snapshot={...activeProject,versions,current,messages}
    const url=URL.createObjectURL(new Blob([exportProjectBackup(snapshot)],{type:'application/json'}))
    const link=document.createElement('a')
    link.href=url; link.download=slugifyPage(activeProject.name)+'-private-project.json'; link.click()
    window.setTimeout(()=>URL.revokeObjectURL(url),1000)
  }

  // Explicit Google sign-in from the current guest editor initiates transfer.
  // A restored signed-in session, unrelated guest history, or another account does not.
  function beginGuestSignIn(){
    if(!guest||workspaceView!=='builder'||auth.currentUser||firebaseTarget.mode!=='staging'||firebaseTarget.draftStorage!=='firebase-owner-direct')return
    const fail=(message:string)=>(user:User)=>{if(auth.currentUser?.uid===user.uid)onGuestHandoffError({owner:user.uid,message})}
    if(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current)return fail('The current edit was still running. Sign out to review your original device draft.')
    const next=projects.map(p=>p.id===activeProjectId?{...p,versions,current,messages}:p)
    if(!saveProjectsState(next,activeProjectId))return fail('The device draft could not be saved. Sign out to review local recovery.')
    const source=currentDeviceDraft(window.localStorage,activeProjectId)
    if(!source)return
    return (user:User)=>{
      if(auth.currentUser?.uid!==user.uid||!user.emailVerified||!user.providerData.some(p=>p.providerId==='google.com'))return
      void bindGuestHandoff(source,user.uid,window.localStorage,window.sessionStorage).then(h=>{if(auth.currentUser?.uid===user.uid)onGuestHandoff(h)}).catch(()=>fail('The device draft could not be safely assigned to this account. Your original remains intact.')(user))
    }
  }

  useEffect(()=>{
    if(!guestHandoff||!authUser||guestHandoff.owner!==authUser.uid||!verifiedAccountReady||!cloudHydratedRef.current)return
    const key=guestHandoff.owner+':'+guestHandoff.digest
    if(recoveryAttempt.current===key)return
    recoveryAttempt.current=key
    void recoverDeviceDraft()
  },[guestHandoff,authUser,verifiedAccountReady,revision])

  // Exact copy and readback; automatic only for an explicitly bound handoff.
  async function recoverDeviceDraft(){
    if(!authUser||!verifiedAccountReady||!cloudHydratedRef.current||auth.currentUser?.uid!==authUser.uid||!guestHandoff||guestHandoff.owner!==authUser.uid||recoveryLock.current)return
    if(!drafts.current){setRecoveryMessage('Local account recovery is unavailable. Your device draft remains intact.');return}
    if(firebaseTarget.mode!=='staging'||firebaseTarget.draftStorage!=='firebase-owner-direct'){setRecoveryMessage('Device recovery is not qualified for this connection. Your local draft remains intact.');return}
    const source=await handoffSource(guestHandoff,window.localStorage).catch(()=>null)
    if(!source){setRecoveryMessage('The device draft changed or belongs to another account. The original remains intact.');return}
    if(auth.currentUser?.uid!==authUser.uid||recoveryLock.current)return
    if(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current){setRecoveryMessage('Wait for the current edit to finish.');return}
    const owner=authUser.uid,initialId=activeProjectIdRef.current,initialRevision=currentRef.current
    const scopeCurrent=()=>auth.currentUser?.uid===owner&&cloudHydratedRef.current
    const editorCurrent=()=>scopeCurrent()&&activeProjectIdRef.current===initialId&&currentRef.current===initialRevision&&!activeRunMetaRef.current&&!localBuildLock.current&&!mediaTurnRef.current
    const destination=drafts.current
    recoveryLock.current=true;setRecoveryBusy(true);setRecoveryMessage('')
    try{
      const prepared=await prepareGuestRecovery(source,owner)
      if(!scopeCurrent())return
      const work=cloudWrites.current.catch(()=>{}).then(async()=>{
        if(!scopeCurrent())return
        // Use a fresh server list after any previous save or interrupted transfer.
        // Only the chosen destination is copied; no unrelated owner draft is modified.
        const remote=await loadCloudProjects(authUser)
        if(!scopeCurrent())return
        const existing=remote.find(p=>p.id===prepared.project.id)
        const local=cloudSnapshotRef.current.projects.find(p=>p.id===prepared.project.id)
        if(conflicts.current.has(prepared.project.id)||local&&(!existing||draftContent(local)!==draftContent(existing)))throw Error('A recovered account copy already has local changes. Open it from your sites. Nothing was overwritten.')
        const disposition=recoveryDisposition(existing,prepared.revision)
        if(disposition==='conflict')throw Error('A recovered account copy already has changes. Open it from your sites. Nothing was overwritten.')
        let recovered:ProjectRecord
        if(disposition==='open'&&existing)recovered=existing
        else {
          await assertGuestRecoveryCapacity(remote,prepared.project)
          if(!scopeCurrent())return
          const saved=await saveCloudProject(authUser,prepared.project)
          if(saved.revision!==prepared.revision)throw Error('The exact copy could not be verified.')
          recovered={...prepared.project,cloudRevision:saved.revision}
        }
        if(!scopeCurrent())return
        // The direct client reads every saved snapshot and checks the fresh manifest
        // before acknowledgement. The original guest storage is never removed.
        await destination.save(recovered,false)
        if(!scopeCurrent())return
        confirmed.current.set(recovered.id,draftContent(recovered));acknowledgedCloud.current.set(recovered.id,recovered.cloudRevision!)
        finishGuestHandoff(guestHandoff,window.sessionStorage);onGuestHandoff(null);setRecoveryMessage('')
        setProjects(prev=>[recovered,...prev.filter(p=>p.id!==recovered.id&&(!editorCurrent()||!isEmptyPlanningProject(p)))])
        if(!editorCurrent())return
        cancelProjectRun()
        setActiveProjectId(recovered.id);setVersions(recovered.versions);setCurrent(recovered.current);setMessages(recovered.messages)
        setPrompt(recovered.messages.length===0?recovered.initialPrompt??'':'');setMobilePanel(mobilePlanningPanel(recovered.versions[recovered.current]?.site,recovered.messages,recovered.id,recovered.current))
        setSelectedItems([]);setEditMode(false);setEditDirty(false);setHoverPreviewSite(null);setRevision(r=>r+1)
        navigateWorkspace(recovered.id)
      })
      cloudWrites.current=work;await work
    }catch(error){if(scopeCurrent())setRecoveryMessage(error instanceof Error&&/^(A recovered account copy|The staging (site|workspace) limit)/.test(error.message)?error.message:'Could not verify the account copy. Your original device draft remains intact. Try again or sign out to use it locally.')}
    finally{recoveryLock.current=false;setRecoveryBusy(false)}
  }

  async function importPrivateBackup(file: File) {
    if (!authUser || auth.currentUser?.uid!==authUser.uid || !cloudHydratedRef.current) return
    setBackupError('')
    try {
      if(file.size>20_000_000) throw new Error('Project backup exceeds the import size limit.')
      const project=importProjectBackup(await file.text(), authUser.uid)
      if(auth.currentUser?.uid!==authUser.uid || !cloudHydratedRef.current) return
      const saved=await saveCloudProject(authUser,project)
      project.cloudRevision=saved.revision
      acknowledgedCloud.current.set(project.id,saved.revision)
      if(auth.currentUser?.uid!==authUser.uid || !cloudHydratedRef.current) return
      cancelProjectRun()
      setProjects(prev=>[project,...prev.filter(p=>!isEmptyPlanningProject(p))])
      setActiveProjectId(project.id); setVersions(project.versions); setCurrent(project.current); setMessages(project.messages)
      setSelectedItems([]);setEditMode(false);setEditDirty(false);setHoverPreviewSite(null);setRevision(r=>r+1)
      navigateWorkspace(project.id);setNotice('Private project imported into this account.')
    }catch(error){if(auth.currentUser?.uid===authUser.uid){const message=error instanceof Error?error.message:'Project import failed.';setNotice(message);setBackupError(message)}}
  }

  const deletingProjects=useRef(new Set<string>())
  async function deleteProject(projectId: string) {
    if(authUser&&firebaseTarget.mode==='staging'){
      if(firebaseTarget.draftStorage!=='firebase-owner-direct'||!verifiedAccountReady||!cloudHydratedRef.current||auth.currentUser?.uid!==authUser.uid||privateAdminOwner===authUser.uid){setNotice('Private deletion requires the verified owner workspace. No site was deleted.');return}
      if(deletingProjects.current.has(projectId))return
      const latest=()=>{const snap=cloudSnapshotRef.current,p=snap.projects.find(p=>p.id===projectId);return p&&activeProjectIdRef.current===projectId?{...p,versions:snap.versions,current:snap.current,messages:snap.messages}:p}
      const before=latest(),expected=acknowledgedCloud.current.get(projectId)
      if(!before||!expected||conflicts.current.has(projectId)||confirmed.current.get(projectId)!==draftContent(before)||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current){setNotice('Wait for the exact site to finish saving before deleting it. No site was deleted.');return}
      if(!window.confirm(`Delete ${projectDisplayName(before)} from My Sites? The saved history will be retained in private recovery.`))return
      const sameOwner=()=>auth.currentUser?.uid===authUser.uid&&cloudHydratedRef.current
      deletingProjects.current.add(projectId)
      const store=drafts.current
      try{
        const work=cloudWrites.current.catch(()=>{}).then(async()=>{
          const target=latest()
          if(!sameOwner()||!target||draftContent(target)!==draftContent(before)||acknowledgedCloud.current.get(projectId)!==expected)throw Error('Site changed before deletion.')
          await deleteCloudProject(authUser,projectId,expected)
          if(!sameOwner())return
          const retainConcurrentEdit=async()=>{
            const after=latest()
            if(after&&draftContent(after)===draftContent(before))return false
            conflicts.current.add(projectId)
            if(after)try{await store?.save(after,true)}catch{}
            if(sameOwner())setNotice('The saved site was deleted, but an unsaved edit remains on this device. Export it before leaving.')
            return true
          }
          if(await retainConcurrentEdit()||!sameOwner())return
          // Keep the exact encrypted local checkpoint as nonpending, so normal
          // hydration hides it with the tombstoned remote record, not as unsent work.
          // Never physically remove local recovery bytes during this operation.
          let checkpointConfirmed=true
          try{if(!store)throw Error('Local recovery unavailable');await store.save({...before,cloudRevision:expected},false)}catch{checkpointConfirmed=false}
          if(!sameOwner()||await retainConcurrentEdit()||!sameOwner())return
          confirmed.current.delete(projectId);acknowledgedCloud.current.delete(projectId)
          const remaining=cloudSnapshotRef.current.projects.filter(p=>p.id!==projectId)
          if(!remaining.length)remaining.push(createBlankProject())
          setProjects(remaining)
          if(activeProjectIdRef.current===projectId){
            const next=remaining[0];cancelProjectRun();setActiveProjectId(next.id);setVersions(next.versions);setCurrent(next.current);setMessages(next.messages);setPrompt(next.initialPrompt??'');setSelectedItems([]);setEditMode(false);setEditDirty(false);setHoverPreviewSite(null);navigateWorkspace(next.id,true);setRevision(r=>r+1)
          }
          setNotice('Deleted '+before.name+'.'+(!checkpointConfirmed?' Local recovery checkpoint could not be confirmed.':''));settleCloudPhase('save',undefined,projectId)
        })
        cloudWrites.current=work;await work
      }catch{if(sameOwner())setNotice('Could not verify site deletion. No local project was removed; reload your sites to check.')}
      finally{deletingProjects.current.delete(projectId)}
      return
    }
    if (projects.length <= 1) return
    const target = projects.find(p => p.id === projectId)
    const remaining = projects.filter(p => p.id !== projectId)
    setProjects(remaining)
    const nextActive = activeProjectId === projectId ? remaining[0] : remaining.find(p => p.id === activeProjectId) ?? remaining[0]
    if (activeProjectId === projectId) {
      cancelProjectRun()
      navigateWorkspace(nextActive.id, true)
      setActiveProjectId(nextActive.id)
      setVersions(nextActive.versions)
      setCurrent(Math.min(nextActive.current, nextActive.versions.length - 1))
      setMessages(nextActive.messages)
      setSelectedItems([])
      setRevision(r => r + 1)
    }
    persistGuestProjects(remaining, nextActive.id)
    if (authUser) {
      void deleteCloudProject(authUser, projectId).then(()=>drafts.current?.remove(projectId)).catch(() => {
        setNotice('Deleted locally, could not delete from cloud.')
      })
    }
    setNotice(`Deleted ${target?.name ?? 'project'}.`)
  }

  function switchSitePage(pageId: string) {
    if(hoverPreviewSite&&messages.some(m=>m.abChoices?.kind==='local-preview'&&!m.abChoices.locked&&m.versionIndex===currentRef.current)){
      const target=hoverPreviewSite.pages?.find(p=>p.id===pageId)
      if(target){setHoverPreviewSite({...hoverPreviewSite,activePageId:target.id,sections:[...target.sections]});setPagesOpen(false)}
      return
    }
    const currentSite = normalizeSite(siteRef.current)
    const target = (currentSite.pages ?? []).find(p => p.id === pageId)
    if (!target || target.id === currentSite.activePageId) {
      setPagesOpen(false)
      return
    }
    const nextSite: Site = {
      ...currentSite,
      activePageId: target.id,
      sections: [...target.sections],
    }
    const activeIdx = Math.min(currentRef.current, Math.max(0, versionsRef.current.length - 1))
    const nextVersions = versionsRef.current.map((v, idx) => (idx === activeIdx ? { ...v, site: nextSite } : v))
    versionsRef.current = nextVersions
    siteRef.current = nextSite
    setHoverPreviewSite(null)
    setVersions(nextVersions)
    setSelectedItems([])
    setPagesOpen(false)
    lastScrollYRef.current = 0
    setRevision(r => r + 1)
    setNotice(`Viewing ${target.name} page.`)
  }

  function createSitePage() {
    const name = newPageName.trim()
    if (!name) return
    const currentSite = normalizeSite(siteRef.current)
    const slug = slugifyPage(name)
    const existing = (currentSite.pages ?? []).find(p => p.slug === slug)
    if (existing) {
      setNewPageName('')
      switchSitePage(existing.id)
      return
    }
    const id = `${slug}-${Date.now().toString(36).slice(-3)}`
    const newPage = { id, name: name.slice(0, 24), slug, sections: ['pricing', 'faq'] as SectionId[] }
    const nextPages = [...(currentSite.pages ?? []), newPage]
    const nextSite: Site = {
      ...currentSite,
      pages: nextPages,
      activePageId: id,
      sections: [...newPage.sections],
    }
    setNewPageName('')
    setPagesOpen(false)
    commitSite(nextSite, `Added ${newPage.name} page`, 'Pages', `Created linked page "${newPage.name}".`)
  }

  function deleteSitePage(pageId: string) {
    const currentSite = normalizeSite(siteRef.current)
    const pages = currentSite.pages ?? []
    if (pages.length <= 1) return
    const remaining = pages.filter(p => p.id !== pageId)
    const nextActive = remaining.some(p => p.id === currentSite.activePageId)
      ? remaining.find(p => p.id === currentSite.activePageId)!
      : remaining[0]
    const nextSite: Site = {
      ...currentSite,
      pages: remaining,
      activePageId: nextActive.id,
      sections: [...nextActive.sections],
    }
    commitSite(nextSite, 'Removed page', 'Pages')
    setPagesOpen(false)
  }

  function addJourneyCard() {
    const currentSite = siteRef.current
    const idx = currentSite.journeys.length + 1
    const newId = `trip-${Date.now().toString(36)}`
    const imageIndex = ((currentSite.journeys.length) % 3) + 1
    const nextTrip = {
      id: newId,
      place: 'NORWAY',
      name: `New Journey ${idx}`,
      details: '5 days · Expedition',
      alt: 'Scenic mountain journey landscape',
      body: 'Explore quiet valleys, alpine passes, and coastal trails with local guides.',
      imageIndex,
    }
    commitSite({ ...currentSite, journeys: [...currentSite.journeys, nextTrip] }, `Added ${nextTrip.name}`, 'Layout')
    setNotice(`Added ${nextTrip.name}.`)
  }

  function duplicateJourneyCard(tripId: string) {
    const currentSite = siteRef.current
    const idx = currentSite.journeys.findIndex(t => t.id === tripId)
    if (idx === -1) return
    const source = currentSite.journeys[idx]
    const copyId = `${tripId}-copy-${Date.now().toString(36).slice(-3)}`
    const copy = { ...source, id: copyId, name: `${source.name} Copy` }
    const nextJourneys = [...currentSite.journeys]
    nextJourneys.splice(idx + 1, 0, copy)
    commitSite({ ...currentSite, journeys: nextJourneys }, `Duplicated ${source.name}`, 'Layout')
    setNotice(`Duplicated ${source.name}.`)
  }

  function deleteJourneyCard(tripId: string) {
    const currentSite = siteRef.current
    if (currentSite.journeys.length <= 1) return
    const target = currentSite.journeys.find(t => t.id === tripId)
    const nextJourneys = currentSite.journeys.filter(t => t.id !== tripId)
    commitSite({ ...currentSite, journeys: nextJourneys }, `Deleted ${target?.name ?? 'card'}`, 'Layout')
    setSelectedItems([])
    setNotice(`Deleted ${target?.name ?? 'card'}.`)
  }

  function addPricingPlan() {
    const currentSite = normalizeSite(siteRef.current)
    const plans = currentSite.pricing ?? defaultPricing
    const newId = `tier-${Date.now().toString(36)}`
    const nextPlan = {
      id: newId,
      name: `Tier ${plans.length + 1}`,
      price: '$2,400',
      cadence: 'per guest',
      description: 'Flexible itinerary tailored to your group with full guide support.',
      features: ['Dedicated local guide', 'Curated lodging', 'Daily trail breakfast'],
      cta: 'Reserve spot',
    }
    commitSite({ ...currentSite, pricing: [...plans, nextPlan] }, `Added ${nextPlan.name}`, 'Layout')
    setNotice(`Added ${nextPlan.name}.`)
  }

  function duplicatePricingPlan(planId: string) {
    const currentSite = normalizeSite(siteRef.current)
    const plans = currentSite.pricing ?? defaultPricing
    const idx = plans.findIndex(p => p.id === planId)
    if (idx === -1) return
    const source = plans[idx]
    const copy = { ...source, id: `${planId}-copy-${Date.now().toString(36).slice(-3)}`, name: `${source.name} Copy`, highlighted: false }
    const nextPlans = [...plans]
    nextPlans.splice(idx + 1, 0, copy)
    commitSite({ ...currentSite, pricing: nextPlans }, `Duplicated ${source.name}`, 'Layout')
    setNotice(`Duplicated ${source.name}.`)
  }

  function deletePricingPlan(planId: string) {
    const currentSite = normalizeSite(siteRef.current)
    const plans = currentSite.pricing ?? defaultPricing
    if (plans.length <= 1) return
    const target = plans.find(p => p.id === planId)
    commitSite({ ...currentSite, pricing: plans.filter(p => p.id !== planId) }, `Deleted ${target?.name ?? 'tier'}`, 'Layout')
    setSelectedItems([])
    setNotice(`Deleted ${target?.name ?? 'tier'}.`)
  }

  function addTestimonial() {
    const currentSite = normalizeSite(siteRef.current)
    const items = currentSite.testimonials ?? defaultTestimonials
    const newId = `quote-${Date.now().toString(36)}`
    const nextItem = {
      id: newId,
      quote: 'Every detail felt effortless—from the trail rhythm to the places we stayed each night.',
      author: 'New Guest',
      role: 'Traveler',
    }
    commitSite({ ...currentSite, testimonials: [...items, nextItem] }, 'Added testimonial', 'Layout')
    setNotice('Added testimonial.')
  }

  function duplicateTestimonial(tid: string) {
    const currentSite = normalizeSite(siteRef.current)
    const items = currentSite.testimonials ?? defaultTestimonials
    const idx = items.findIndex(t => t.id === tid)
    if (idx === -1) return
    const source = items[idx]
    const copy = { ...source, id: `${tid}-copy-${Date.now().toString(36).slice(-3)}` }
    const nextItems = [...items]
    nextItems.splice(idx + 1, 0, copy)
    commitSite({ ...currentSite, testimonials: nextItems }, `Duplicated quote from ${source.author}`, 'Layout')
    setNotice(`Duplicated quote from ${source.author}.`)
  }

  function deleteTestimonial(tid: string) {
    const currentSite = normalizeSite(siteRef.current)
    const items = currentSite.testimonials ?? defaultTestimonials
    if (items.length <= 1) return
    const target = items.find(t => t.id === tid)
    commitSite({ ...currentSite, testimonials: items.filter(t => t.id !== tid) }, `Deleted quote from ${target?.author ?? 'guest'}`, 'Layout')
    setSelectedItems([])
    setNotice('Deleted testimonial.')
  }

  function addFaqItem() {
    const currentSite = normalizeSite(siteRef.current)
    const items = currentSite.faq ?? defaultFaq
    const newId = `faq-${Date.now().toString(36)}`
    const nextItem = {
      id: newId,
      question: 'What is included with every booking?',
      answer: 'Local guides, all lodging, trail meals, and ground transfers during the trip are included.',
    }
    commitSite({ ...currentSite, faq: [...items, nextItem] }, 'Added FAQ item', 'Layout')
    setNotice('Added FAQ item.')
  }

  function duplicateFaqItem(fid: string) {
    const currentSite = normalizeSite(siteRef.current)
    const items = currentSite.faq ?? defaultFaq
    const idx = items.findIndex(f => f.id === fid)
    if (idx === -1) return
    const source = items[idx]
    const copy = { ...source, id: `${fid}-copy-${Date.now().toString(36).slice(-3)}`, question: `${source.question} (Copy)` }
    const nextItems = [...items]
    nextItems.splice(idx + 1, 0, copy)
    commitSite({ ...currentSite, faq: nextItems }, 'Duplicated FAQ item', 'Layout')
    setNotice('Duplicated FAQ item.')
  }

  function deleteFaqItem(fid: string) {
    const currentSite = normalizeSite(siteRef.current)
    const items = currentSite.faq ?? defaultFaq
    if (items.length <= 1) return
    commitSite({ ...currentSite, faq: items.filter(f => f.id !== fid) }, 'Deleted FAQ item', 'Layout')
    setSelectedItems([])
    setNotice('Deleted FAQ item.')
  }

  function deletePageSection(secId: SectionId) {
    const currentSite = normalizeSite(siteRef.current)
    const page = getActivePage(currentSite)
    if (page.sections.length <= 1) return
    const nextSections = page.sections.filter(id => id !== secId)
    const nextPages = (currentSite.pages ?? []).map(p => (p.id === page.id ? { ...p, sections: nextSections } : p))
    commitSite(
      {
        ...currentSite,
        pages: nextPages,
        sections: nextSections,
        about: secId === 'about' ? false : currentSite.about,
      },
      `Removed ${sectionLabels[secId]} section`,
      'Layout',
    )
    setSelectedItems([])
    setNotice(`Removed ${sectionLabels[secId]} section.`)
  }

  function setDraftElementVisibility(id: string, hidden: boolean) {
    const currentSite = normalizeSite(siteRef.current)
    const next = setElementHidden(currentSite, getActivePage(currentSite).id, id, hidden)
    if (!next) { setNotice('This element cannot be changed in the current page.'); return }
    const undoIdx = currentRef.current
    const label = `${hidden ? 'Hidden' : 'Shown'} ${getElementLabel(id)}`
    commitSite(next, label, 'Layout')
    setNoticeUndoIndex(undoIdx)
    setNotice(hidden ? label + ' — content retained in the draft.' : label)
    if (hidden) setSelectedItems([])
  }

  function deleteContextElement(id: string) {
    const currentSite = normalizeSite(siteRef.current)
    const next = deleteOwnedElement(currentSite, getActivePage(currentSite).id, id)
    if (!next) { setNotice('Cannot safely delete a shared, linked or unsupported element.'); return }
    const undoIdx = currentRef.current
    commitSite(next, `Deleted ${getElementLabel(id)}`, 'Layout')
    setNoticeUndoIndex(undoIdx)
    setSelectedItems([])
  }

  function resetElementGeometry(id: string) {
    const currentSite = siteRef.current
    const existing = currentSite.styles[id]
    if (!existing) return
    const nextStyle: ElementStyle = { ...existing }
    delete nextStyle.width
    delete nextStyle.height
    delete nextStyle.transform
    const nextStyles = { ...currentSite.styles }
    if (Object.keys(nextStyle).length === 0) {
      delete nextStyles[id]
    } else {
      nextStyles[id] = nextStyle
    }
    commitSite({ ...currentSite, styles: nextStyles }, `Reset size & position for #${id}`, 'Layout')
    setNotice('Reset size and position.')
  }

  function addLog(level: LogLevel, source: string, message: string, depNodeId?: string) {
    const id = nextLogId.current++
    // A missing AI runtime is an external dependency, never a site-content defect.
    const blocked = level === 'error' && isDojoUnavailableMessage(message)
    setLogs(prev => [{ id, level, source: blocked ? 'Dojo runtime' : source, message, time: formatTime(), depNodeId: blocked ? DOJO_RUNTIME_NODE_ID : depNodeId }, ...prev].slice(0, 100))
  }

  const [editDirty, setEditDirty] = useState(false)

  function commitSite(nextSite: Site, label: string, source = 'Editor', logMessage?: string, depNodeId?: string, capabilityBindings?: CapabilityBindings, keepLivePreview=false) {
    const previousBindings = versionsRef.current[currentRef.current]?.capabilityBindings
    const nextVersions = [...versionsRef.current, { site: nextSite, label, time: formatTime(), elementGraph: elementGraphReference(), ...((capabilityBindings ?? previousBindings) ? { capabilityBindings: capabilityBindings ?? previousBindings } : {}) }]
    if(capabilityBindings){
      // Local capability previews must not copy authenticated owner data into guest storage.
      if(!guest || auth.currentUser) throw new Error('Local capability preview storage is not yet qualified for authenticated accounts. No changes were made.')
      const persisted=saveProjectsState(projects.map(p=>p.id===activeProjectIdRef.current?{...p,versions:nextVersions,current:nextVersions.length-1,messages,updatedAt:new Date().toISOString()}:p),activeProjectIdRef.current)
      if(!persisted)throw new Error('Local storage is full or unavailable. The capability has not changed; preserve the existing configuration before retrying.')
    }
    liveManualPreviewSite.current=keepLivePreview?nextSite:null
    if(keepLivePreview){pendingWaveRef.current=null;clearAiSkeleton()}else queuePixelWave(siteRef.current,nextSite)
    versionsRef.current = nextVersions
    currentRef.current = nextVersions.length - 1
    siteRef.current = nextSite
    setHoverPreviewSite(null)
    setVersions(nextVersions)
    setCurrent(nextVersions.length - 1)
    if(!keepLivePreview)setWavePulse(p => p + 1)
    setNotice(label)
    if (editModeRef.current) setEditDirty(true)
    addLog('info', source, logMessage || `${label} (V${nextVersions.length}).`, depNodeId)
  }

  function commitVerifiedLocalRepair(base:Site,next:Site,label:string,nodeIds:string[],layoutEvidence?:ResponsiveEvidence):boolean{
    if(!guest||auth.currentUser||activeProjectIdRef.current!==activeProjectId||JSON.stringify(siteRef.current)!==JSON.stringify(base)){setNotice('Private repair storage or revision is unavailable. No change applied.');return false}
    const after=buildDependencyMap(next,undefined,layoutEvidence)
    const before=buildDependencyMap(base)
    const resolved=(id:string)=>{const old=before.nodeMap[id],fresh=after.nodeMap[id];return Boolean(fresh&&(fresh.issues.length===0||(old?.issues.some(i=>i.code==='DOJO_PAGE_MISSING')&&fresh.issues.length===1&&fresh.issues[0].code==='DOJO_DECLARED')))}
    if(nodeIds.some(id=>!resolved(id))){setNotice('The exact leaf is still unresolved. No change applied.');return false}
    const previous=versionsRef.current[currentRef.current]?.capabilityBindings
    const nextVersions=[...versionsRef.current,{site:next,label,time:formatTime(),elementGraph:elementGraphReference(),...(previous?{capabilityBindings:previous}:{})}]
    const pending=projects.map(p=>p.id===activeProjectId?{...p,versions:nextVersions,current:nextVersions.length-1,messages,updatedAt:new Date().toISOString()}:p)
    if(!saveProjectsState(pending,activeProjectId)){setNotice('Private storage unavailable. No verified repair was committed.');return false}
    const saved=loadProjectsState().projects.find(p=>p.id===activeProjectId)
    if(saved?.current!==nextVersions.length-1||JSON.stringify(saved.versions[saved.current]?.site)!==JSON.stringify(next)){setNotice('Exact private repair readback unavailable. Review the saved project.');return false}
    commitSite(next,label,'Dojo local repair',layoutEvidence?'Exact rendered layout at all required widths and private revision readback passed; service evidence remains separate.':'Exact local leaf checks and private revision readback passed; browser and service evidence remain separate.',nodeIds[0])
    setLogs(prev=>prev.filter(l=>!(l.depNodeId&&nodeIds.includes(l.depNodeId)&&(l.level==='error'||l.level==='warning'))))
    return true
  }

  function brandOwnerScope():string|null{
    if(authUser)return auth.currentUser?.uid===authUser.uid?'private:'+authUser.uid:null
    return auth.currentUser?null:'guest'
  }
  async function openGuidedBrandKit(_legacyIndex?:number){
    if(activeRun||localBuildBusy||brandKitApprovalLock.current){setNotice('Wait for the current request before updating Site DNA.');return}
    if(siteRef.current.buildPhase==='awaiting-clarification'){setNotice('Complete the plan before editing Site DNA.');return}
    if(repairDraftRef.current){const former=repairDraftRef.current.prompt;setPrompt(value=>value===former?'':value)}
    repairDraftRef.current=null
    setHoverPreviewSite(null)
    setBrandingTab('colors')
    setLogoStudioOpen(true)
    setSelectedItems([])
    setDrawerView('logs')
    setDrawerOpen(false)
    setMobilePanel('chat')
    setNotice('Swatches, typography, button corners, and mark controls now live directly inside Site DNA.')
  }
  async function approveGuidedBrandKit(msgIndex:number,binding:BrandKitWorkflowBinding,choice:BrandKitChoices|'existing'):Promise<boolean>{
    if(brandKitApprovalLock.current||activeRun||localBuildBusy)return false
    const owner=brandOwnerScope(),projectId=activeProjectIdRef.current,index=currentRef.current,base=siteRef.current
    if(!owner||binding.projectId!==projectId||binding.versionIndex!==index)return false
    if(owner==='guest'){
      if(!guest||auth.currentUser)return false
      brandKitApprovalLock.current=true
      try{
        if(!await exactBrandKitBinding(base,projectId,index,owner,binding))return false
        const latest=localMessagesRef.current[msgIndex]?.brandKitWorkflow
        if(!latest||latest.status!=='pending'||latest.revision!==binding.revision||brandOwnerScope()!==owner||activeProjectIdRef.current!==projectId||currentRef.current!==index||JSON.stringify(siteRef.current)!==JSON.stringify(base))return false
        const checked=choice==='existing'?null:checkBrandKitCandidate(base,choice)
        if(choice==='existing'?!validExistingBrandKit(base):!checked?.ready)return false
        if(checked&&JSON.stringify(checked.candidate)!==JSON.stringify(base)&&!commitVerifiedLocalRepair(base,checked.candidate,'Approved Brand Kit',[BRAND_KIT_LEAF]))return false
        setMessages(prev=>prev.map((m,i)=>i===msgIndex&&m.brandKitWorkflow?.revision===binding.revision?{...m,brandKitWorkflow:{...binding,status:'approved'},clarifySubmitted:true,reply:checked?'Brand Kit approved. Exact local checks passed; rendered browser checks remain separate.':'Existing Brand Kit confirmed. No new version was needed.'}:m))
        return true
      }catch{setNotice('Brand Kit could not be verified. No confirmation recorded.');return false}
      finally{brandKitApprovalLock.current=false}
    }
    const user=auth.currentUser
    if(!user||!authUser||authUser.uid!==user.uid||owner!==`private:${user.uid}`||!verifiedAccountReady||!cloudHydratedRef.current||ownerNameSave.current){
      setNotice('Verify your private account session before saving this Brand Kit. Your draft remains unchanged.')
      return false
    }
    const latestRecord=()=>{const data=cloudSnapshotRef.current,p=data.projects.find(item=>item.id===projectId);return p&&activeProjectIdRef.current===projectId?{...p,versions:data.versions,current:data.current,messages:data.messages}:null}
    const original=latestRecord(),expected=acknowledgedCloud.current.get(projectId)
    if(!original||!expected||conflicts.current.has(projectId)||confirmed.current.get(projectId)!==draftContent(original)){
      setNotice('Wait for the current private draft to finish syncing before saving this Brand Kit. Your draft remains unchanged.')
      return false
    }
    const originalContent=draftContent(original),basis=JSON.stringify(base),lock={owner:user,project:projectId}
    const currentScope=()=>{const latest=latestRecord();return auth.currentUser===user&&cloudHydratedRef.current&&activeProjectIdRef.current===projectId&&currentRef.current===index&&JSON.stringify(siteRef.current)===basis&&!!latest&&draftContent(latest)===originalContent&&!conflicts.current.has(projectId)}
    brandKitApprovalLock.current=true;ownerNameSave.current=lock
    let attempted=false
    try{
      const work=cloudWrites.current.catch(()=>{}).then(async()=>{
        if(!currentScope()||confirmed.current.get(projectId)!==originalContent||acknowledgedCloud.current.get(projectId)!==expected){
          throw Error('The confirmed private revision changed. Your draft remains unchanged.')
        }
        return saveVerifiedOwnerBrandKit({...original,cloudRevision:expected},user.uid,binding,msgIndex,choice,currentScope,async next=>{
          attempted=true;setCloudStatus('syncing')
          return saveCloudProject(user,next)
        })
      })
      cloudWrites.current=work
      const result=await work
      if(auth.currentUser!==user)return false
      const saved=result.record
      confirmed.current.set(projectId,draftContent(saved))
      acknowledgedCloud.current.set(projectId,saved.cloudRevision!)
      if(!result.scopeCurrent||!currentScope()){
        conflicts.current.add(projectId)
        recordCloudFailure('save',Error('Private draft changed during Brand Kit save; reopen the saved workspace.'),projectId)
        if(activeProjectIdRef.current===projectId)setNotice('Brand Kit was saved, but this editor changed. Reopen your saved site before editing.')
        return true
      }
      const nextSite=saved.versions[saved.current].site
      queuePixelWave(siteRef.current,nextSite)
      versionsRef.current=saved.versions;currentRef.current=saved.current;siteRef.current=nextSite
      setProjects(prev=>prev.map(p=>p.id===projectId?saved:p))
      setHoverPreviewSite(null);setVersions(saved.versions);setCurrent(saved.current);setMessages(saved.messages);setWavePulse(p=>p+1)
      settleCloudPhase('save',undefined,projectId)
      setNotice(result.changed?'Brand Kit approved and saved to your private account.':'Existing Brand Kit confirmed in your private account.')
      addLog('info','Brand Kit','Exact private owner Brand Kit saved with revision readback.',BRAND_KIT_LEAF)
      return true
    }catch(error){
      if(auth.currentUser===user){
        if(attempted){conflicts.current.add(projectId);recordCloudFailure('save',error,projectId)}
        if(activeProjectIdRef.current===projectId)setNotice(error instanceof Error?error.message:'Brand Kit save could not be confirmed. Your draft remains unchanged.')
      }
      return false
    }finally{
      if(ownerNameSave.current===lock)ownerNameSave.current=null
      brandKitApprovalLock.current=false
    }
  }
  async function approveBrandParameters(base:Site,draft:BrandParameterDraft,projectId:string,index:number):Promise<boolean>{
    const owner=brandOwnerScope()
    if(!owner||activeRun||localBuildBusy||brandKitApprovalLock.current||activeProjectIdRef.current!==projectId||currentRef.current!==index||JSON.stringify(siteRef.current)!==JSON.stringify(base))return false
    if(owner==='guest'){
      if(!guest||auth.currentUser)return false
      brandKitApprovalLock.current=true
      try{
        const binding=await bindBrandKit(base,projectId,index,owner)
        if(!await exactBrandKitBinding(siteRef.current,activeProjectIdRef.current,currentRef.current,brandOwnerScope()??'unavailable',binding)||activeProjectIdRef.current!==projectId||currentRef.current!==index||brandOwnerScope()!==owner||JSON.stringify(siteRef.current)!==JSON.stringify(base))return false
        const result=checkBrandParameters(base,draft)
        if(!result.ready)return false
        const next=result.candidate
        const leaf=buildDependencyMap(next).nodeMap[BRAND_KIT_LEAF]
        if(leaf?.issues.length===0)return commitVerifiedLocalRepair(base,next,'Updated Site DNA parameters',[BRAND_KIT_LEAF])
        const previous=versionsRef.current[currentRef.current]?.capabilityBindings
        const nextVersions=[...versionsRef.current,{site:next,label:'Updated Site DNA parameters',time:formatTime(),elementGraph:elementGraphReference(),...(previous?{capabilityBindings:previous}:{})}]
        const pending=projects.map(p=>p.id===projectId?{...p,versions:nextVersions,current:nextVersions.length-1,messages,updatedAt:new Date().toISOString()}:p)
        if(!saveProjectsState(pending,projectId))return false
        const saved=loadProjectsState().projects.find(p=>p.id===projectId)
        if(saved?.current!==nextVersions.length-1||JSON.stringify(saved.versions[saved.current]?.site)!==JSON.stringify(next))return false
        commitSite(next,'Updated Site DNA parameters','Site DNA','Exact local Site DNA parameter values saved; remaining issues stay open.',BRAND_KIT_LEAF)
        return true
      }catch{setNotice('Exact Site DNA save was not confirmed.');return false}
      finally{brandKitApprovalLock.current=false}
    }
    const user=auth.currentUser
    if(!user||!authUser||authUser.uid!==user.uid||owner!==`private:${user.uid}`||!verifiedAccountReady||!cloudHydratedRef.current||ownerNameSave.current){
      setNotice('Verify your private account session before saving Site DNA. Your draft remains unchanged.')
      return false
    }
    const latestRecord=()=>{const data=cloudSnapshotRef.current,p=data.projects.find(item=>item.id===projectId);return p&&activeProjectIdRef.current===projectId?{...p,versions:data.versions,current:data.current,messages:data.messages}:null}
    const original=latestRecord(),expected=acknowledgedCloud.current.get(projectId)
    if(!original||!expected||conflicts.current.has(projectId)||confirmed.current.get(projectId)!==draftContent(original)){
      setNotice('Wait for the current private draft to finish syncing before saving Site DNA. Your draft remains unchanged.')
      return false
    }
    // The editor renders a normalized view (e.g. legacy sites omit default page/layout fields),
    // while private storage signs the exact raw version. Bind the raw revision only after
    // proving its displayed normalization is identical to the approved modal base.
    const storedBase=original.versions[index]?.site
    if(!storedBase||canonicalJson(normalizeSite(storedBase))!==canonicalJson(base)){
      setNotice('The displayed Site DNA differs from the confirmed private revision. Reopen the saved site before editing.')
      return false
    }
    const originalContent=draftContent(original),basis=JSON.stringify(base),lock={owner:user,project:projectId}
    const currentScope=()=>{const latest=latestRecord();return auth.currentUser===user&&cloudHydratedRef.current&&activeProjectIdRef.current===projectId&&currentRef.current===index&&JSON.stringify(siteRef.current)===basis&&!!latest&&draftContent(latest)===originalContent&&!conflicts.current.has(projectId)}
    brandKitApprovalLock.current=true;ownerNameSave.current=lock
    let attempted=false
    try{
      const binding=await bindBrandKit(storedBase,projectId,index,owner)
      const work=cloudWrites.current.catch(()=>{}).then(async()=>{
        if(!currentScope()||confirmed.current.get(projectId)!==originalContent||acknowledgedCloud.current.get(projectId)!==expected){
          throw Error('The confirmed private revision changed. Your draft remains unchanged.')
        }
        return saveVerifiedOwnerBrandParameters({...original,cloudRevision:expected},user.uid,binding,draft,currentScope,async next=>{
          attempted=true;setCloudStatus('syncing')
          return saveCloudProject(user,next)
        })
      })
      cloudWrites.current=work
      const result=await work
      if(auth.currentUser!==user)return false
      const saved=result.record
      confirmed.current.set(projectId,draftContent(saved))
      acknowledgedCloud.current.set(projectId,saved.cloudRevision!)
      if(!result.scopeCurrent||!currentScope()){
        conflicts.current.add(projectId)
        recordCloudFailure('save',Error('Private draft changed during Site DNA save; reopen the saved workspace.'),projectId)
        if(activeProjectIdRef.current===projectId)setNotice('Site DNA was saved, but this editor changed. Reopen your saved site before editing.')
        return true
      }
      if(!result.changed)return true
      const nextSite=saved.versions[saved.current].site
      queuePixelWave(siteRef.current,nextSite)
      versionsRef.current=saved.versions;currentRef.current=saved.current;siteRef.current=nextSite
      setProjects(prev=>prev.map(p=>p.id===projectId?saved:p))
      setHoverPreviewSite(null);setVersions(saved.versions);setCurrent(saved.current);setWavePulse(p=>p+1)
      settleCloudPhase('save',undefined,projectId)
      setNotice('Site DNA updated and saved to your private account.')
      addLog('info','Site DNA','Exact private owner Site DNA parameters saved with revision readback.',BRAND_KIT_LEAF)
      return true
    }catch(error){
      if(auth.currentUser===user){
        if(attempted){conflicts.current.add(projectId);recordCloudFailure('save',error,projectId)}
        if(activeProjectIdRef.current===projectId)setNotice(error instanceof Error?error.message:'Site DNA save could not be confirmed. Your draft remains unchanged.')
      }
      return false
    }finally{
      if(ownerNameSave.current===lock)ownerNameSave.current=null
      brandKitApprovalLock.current=false
    }
  }

  function closeGuidedBrandKit(msgIndex:number,binding:BrandKitWorkflowBinding){
    if(binding.projectId!==activeProjectIdRef.current||brandKitApprovalLock.current)return
    setMessages(prev=>prev.map((m,i)=>i===msgIndex&&m.brandKitWorkflow?.revision===binding.revision&&m.brandKitWorkflow.status==='pending'?{...m,brandKitWorkflow:{...binding,status:'cancelled'},clarifyingQuestions:undefined,clarifySubmitted:false,reply:'Brand Kit review closed. No site change; any unresolved dependency remains open.'}:m))
  }

  function prefillOwnerRepair(nodeId:string){
    if(nodeId===BRAND_KIT_LEAF){void openGuidedBrandKit();return}
    if(activeRun||localBuildBusy){setNotice('Wait for the current request before answering this leaf.');return}
    const binding=draftRepairQuestion(siteRef.current,activeProjectIdRef.current,currentRef.current,nodeId)
    if(!binding){setNotice('This dependency requires separate verification or provider connection.');return}
    if(prompt.trim()&&prompt!==repairDraftRef.current?.prompt){setNotice('Your current unsent prompt is preserved. Clear or send it before opening this fix.');return}
    repairDraftRef.current=binding;setPrompt(binding.prompt);setDrawerView('logs');setDrawerOpen(false);setMobilePanel('chat');setSelectedItems([]);input.current?.focus()
  }

  function revealMapQuestion(index:number,questionIndex?:number){
    setDrawerView('logs');setDrawerOpen(false);setMobilePanel('chat');setSelectedItems([]);setLogoStudioOpen(false);setMemoryExpanded(true)
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const card=document.getElementById('studio-chat-message-'+index)
      card?.scrollIntoView({block:'start'})
      if(questionIndex!==undefined)card?.querySelector<HTMLButtonElement>('[aria-label="Go to question '+(questionIndex+1)+'"]')?.click()
      requestAnimationFrame(()=>card?.querySelector<HTMLElement>('[aria-label="Your answer"]')?.focus({preventScroll:true}))
    }))
  }

  function openMapBrandReview(_nodeId:string){void openGuidedBrandKit()}

  // Direct typed owner task. No fabricated composer prompt and no provider request.
  function openMapOwnerInput(nodeId:string){
    if(activeRun||localBuildBusy){setNotice('Wait for the current request before answering this leaf.');return}
    const base=siteRef.current,project=activeProjectIdRef.current,revision=currentRef.current
    const node=buildDependencyMap(base).nodeMap[nodeId]
    if(!node||!typedRepairQuestionKind(node)||!guest||auth.currentUser){setNotice('This leaf needs its existing editor or independently qualified private repair. No answer was applied.');return}
    const binding=draftRepairQuestion(base,project,revision,nodeId)
    const resolved=binding&&resolveRepairQuestion(base,project,revision,binding)
    if(!binding||!resolved){setNotice('This dependency changed. Reopen its current property map.');return}
    const currentMessages=localMessagesRef.current
    const same=(m:Message)=>!m.clarifySubmitted&&Boolean(m.clarifyingQuestions?.length)&&JSON.stringify(m.repairQuestion)===JSON.stringify(binding)
    const existing=currentMessages.findIndex(same)
    if(existing>=0){revealMapQuestion(existing);return}
    const last=currentMessages.at(-1),lastIndex=currentMessages.length-1
    const staleRepair=Boolean(last?.repairQuestion&&!last.clarifySubmitted&&last.clarifyingQuestions?.length&&!resolveRepairQuestion(base,project,revision,last.repairQuestion))
    if(!staleRepair&&composerQuestionBlock(currentMessages)){revealMapQuestion(lastIndex);setNotice('Finish or cancel the current required questions before opening another repair.');return}
    const question:Message={prompt:'',reply:'To resolve '+node.label+', Dojo needs the exact required value. No assumption has been applied.',repairQuestion:binding,clarifyingQuestions:[{question:resolved.question.question,options:[],depNodeId:nodeId,detail:resolved.question.detail}]}
    setMessages(prev=>{
      if(prev.some(same))return prev
      if(!staleRepair&&composerQuestionBlock(prev))return prev
      const next=staleRepair?prev.map((m,i)=>i===lastIndex?{...m,clarifyingQuestions:undefined,reply:'This repair question belongs to an older revision. No answer was applied.'}:m):prev
      return [...next,question]
    })
    revealMapQuestion(currentMessages.length)
  }

  function updateElementStyle(id: string, patch: Partial<ElementStyle>, label: string) {
    const currentSite = siteRef.current
    const heroRole=currentSite.sourceKind==='axiom.local-preview.v2'&&['section-hero','hero-kicker','hero-subtitle','hero-title'].includes(id)
    const styles=heroRole?materializeLegacyHeroRoles(currentSite):currentSite.styles
    const nextStyle: ElementStyle = { ...(styles[id] ?? {}), ...patch, ...(heroRole&&patch.color!==undefined?{colorSource:'owner' as const}:{}) }
    const geometryOnly=Object.keys(patch).length>0&&Object.keys(patch).every(key=>['width','height','transform'].includes(key))
    const keepLive=geometryOnly&&editModeRef.current&&!hoverPreviewSite&&Boolean(iframeRef.current?.contentWindow)
    if(keepLive)previewElementStyle(id,patch)
    commitSite(
      { ...currentSite, styles: { ...styles, [id]: nextStyle } },
      `Styled ${label}`,
      'Style',
      `Updated style on ${label}.`, undefined, undefined, keepLive,
    )
    if (selectedItemsRef.current.some(item => item.id === id)) {
      patchSelectedItem(id, prev => ({
        ...prev,
        color: patch.color ?? prev.color,
        backgroundColor: patch.backgroundColor ?? prev.backgroundColor,
      }))
    }
  }

  function updateElementText(id: string, text: string) {
    const currentSite = siteRef.current
    const nextOverrides = { ...currentSite.textOverrides }
    let nextTitle = currentSite.title
    let nextSubtitle = currentSite.subtitle
    if (id === 'hero-title') {
      nextTitle = text
      delete nextOverrides[id]
    } else if (id === 'hero-subtitle') {
      nextSubtitle = text
      delete nextOverrides[id]
    } else {
      nextOverrides[id] = text
    }
    const label = getElementLabel(id)
    const nextSite={ ...currentSite, title: nextTitle, subtitle: nextSubtitle, textOverrides: nextOverrides }
    if(JSON.stringify(nextSite)===JSON.stringify(currentSite))return
    // The text preview already updates the exact live node. Keep its document
    // intact through intermediate commits; full renderer still runs on exit,
    // structural edits, project changes and other normal render boundaries.
    const keepLive=editModeRef.current&&!hoverPreviewSite&&Boolean(iframeRef.current?.contentWindow)&&text.trim().length>0&&!['brand','footer-brand'].includes(id)
    if(keepLive)previewElementText(id,text)
    commitSite(
      nextSite,
      `Edited ${label}`,
      'Editor',
      `Updated text for ${label}.`, undefined, undefined, keepLive,
    )
    if (selectedItemsRef.current.some(item => item.id === id)) {
      patchSelectedItem(id, prev => ({ ...prev, text }))
    }
    if(currentSite.sourceKind===GRAPH_RECIPE_VERSION&&(id==='about-body'||id==='footer-tagline')&&!text.trim()){
      const next=buildDependencyMap(siteRef.current),node=Object.values(next.nodeMap).find(n=>n.elementId===id&&n.issues.some(i=>i.code==='EMPTY_COPY'))
      if(node)addLog('error','Dojo dependency','Required owner-backed text is missing. Restore its approved value or provide a new answer.',node.id)
    }
  }

  function updateElementLink(id: string, linkValue: string | undefined) {
    const currentSite = normalizeSite(siteRef.current)
    const nextLinks = { ...(currentSite.linkOverrides ?? {}) }
    const trimmed = (linkValue ?? '').trim()
    if (trimmed) {
      nextLinks[id] = trimmed
    } else {
      delete nextLinks[id]
    }
    const label = getElementLabel(id)
    commitSite(
      { ...currentSite, linkOverrides: nextLinks },
      trimmed ? `Linked ${label}` : `Reset ${label} link`,
      'Editor',
      trimmed ? `Set link destination on ${label} to ${trimmed}.` : `Reset link destination on ${label}.`,
    )
  }

  function applyMediaFile(id: string, file: File) {
    const scopedProject = activeProjectIdRef.current
    const scopedOwner = auth.currentUser?.uid ?? null
    const isVideo = file.type.startsWith('video/')
    const isImage = file.type.startsWith('image/')
    if (!isVideo && !isImage) {
      setNotice('Choose an image or video file.')
      addLog('warning', 'Media', `Unsupported file type: ${file.type || file.name}.`)
      return
    }
    const label = getElementLabel(id)
    const applySrc = (src: string) => {
      if (activeProjectIdRef.current !== scopedProject || (auth.currentUser?.uid ?? null) !== scopedOwner) return
      const currentSite = siteRef.current
      commitSite(
        {
          ...currentSite,
          mediaOverrides: {
            ...currentSite.mediaOverrides,
            [id]: { src, kind: isVideo ? 'video' : 'image' },
          },
        },
        `Updated ${label}`,
        'Media',
        `Replaced ${label} with ${file.name}.`,
      )
      if (selectedItemsRef.current.some(item => item.id === id)) {
        patchSelectedItem(id, prev => ({ ...prev, src, mediaKind: isVideo ? 'video' : 'image' }))
      }
    }
    if (isVideo) {
      applySrc(URL.createObjectURL(file))
    } else {
      const reader = new FileReader()
      reader.onload = () => {
        const rawUrl = String(reader.result || '')
        if (!rawUrl) return
        void (async () => {
          const result = await compressImageDataUrl(rawUrl, {
            maxDimension: 1440,
            targetBytes: 240_000,
          })
          applySrc(result.dataUrl)
          if (result.changed) {
            const saved = result.originalBytes - result.compressedBytes
            const msg = `Compressed ${file.name} (${formatBytes(result.originalBytes)} → ${formatBytes(result.compressedBytes)}, saved ${formatBytes(saved)}).`
            setNotice(msg)
            addLog('info', 'Media', msg)
          }
        })()
      }
      reader.onerror = () => addLog('error', 'Media', `Could not read ${file.name}.`)
      reader.readAsDataURL(file)
    }
  }

  function clearSelection() {
    setSelectedSingle(null)
  }

  function previewElementStyle(id: string, patch: Partial<ElementStyle>) {
    iframeRef.current?.contentWindow?.postMessage({ type: 'os-preview-style', id, patch }, '*')
    if (editModeRef.current) setEditDirty(true)
  }

  function previewElementAnimation(id: string, anim: ElementAnimation) {
    iframeRef.current?.contentWindow?.postMessage({ type: 'os-preview-anim', id, anim }, '*')
    if (editModeRef.current) setEditDirty(true)
  }

  function replayElementAnimation(id: string) {
    iframeRef.current?.contentWindow?.postMessage({ type: 'os-replay-anim', id }, '*')
  }

  function previewElementText(id: string, text: string) {
    iframeRef.current?.contentWindow?.postMessage({ type: 'os-preview-text', id, text }, '*')
    if (editModeRef.current) setEditDirty(true)
  }

  function applyMediaUrl(id: string, rawUrl: string) {
    const trimmed = rawUrl.trim()
    if (!trimmed) return
    const isVideo = /\.(mp4|webm|ogg)(\?|$)/i.test(trimmed)
    const label = getElementLabel(id)
    const currentSite = siteRef.current
    commitSite(
      {
        ...currentSite,
        mediaOverrides: {
          ...currentSite.mediaOverrides,
          [id]: { src: trimmed, kind: isVideo ? 'video' : 'image' },
        },
      },
      `Updated ${label}`,
      'Media',
      `Set ${label} media URL.`,
    )
    if (selectedItemsRef.current.some(item => item.id === id)) {
      patchSelectedItem(id, prev => ({ ...prev, src: trimmed, mediaKind: isVideo ? 'video' : 'image' }))
    }
  }

  function resetElementOverrides(id: string) {
    const currentSite = siteRef.current
    const nextStyles = { ...currentSite.styles }
    const nextText = { ...currentSite.textOverrides }
    const nextMedia = { ...currentSite.mediaOverrides }
    const nextLinks = { ...(currentSite.linkOverrides ?? {}) }
    delete nextStyles[id]
    delete nextText[id]
    delete nextMedia[id]
    delete nextLinks[id]
    const label = getElementLabel(id)
    commitSite(
      { ...currentSite, styles: nextStyles, textOverrides: nextText, mediaOverrides: nextMedia, linkOverrides: nextLinks },
      `Reset ${label}`,
      'Style',
      `Cleared custom overrides for ${label}.`,
    )
  }

  function toggleAboutSection() {
    const currentSite = siteRef.current
    const show = !currentSite.about
    const nextSections: SectionId[] = show
      ? (currentSite.sections.includes('about') ? currentSite.sections : [...currentSite.sections, 'about'])
      : currentSite.sections.filter(id => id !== 'about')
    commitSite(
      { ...currentSite, about: show, sections: nextSections },
      show ? 'Added Our story section' : 'Removed Our story section',
      'Layout',
    )
    if (!show) {
      const remaining = selectedItemsRef.current.filter(item => !item.id.includes('about'))
      setSelectedItems(remaining)
      iframeRef.current?.contentWindow?.postMessage({ type: 'os-set-selected', ids: remaining.map(item => item.id) }, '*')
    }
  }

  function selectParentElement() {
    if (!selectedRef.current) return
    const parentId = getParentElementId(selectedRef.current.id)
    if (!parentId) return
    const isContainer =
      parentId === 'body' ||
      parentId === 'main' ||
      parentId === 'header' ||
      parentId === 'header-nav' ||
      parentId === 'hero-copy' ||
      parentId === 'journeys-head' ||
      parentId === 'footer' ||
      parentId === 'journeys-grid' ||
      parentId.startsWith('section-') ||
      /^card-[a-z0-9-]+$/.test(parentId)
    const parentTag =
      parentId === 'header-nav'
        ? 'nav'
        : parentId === 'hero-copy' || parentId === 'journeys-head' || parentId === 'journeys-grid'
          ? 'div'
          : parentId.startsWith('section-')
            ? 'section'
            : parentId.startsWith('card-')
              ? 'details'
              : parentId
    const actualParent=graphSelectionShape(selectionGraph,parentId,activePage.id)
    const parentEl: SelectedElement = {
      id: parentId,
      tag: actualParent?.tag??parentTag,
      label: getElementLabel(parentId),
      kind:actualParent?.kind??(isContainer?'container':'text'),
      mediaKind:actualParent?.mediaKind,
      text: '',
      color: siteRef.current.styles[parentId]?.color || '',
      backgroundColor: siteRef.current.styles[parentId]?.backgroundColor || '',
    }
    setSelectedSingle(parentEl)
  }

  function getSelectedMoveMeta() {
    if (!selected) return { canMoveUp: false, canMoveDown: false, kind: null as null | 'section' | 'card' | 'plan' | 'testimonial' | 'faq-item' | 'hero-row', index: -1 }
    if (selected.id.startsWith('section-')) {
      const secId = selected.id.replace('section-', '') as SectionId
      const active = getActivePage(site).sections
      const idx = active.indexOf(secId)
      return { canMoveUp: idx > 0, canMoveDown: idx !== -1 && idx < active.length - 1, kind: 'section' as const, index: idx }
    }
    const cardMatch = selected.id.match(/^card-([a-z0-9-]+)$/)
    if (cardMatch) {
      const idx = site.journeys.findIndex(t => t.id === cardMatch[1])
      if (idx !== -1) return { canMoveUp: idx > 0, canMoveDown: idx < site.journeys.length - 1, kind: 'card' as const, index: idx }
    }
    const plans = site.pricing ?? defaultPricing
    const planIdx = plans.findIndex(p => `plan-${p.id}` === selected.id)
    if (planIdx !== -1) {
      return { canMoveUp: planIdx > 0, canMoveDown: planIdx < plans.length - 1, kind: 'plan' as const, index: planIdx }
    }
    const quotes = site.testimonials ?? defaultTestimonials
    const quoteIdx = quotes.findIndex(t => `testimonial-${t.id}` === selected.id)
    if (quoteIdx !== -1) {
      return { canMoveUp: quoteIdx > 0, canMoveDown: quoteIdx < quotes.length - 1, kind: 'testimonial' as const, index: quoteIdx }
    }
    const faqs = site.faq ?? defaultFaq
    const faqIdx = faqs.findIndex(f => `faq-item-${f.id}` === selected.id)
    if (faqIdx !== -1) {
      return { canMoveUp: faqIdx > 0, canMoveDown: faqIdx < faqs.length - 1, kind: 'faq-item' as const, index: faqIdx }
    }
    const heroMatch = selected.id.match(/^hero-(kicker|title|subtitle|cta)$/)
    if (heroMatch) {
      const idx = site.heroOrder.indexOf(heroMatch[1] as HeroBlockId)
      return { canMoveUp: idx > 0, canMoveDown: idx !== -1 && idx < site.heroOrder.length - 1, kind: 'hero-row' as const, index: idx }
    }
    return { canMoveUp: false, canMoveDown: false, kind: null, index: -1 }
  }

  function moveSelectedElement(delta: -1 | 1) {
    const meta = getSelectedMoveMeta()
    if (!meta.kind || meta.index === -1) return
    const toIndex = meta.index + delta
    const currentSite = normalizeSite(siteRef.current)
    if (meta.kind === 'section') {
      const page = getActivePage(currentSite)
      const active = page.sections
      const next = reorderArray(active, meta.index, toIndex, delta > 0 ? 'after' : 'before')
      const nextPages = (currentSite.pages ?? []).map(p => (p.id === page.id ? { ...p, sections: next } : p))
      commitSite({ ...currentSite, pages: nextPages, sections: next }, `Moved section ${delta < 0 ? 'up' : 'down'}`, 'Layout')
    } else if (meta.kind === 'card') {
      const next = reorderArray(currentSite.journeys, meta.index, toIndex, delta > 0 ? 'after' : 'before')
      commitSite({ ...currentSite, journeys: next }, `Moved card ${delta < 0 ? 'earlier' : 'later'}`, 'Layout')
    } else if (meta.kind === 'plan') {
      const plans = currentSite.pricing ?? defaultPricing
      const next = reorderArray(plans, meta.index, toIndex, delta > 0 ? 'after' : 'before')
      commitSite({ ...currentSite, pricing: next }, `Moved pricing tier ${delta < 0 ? 'earlier' : 'later'}`, 'Layout')
    } else if (meta.kind === 'testimonial') {
      const quotes = currentSite.testimonials ?? defaultTestimonials
      const next = reorderArray(quotes, meta.index, toIndex, delta > 0 ? 'after' : 'before')
      commitSite({ ...currentSite, testimonials: next }, `Moved testimonial ${delta < 0 ? 'earlier' : 'later'}`, 'Layout')
    } else if (meta.kind === 'faq-item') {
      const faqs = currentSite.faq ?? defaultFaq
      const next = reorderArray(faqs, meta.index, toIndex, delta > 0 ? 'after' : 'before')
      commitSite({ ...currentSite, faq: next }, `Moved FAQ item ${delta < 0 ? 'up' : 'down'}`, 'Layout')
    } else if (meta.kind === 'hero-row') {
      const next = reorderArray(currentSite.heroOrder, meta.index, toIndex, delta > 0 ? 'after' : 'before')
      commitSite({ ...currentSite, heroOrder: next }, `Moved hero row ${delta < 0 ? 'up' : 'down'}`, 'Layout')
    }
  }

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (isSystemGraphLocation(window.location)||event.source !== iframeRef.current?.contentWindow) return
      const data = event.data
      if (!data || typeof data !== 'object') return

      if (data.type === 'os-deselect') {
        setContextMenu(null)
        setSelectedItems([])
        return
      }

      if (data.type === 'os-select' && typeof data.id === 'string') {
        setContextMenu(null)
        setHoverPreviewSite(null)
        const el: SelectedElement = {
          id: data.id,
          tag: String(data.tag || 'div'),
          label: getElementLabel(data.id),
          kind: data.kind === 'media' || data.kind === 'container' ? data.kind : 'text',
          text: String(data.text || ''),
          color: String(data.color || ''),
          backgroundColor: String(data.backgroundColor || ''),
          src: data.src ? String(data.src) : undefined,
          mediaKind: data.mediaKind === 'video' ? 'video' : data.mediaKind === 'image' ? 'image' : undefined,
        }
        if (data.shiftKey) {
          setSelectedItems(prev => {
            const exists = prev.some(item => item.id === el.id)
            if (exists) return data.keepFocus ? prev : prev.filter(item => item.id !== el.id)
            if (data.keepFocus && prev.length > 0) {
              return [el, ...prev]
            }
            return [...prev, el]
          })
        } else {
          setSelectedItems([el])
        }
        if (expanded) setExpanded(false)
        if (!data.keepFocus) {
          setMobilePanel('chat')
          requestAnimationFrame(() => input.current?.focus())
        }
        return
      }

      if (data.type === 'os-context-menu' && data.element && typeof data.element.id === 'string') {
        const raw = data.element
        const el: SelectedElement = {
          id: raw.id,
          tag: String(raw.tag || 'div'),
          label: getElementLabel(raw.id),
          kind: raw.kind === 'media' || raw.kind === 'container' ? raw.kind : 'text',
          text: String(raw.text || ''),
          color: String(raw.color || ''),
          backgroundColor: String(raw.backgroundColor || ''),
          src: raw.src ? String(raw.src) : undefined,
          mediaKind: raw.mediaKind === 'video' ? 'video' : raw.mediaKind === 'image' ? 'image' : undefined,
        }
        setSelectedItems([el])
        if (expanded) setExpanded(false)
        const rect = iframeRef.current?.getBoundingClientRect()
        setContextMenu({
          x: (rect?.left ?? 0) + Number(data.clientX || 0),
          y: (rect?.top ?? 0) + Number(data.clientY || 0),
          elementId: el.id,
        })
        return
      }

      if (data.type === 'os-context-menu-browse' && typeof data.id === 'string') {
        const el: SelectedElement = {
          id: data.id,
          tag: String(data.tag || 'div'),
          label: getElementLabel(data.id),
          kind: data.kind === 'media' || data.kind === 'container' ? data.kind : 'text',
          text: String(data.text || ''),
          color: '',
          backgroundColor: '',
          src: data.src ? String(data.src) : undefined,
          mediaKind: data.mediaKind === 'video' ? 'video' : data.mediaKind === 'image' ? 'image' : undefined,
        }
        setEditMode(true)
        setSelectedItems([el])
        if (expanded) setExpanded(false)
        const rect = iframeRef.current?.getBoundingClientRect()
        setContextMenu({
          x: (rect?.left ?? 0) + Number(data.clientX || 0),
          y: (rect?.top ?? 0) + Number(data.clientY || 0),
          elementId: el.id,
        })
        return
      }

      if (data.type === 'os-scroll-y' && typeof data.y === 'number') {
        lastScrollYRef.current = Math.max(0, Math.round(data.y))
        return
      }

      if (data.type === 'os-dirty-edit') {
        if (editModeRef.current) setEditDirty(true)
        return
      }

      if (data.type === 'os-update-text' && typeof data.id === 'string' && typeof data.text === 'string') {
        updateElementText(data.id, data.text)
        return
      }

      if (data.type === 'os-update-geometry' && typeof data.id === 'string') {
        const patch: Partial<ElementStyle> = {}
        if (typeof data.transform === 'string') patch.transform = data.transform
        if (typeof data.width === 'string') patch.width = data.width
        if (typeof data.height === 'string') patch.height = data.height
        if (Object.keys(patch).length > 0) {
          const actionLabel = data.mode === 'move' ? 'Moved' : 'Resized'
          updateElementStyle(data.id, patch, `${actionLabel} #${data.id}`)
        }
        return
      }

      if (data.type === 'os-navigate-page' && typeof data.pageId === 'string') {
        switchSitePage(data.pageId)
        return
      }

      if (data.type === 'os-navigate-page-slug' && typeof data.slug === 'string') {
        const currentSite = normalizeSite(siteRef.current)
        const target = (currentSite.pages ?? []).find(p => p.slug === data.slug)
        if (target) switchSitePage(target.id)
        return
      }

      if (data.type === 'os-navigate-section' && typeof data.sectionId === 'string') {
        const sectionAlias: Record<string, SectionId> = {
          top: 'hero',
          hero: 'hero',
          journeys: 'journeys',
          'trip-list': 'journeys',
          about: 'about',
          pricing: 'pricing',
          testimonials: 'testimonials',
          faq: 'faq',
        }
        const wanted = sectionAlias[data.sectionId] ?? (data.sectionId as SectionId)
        const currentSite = normalizeSite(siteRef.current)
        const targetPage = (currentSite.pages ?? []).find(p => p.sections.includes(wanted))
        if (targetPage) {
          switchSitePage(targetPage.id)
        }
        return
      }

      if (data.type === 'os-reorder-sections') {
        const currentSite = normalizeSite(siteRef.current)
        const page = getActivePage(currentSite)
        const active = page.sections
        const fromIndex = active.indexOf(data.fromId as SectionId)
        const toIndex = active.indexOf(data.toId as SectionId)
        if (fromIndex !== -1 && toIndex !== -1 && fromIndex !== toIndex) {
          const next = reorderArray(active, fromIndex, toIndex, data.position === 'after' ? 'after' : 'before')
          const nextPages = (currentSite.pages ?? []).map(p => (p.id === page.id ? { ...p, sections: next } : p))
          commitSite(
            { ...currentSite, pages: nextPages, sections: next },
            `Reordered sections: ${next.map(id => sectionLabels[id]).join(', ')}`,
            'Layout',
          )
        }
        return
      }

      if (data.type === 'os-reorder-cards') {
        const currentSite = siteRef.current
        const fromIndex = Number(data.fromIndex)
        const toIndex = Number(data.toIndex)
        if (fromIndex !== toIndex) {
          const next = reorderArray(currentSite.journeys, fromIndex, toIndex, data.position === 'after' ? 'after' : 'before')
          commitSite(
            { ...currentSite, journeys: next },
            `Reordered cards: ${next.map(t => t.name).join(', ')}`,
            'Layout',
          )
        }
        return
      }

      if (data.type === 'os-reorder-hero-rows') {
        const currentSite = siteRef.current
        const fromIndex = currentSite.heroOrder.indexOf(data.fromId as HeroBlockId)
        const toIndex = currentSite.heroOrder.indexOf(data.toId as HeroBlockId)
        if (fromIndex !== -1 && toIndex !== -1 && fromIndex !== toIndex) {
          const next = reorderArray(currentSite.heroOrder, fromIndex, toIndex, data.position === 'after' ? 'after' : 'before')
          commitSite(
            { ...currentSite, heroOrder: next },
            `Reordered hero rows`,
            'Layout',
            `Reordered hero rows: ${next.join(', ')}.`,
          )
        }
      }
    }

    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [expanded])

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      if(isSystemGraphLocation(window.location))return
      const msg = event.message || 'An unexpected runtime error occurred.'
      if (/websocket closed without opened|\[vite\] failed to connect/i.test(msg)) return
      addLog('error', 'Runtime', msg)
    }
    const onRejection = (event: PromiseRejectionEvent) => {
      if(isSystemGraphLocation(window.location))return
      const reason = event.reason instanceof Error ? event.reason.message : String(event.reason || 'Unhandled promise rejection.')
      if (/websocket closed without opened|\[vite\] failed to connect/i.test(reason)) return
      addLog('error', 'Runtime', reason)
    }
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    return () => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [])

  useEffect(() => {
    return () => {
      runTimersRef.current.forEach(id => window.clearTimeout(id))
      if (runIntervalRef.current) window.clearInterval(runIntervalRef.current)
    }
  }, [])

  useEffect(() => {
    const isRunning = Boolean(activeRun)
    const msgIncreased = messages.length > prevMsgCountRef.current
    const justStarted = isRunning && !prevRunningRef.current
    prevMsgCountRef.current = messages.length
    prevRunningRef.current = isRunning
    if ((msgIncreased || justStarted) && chat.current) {
      chat.current.scrollTop = chat.current.scrollHeight
    }
  }, [messages.length, activeRun, mobilePanel])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => {
      setNotice('')
      setNoticeUndoIndex(null)
    }, noticeUndoIndex !== null ? 6000 : 3500)
    return () => window.clearTimeout(timer)
  }, [notice, noticeUndoIndex])

  const imageUrls = useMemo(
    () => assets.map(file => new URL(`/${file.replace(/^\/+/, '')}`, window.location.origin).href),
    [assets],
  )
  const layoutKey = useMemo(() => responsiveKey(site), [versions, current])
  const [responsiveEvidence, setResponsiveEvidence] = useState<ResponsiveEvidence | null>(null)
  const [responsiveRecheck, setResponsiveRecheck] = useState(0)
  const responsiveEvidenceRef = useRef(responsiveEvidence)
  responsiveEvidenceRef.current = responsiveEvidence
  const layoutVerified = useMemo(() => validResponsiveEvidence(site, responsiveEvidence), [layoutKey, responsiveEvidence])
  const responsiveRepairLock=useRef(false)
  async function repairExactResponsiveLayout(){
    if(responsiveRepairLock.current||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||editModeRef.current||hoverPreviewSite)return
    const base=siteRef.current,project=activeProjectIdRef.current,revision=currentRef.current,ownerUser=auth.currentUser,owner=ownerUser?.uid??null,proof=responsiveEvidenceRef.current
    if(owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))||(!owner&&!guest)||!responsiveGeometryCandidates(base,proof).length){setNotice('No qualified exact layout repair for these diagnostics. No geometry changed.');return}
    const original=JSON.stringify(base),abort=new AbortController();responsiveRepairLock.current=true
    setNotice('Checking only the affected geometry against all required browser widths…')
    try{const result=await verifyGeometryRepair(base,imageUrls,proof,abort.signal)
      if(!result){setNotice('No candidate passed every rendered layout check. Original geometry retained.');return}
      if(activeProjectIdRef.current!==project||currentRef.current!==revision||JSON.stringify(siteRef.current)!==original||auth.currentUser!==ownerUser||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||editModeRef.current)return
      const old=buildDependencyMap(base),after=buildDependencyMap(result.site),oldIssues=new Set(Object.values(old.nodeMap).flatMap(n=>n.issues.map(i=>n.id+':'+i.id+':'+i.code)))
      if(Object.values(after.nodeMap).some(n=>n.issues.some(i=>!oldIssues.has(n.id+':'+i.id+':'+i.code)))){setNotice('Candidate introduced another dependency issue; original retained.');return}
      if(owner){if(!cloudHydratedRef.current||auth.currentUser?.uid!==owner)return;commitSite(result.site,'Repaired verified about-text layout','Layout','All required rendered widths passed. Owner draft sync remains separate.',RESPONSIVE_LEAF_ID)}
      else if(!commitVerifiedLocalRepair(base,result.site,'Repaired verified about-text layout',[RESPONSIVE_LEAF_ID],result.evidence))return
      setResponsiveEvidence(result.evidence)
    }finally{responsiveRepairLock.current=false}
  }

  useEffect(() => {
    if (!hasDraft || workspaceView !== 'builder' || routeLoading !== null) return
    const abort = new AbortController()
    const timer = window.setTimeout(() => {
      void verifyResponsiveSite(siteRef.current, imageUrls, abort.signal).then(result => {
        if (!abort.signal.aborted && result.key === responsiveKey(siteRef.current)) setResponsiveEvidence(result)
      })
    }, 180)
    return () => { window.clearTimeout(timer); abort.abort() }
  }, [layoutKey, hasDraft, workspaceView, routeLoading, imageUrls, responsiveRecheck])
  const checklistGraph = useMemo(()=>hasDraft?buildDependencyMap(site,accountDepContext,responsiveEvidence):undefined,[versions,current,hasDraft,accountDepContext,responsiveEvidence])
  const neoBindingKey=useMemo(()=>JSON.stringify(Object.values(checklistGraph?.nodeMap??{}).filter(n=>!n.accountRoute&&n.id!=='group-account').map(n=>n.id).sort()),[checklistGraph])
  const [neoBindings,setNeoBindings]=useState<{projectId:string;owner:string|null;ids:Record<string,string>}|null>(null)
  useEffect(()=>{let live=true;const project=activeProjectId,owner=authUser?.uid??null;if(!hasDraft||(auth.currentUser?.uid??null)!==owner)return;void(async()=>{try{const scope=await bindSiteNeoDagScope(site,project,current,owner),ids=Object.fromEntries(await Promise.all((JSON.parse(neoBindingKey) as string[]).map(async id=>[id,await neoIdForNode(scope,id)] as const)));if(live&&activeProjectIdRef.current===project&&(auth.currentUser?.uid??null)===owner)setNeoBindings({projectId:project,owner,ids})}catch{}})();return()=>{live=false}},[activeProjectId,authUser?.uid,hasDraft,neoBindingKey])
  const checklist = useMemo(()=>deriveProjectChecklist({
    projectId:activeProjectId,revision:current,site,version:versions[current],messages,
    graph:checklistGraph,running:Boolean(activeRun)||localBuildBusy,
    humanWork:{automaticRepairEnabled:guest&&!auth.currentUser||Boolean(authUser&&verifiedAccountReady&&cloudStatus==='synced'),automaticRepairBlocked:automaticRepairBlocked?.projectId===activeProjectId&&automaticRepairBlocked.revision===current?automaticRepairBlocked.ids:[],responsiveUnavailable:responsiveEvidence?.key===layoutKey&&responsiveEvidence.state==='unknown'},
  }),[activeProjectId,current,versions,messages,checklistGraph,Boolean(activeRun),localBuildBusy,guest,authUser,automaticRepairBlocked,layoutKey,responsiveEvidence])
  // Next-move pills operate in chat. Only an explicitly requested Map action
  // elsewhere may open Map Mode.
  function openNextAction(action:BuilderNextAction){
    if(activeRun||localBuildBusy||activeProjectIdRef.current!==checklist.projectId||currentRef.current!==checklist.revision||(auth.currentUser?.uid??null)!==(authUser?.uid??null))return
    const item=checklist.items.find(x=>x.key===action.item.key)
    if(!item)return
    if(item?.action?.kind==='message'){revealMapQuestion(item.action.index,item.action.questionIndex);return}
    if(item?.action?.kind==='composer'){setMobilePanel('chat');input.current?.focus();return}
    const nodeId=item.action?.kind==='map'?item.action.nodeId:item.action?.kind==='responsive'?RESPONSIVE_LEAF_ID:null
    if(!nodeId)return
    const base=siteRef.current,project=activeProjectIdRef.current,revision=currentRef.current
    const graph=buildDependencyMap(base,accountDepContext,responsiveEvidenceRef.current),node=graph.nodeMap[nodeId]
    if(!node||!node.issues.length){setNotice('That dependency changed. Current suggestions will refresh.');return}
    const currentMessages=localMessagesRef.current
    if(composerQuestionBlock(currentMessages)){revealMapQuestion(currentMessages.length-1);setNotice('Complete or cancel the required chat decision first.');return}
    const route=nextLeafAction(base,node,{local:guest&&!auth.currentUser,approved:base.sourceKind===GRAPH_RECIPE_VERSION&&currentMessages.some(m=>m.localBuildPlan&&m.localBuildReceipt)})
    {
      if(route.kind==='brand'){void openGuidedBrandKit();return}
      if(route.kind==='answer'){openMapOwnerInput(node.id);return}
      if(route.kind==='restore'||route.kind==='local'){
        void handleQuickFixFromLog({level:node.ownStatus==='error'?'error':'warning',depNodeId:node.id,source:'Dojo next action',message:node.issues[0].message,id:0,time:formatTime()},true)
        return
      }
      // Responsive verification is automatic. A measured failure or unavailable
      // receipt is reported in chat, not presented as a routine user action.
    }
    const details=node.issues.length?node.issues.map(i=>i.severity+': '+i.message).join(' '):'No current static issue is recorded for this node.'
    const reply='Dependency: '+node.label+' ['+node.id+']. '+details+' '+(route.kind==='responsive'?'Automatic browser verification has not cleared this exact issue. No corrective geometry is inferred.':route.detail)+' No website change has been made.'
    const existing=currentMessages.findIndex(m=>!m.prompt&&m.reply===reply)
    if(existing>=0){revealMapQuestion(existing);return}
    setMessages(prev=>{
      if(activeProjectIdRef.current!==project||currentRef.current!==revision||JSON.stringify(siteRef.current)!==JSON.stringify(base)||prev.some(m=>!m.prompt&&m.reply===reply))return prev
      return [...prev,{prompt:'',reply}]
    })
    revealMapQuestion(currentMessages.length)
  }
  useEffect(()=>{
    if(systemUser||(!guest||auth.currentUser)&&!(authUser&&verifiedAccountReady&&cloudHydratedRef.current&&cloudStatus==='synced'&&goalPassOwnerReady(auth.currentUser?.uid??null))||!hasDraft||workspaceView!=='builder'||routeLoading!==null||activeRun||localBuildBusy||localBuildLock.current||editMode||hoverPreviewSite||repairDraftRef.current)return
    const latest=messages.at(-1)
    if(latest?.prompt==='Undo last change'&&latest.versionIndex===current)return
    if(latest&&(latest.clarifyingQuestions?.length&&!latest.clarifySubmitted||latest.footerSocialRequest?.status==='pending'||latest.capabilityInstall?.status==='pending'||latest.capabilityRemove?.status==='pending'||latest.planReview?.status==='pending'||latest.localBuildPlan&&!latest.localBuildReceipt))return
    const base=siteRef.current,initial=buildDependencyMap(base)
    const signature=activeProjectId+':'+current+':'+Object.values(initial.nodeMap).filter(n=>n.issues.length).map(n=>n.id+':'+n.issues.map(i=>i.id+':'+i.code).join(',')).join('|')
    if(attemptedAutomaticRepairs.current.has(signature))return
    const ids=Object.values(initial.nodeMap).filter(n=>mapLeafAction(base,n,{local:true,approved:false})?.kind==='local').map(n=>n.id)
    if(!ids.length)return
    if(attemptedAutomaticRepairs.current.size>=1000){setAutomaticRepairBlocked({projectId:activeProjectId,revision:current,ids});return}
    attemptedAutomaticRepairs.current.add(signature)
    void executeSiteNeoDag('repair',{source:'automatic',text:'Automatic exact dependency repair',nodeIds:ids})
  },[activeProjectId,current,hasDraft,workspaceView,routeLoading,activeRun,localBuildBusy,editMode,hoverPreviewSite,messages,cloudStatus,authUser?.uid,verifiedAccountReady,systemUser])
  useEffect(()=>{
    if(!hasDraft){
      setLogs(prev=>prev.filter(l=>l.source!=='Dependency validation'))
      return
    }
    const currentGraph=buildDependencyMap(site)
    const staticRows=Object.values(currentGraph.nodeMap).filter(n=>n.id!==RESPONSIVE_LEAF_ID&&!n.accountRoute).flatMap(n=>n.issues.map(issue=>({level:issue.severity,depNodeId:n.id,message:issue.message})))
    setLogs(prev=>{
      const rest=prev.filter(l=>l.source!=='Dependency validation')
      const added=staticRows.filter(row=>!rest.some(l=>l.depNodeId===row.depNodeId&&l.level===row.level)).map(row=>({...row,source:'Dependency validation',id:nextLogId.current++,time:formatTime()}))
      return [...added,...rest].slice(0,100)
    })
  },[activeProjectId,current,hasDraft])
  const [localMotionPreview,setLocalMotionPreview]=useState<{projectId:string;version:number;site:string;capabilities:string[]}|null>(null)
  const motionActive=Boolean(localMotionPreview&&localMotionPreview.projectId===activeProjectId&&localMotionPreview.version===current&&localMotionPreview.site===JSON.stringify(site)&&!hoverPreviewSite&&!editMode)
  useEffect(()=>{if(!motionActive||!localMotionPreview)return;let active=true;const check=()=>void verifyOwnerLocalSession({projectId:localMotionPreview.projectId,version:localMotionPreview.version,serializedSite:localMotionPreview.site}).then(ok=>{if(active&&!ok)setLocalMotionPreview(null)});const timer=window.setInterval(check,5000);window.addEventListener('focus',check);return()=>{active=false;window.clearInterval(timer);window.removeEventListener('focus',check)}},[motionActive,localMotionPreview])
  const previewSite = hoverPreviewSite ?? site
  const renderedPreview=useRef<{html:string;project:string;revision:number;images:typeof imageUrls}|null>(null)
  const previewSrcDoc = useMemo(()=>{
    const prior=renderedPreview.current
    if(hasDraft&&editMode&&!hoverPreviewSite&&liveManualPreviewSite.current===rawSite&&prior?.project===activeProjectId&&prior.revision===revision&&prior.images===imageUrls)return prior.html
    const html=hasDraft?documentFor(previewSite,imageUrls,{
      editMode:editModeRef.current,
      selectedIds:selectedItemsRef.current.map(item=>item.id),
      abSpotlightIds:[],
      initialScrollY:lastScrollYRef.current,
      localMotionPreview:motionActive&&localMotionPreview?.capabilities.includes(MOTION),
      localPeelPreview:motionActive&&localMotionPreview?.capabilities.includes(PEEL),
    }):''
    renderedPreview.current={html,project:activeProjectId,revision,images:imageUrls}
    return html
  },[hasDraft,previewSite,imageUrls,motionActive,localMotionPreview?.capabilities,editMode,hoverPreviewSite,activeProjectId,revision,rawSite])


  function toggleEditMode() {
    if (siteRef.current.buildPhase === 'awaiting-clarification') return
    if (editMode) {
      liveManualPreviewSite.current=null
      setEditMode(false)
      setSelectedItems([])
      if (editDirty) {
        const versionNumber = current + 1
        const message = `Saved changes (V${versionNumber}).`
        setEditDirty(false)
        setWavePulse(p => p + 1)
        setNotice(message)
        addLog('info', 'Editor', message)
      }
      return
    }
    setEditDirty(false)
    setEditMode(true)
    setNotice('Edit mode on — click to select, Shift+click to add multiple, or drag to reorder.')
    addLog('info', 'Editor', 'Enabled canvas edit mode (drag, select & Shift+click).')
  }

  function handleGenerateLogoPair(request: LogoPairRequest) {
    setLogoStudioOpen(false)
    setSelectedItems([])
    setWavePulse(p => p + 1)
    setMessages(prev => [
      ...prev,
      {
        prompt: `Create 2 A/B logos for “${request.text}”`,
        reply: 'Here are 2 logo options to test — click Use A or Use B to apply one to your header and footer, or hit Next 2 for another pair.',
        logoTest: { request, batch: 0 },
        followUps: getFollowUpsForLogoTest(),
      },
    ])
    setMobilePanel('chat')
    addLog('info', 'Logo', `Generated A/B logo concepts for ${request.text}.`)
  }

  function handleChooseLogo(msgIndex: number, choice: 'A' | 'B', spec: CustomLogoSpec) {
    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex && m.logoTest
          ? { ...m, logoTest: { ...m.logoTest, selected: choice } }
          : m,
      ),
    )
    const currentSite = siteRef.current
    const nextLogoSite: Site = {
      ...currentSite,
      logo: spec,
      textOverrides: { ...currentSite.textOverrides, brand: spec.text, 'footer-brand': spec.text },
    }
    commitSite(
      nextLogoSite,
      `Applied logo ${choice}: ${spec.name}`,
      'Logo',
      `Applied option ${choice} (${spec.name}) for ${spec.text}.`,
    )
    triggerAbSpotlight(`Logo ${choice}: ${spec.name}`, currentSite, nextLogoSite)
    setMessages(prev => [
      ...prev,
      {
        prompt: `Use logo ${choice} (${spec.name})`,
        reply: `Applied ${spec.name} to your header and footer. You can still switch options above or roll back anytime in History.`,
        followUps: getFollowUpsForLogoChoice(spec.accent),
      },
    ])
  }

  function handleNextLogoPair(msgIndex: number) {
    setWavePulse(p => p + 1)
    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex && m.logoTest
          ? { ...m, logoTest: { ...m.logoTest, batch: m.logoTest.batch + 1, selected: undefined } }
          : m,
      ),
    )
  }

  function handleUploadCustomLogo(file: File) {
    if (!file.type.startsWith('image/') && !/\.svg$/i.test(file.name)) {
      setNotice('Upload a PNG, JPG, WebP, or SVG logo file.')
      addLog('warning', 'Logo', `Unsupported logo file: ${file.name}.`)
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const src = String(reader.result)
      const currentSite = siteRef.current
      commitSite(
        {
          ...currentSite,
          logo: { kind: 'upload', src, fileName: file.name, text: currentSite.textOverrides.brand || 'NORTHLINE' },
        },
        `Uploaded logo (${file.name})`,
        'Logo',
        `Replaced brand logo with ${file.name}.`,
      )
      setLogoStudioOpen(false)
      setMessages(prev => [
        ...prev,
        {
          prompt: `Upload custom logo: ${file.name}`,
          reply: `Placed ${file.name} in both the header and footer.`,
          followUps: getFollowUpsForLogoUpload(),
        },
      ])
    }
    reader.onerror = () => addLog('error', 'Logo', `Could not read ${file.name}.`)
    reader.readAsDataURL(file)
  }

  function handleResetLogo() {
    const currentSite = siteRef.current
    commitSite({ ...currentSite, logo: null }, 'Reset brand logo', 'Logo', 'Restored default Northline mark.')
    setNotice('Restored default brand logo.')
  }

  function triggerAbSpotlight(label: string, baseSite: Site, nextSite: Site) {
    const ids = diffSiteChangedTargets(baseSite, nextSite)
    if (abSpotlightTimerRef.current) window.clearTimeout(abSpotlightTimerRef.current)
    setAbClickSpotlight({ label, ids })
    if (ids.length > 0) {
      const waveKey = ++waveSeqRef.current
      pendingWaveRef.current = {
        ids,
        accent: nextSite.accent || '#e6f66a',
        key: waveKey,
        at: Date.now(),
      }
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'os-play-wave', ids, accent: nextSite.accent || '#e6f66a', key: waveKey },
        '*',
      )
    }
    abSpotlightTimerRef.current = window.setTimeout(() => {
      setAbClickSpotlight(null)
      abSpotlightTimerRef.current = null
    }, 2600)
  }

  async function startGraphPair(text:string,items:SelectedElement[],fromComposer:boolean,submittedPrompt=text){
    const user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,base=siteRef.current,basis=JSON.stringify(base)
    if(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||!goalPassOwnerReady(owner)||repairDraftRef.current||pendingAttachment){setNotice('Finish the current input or verify the current owner workspace before comparing. Your draft is unchanged.');return}
    let decision:GraphPairDecision;try{decision=planGraphPair(base,items)}catch{decision={reason:'The current rendered element graph could not be inspected. Open a normal draft page first.'}}
    if(!decision.plan){setMessages(prev=>[...prev,{prompt:text,reply:decision.reason+' Your draft is unchanged.'}]);if(fromComposer)setPrompt('');setMobilePanel('chat');return}
    const plan=decision.plan,abort=new AbortController(),startedAt=performance.now(),steps:TodoStepItem[]=[{label:'Resolve one exact A/B graph scope',status:'done'},{label:'Neo checks both alternatives',status:'in_progress'}]
    const onHide=()=>{if(document.visibilityState!=='visible')abort.abort()};document.addEventListener('visibilitychange',onHide)
    const currentScope=()=>auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version&&JSON.stringify(siteRef.current)===basis&&goalPassOwnerReady(owner)
    graphPairPreviewEpoch.current++;setHoverPreviewSite(null);localBuildLock.current=true;setLocalBuildBusy(true);setMobilePanel('chat');setNotice('Dojo is building two local graph alternatives…')
    activeAbortRef.current=abort;activeRunMetaRef.current={prompt:text,startedAt,retryBaseVersion:version,steps};setActiveRun({prompt:text,run:{phaseLabel:'Verifying both exact alternatives…',elapsedMs:0,startedAt,running:true,steps,thoughts:[]}})
    try{
      const pair=await runGraphPair(base,plan,project,version,owner,abort.signal);
      if(abort.signal.aborted||!currentScope())return
      if(!await verifyGraphPair(base,pair.receipt,pair.a,pair.b,project,version,owner))throw Error('The two exact alternatives could not be independently rechecked. No draft revision changed.')
      if(abort.signal.aborted||!currentScope())return
      setEditMode(false);setEditDirty(false);setSelectedItems([]);setToolsOpen(false);setHoverPreviewSite(pair.a.site)
      if(fromComposer)setPrompt(previous=>previous.trim()===submittedPrompt?'':previous)
      setGraphPairFocus({project,version,index:localMessagesRef.current.length,choice:'A'})
      setMessages(prev=>[...prev,{prompt:text,reply:'Two verified '+plan.scope.sectionLabel+' alternatives are ready. Compare A and B, then choose Use to save one. No draft revision has changed. The alternatives are scoped local graph edits, not generated images or a learned model output.',versionIndex:version,localGraphPair:pair.receipt,abChoices:{kind:'local-edit',selected:'A',scope:plan.scope,a:pair.a,b:pair.b}}])
    }catch(e){if(currentScope()&&!abort.signal.aborted)setNotice(e instanceof Error?e.message:'The exact A/B graph could not be verified. Your draft is unchanged.')}
    finally{if(activeAbortRef.current===abort){activeAbortRef.current=null;activeRunMetaRef.current=null;setActiveRun(null)}document.removeEventListener('visibilitychange',onHide);localBuildLock.current=false;setLocalBuildBusy(false)}
  }
  function previewGraphPair(i:number,choice:'A'|'B'|null){
    const epoch=++graphPairPreviewEpoch.current,msg=localMessagesRef.current[i],pair=msg?.abChoices,receipt=msg?.localGraphPair,user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,base=siteRef.current,basis=JSON.stringify(base)
    if(!choice){setHoverPreviewSite(null);return}
    if(!pair||pair.kind!=='local-edit'||pair.locked||msg.versionIndex!==version||!receipt||!goalPassOwnerReady(owner)||activeRunMetaRef.current||localBuildLock.current)return
    void verifyGraphPair(base,receipt,pair.a,pair.b,project,version,owner).then(ok=>{if(!ok||epoch!==graphPairPreviewEpoch.current||auth.currentUser!==user||project!==activeProjectIdRef.current||version!==currentRef.current||JSON.stringify(siteRef.current)!==basis||localMessagesRef.current[i]?.abChoices?.locked)return;setGraphPairFocus({project,version,index:i,choice});setHoverPreviewSite(choice==='A'?pair.a.site:pair.b.site);setMobilePanel('preview')})
  }
  function cancelGraphPair(i:number){const msg=localMessagesRef.current[i];if(msg?.abChoices?.kind!=='local-edit'||msg.abChoices.locked||activeRunMetaRef.current||localBuildLock.current)return;graphPairPreviewEpoch.current++;setHoverPreviewSite(null);setMessages(prev=>prev.map((m,index)=>index===i&&m.abChoices?{...m,abChoices:{...m.abChoices,locked:true,cancelled:true}}:m));setNotice('Comparison closed. Your draft is unchanged.')}
  async function chooseGraphPair(i:number,choice:'A'|'B'){
    const msg=localMessagesRef.current[i],pair=msg?.abChoices,receipt=msg?.localGraphPair,user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,base=siteRef.current,basis=JSON.stringify(base)
    graphPairPreviewEpoch.current++;setHoverPreviewSite(null)
    if(!pair||pair.kind!=='local-edit'||pair.locked||!receipt||msg.versionIndex!==version||!goalPassOwnerReady(owner)||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current){setNotice('This comparison no longer belongs to the exact active draft. Nothing changed.');return}
    localBuildLock.current=true;setLocalBuildBusy(true)
    try{if(!await verifyGraphPair(base,receipt,pair.a,pair.b,project,version,owner)||auth.currentUser!==user||project!==activeProjectIdRef.current||version!==currentRef.current||JSON.stringify(siteRef.current)!==basis||!goalPassOwnerReady(owner)||localMessagesRef.current[i]?.abChoices?.locked)throw Error('The exact candidate or draft revision changed. Nothing was applied.')
      const chosen=choice==='A'?pair.a:pair.b;commitSite(chosen.site,'Verified A/B option '+choice,'Dojo / Neo','The selected candidate was independently checked; unrelated graph leaves unchanged.');setNoticeUndoIndex(version);setSelectedItems([]);setEditMode(false);setEditDirty(false);setMobilePanel('preview')
      setMessages(prev=>prev.map((m,index)=>index===i&&m.abChoices?{...m,versionIndex:currentRef.current,abChoices:{...m.abChoices,selected:choice,locked:true}}:m))
      setNotice('Saved verified option '+choice+'. You can undo it.')
    }catch(e){setNotice(e instanceof Error?e.message:'The exact pair could not be verified. Nothing changed.')}
    finally{localBuildLock.current=false;setLocalBuildBusy(false)}
  }

  function handleChooseAB(msgIndex: number, choice: 'A' | 'B') {
    const msg = messages[msgIndex]
    if (!msg?.abChoices) return
    if(msg.abChoices.kind==='local-edit'){void chooseGraphPair(msgIndex,choice);return}
    const chosen = choice === 'A' ? msg.abChoices.a : msg.abChoices.b
    const other = choice === 'A' ? msg.abChoices.b : msg.abChoices.a
    const baseForDiff = msg.abChoices.selected === choice ? other.site : siteRef.current
    setHoverPreviewSite(null)

    // First-draft local A/B is a design choice, not the historical remote
    // homepage expansion path. Exact current scope is required before saving.
    if(msg.abChoices.kind==='local-preview'){
      const receipt=msg.localPreviewExecution
      const stable=(candidate:Site)=>{const {activePageId,sections,...content}=candidate;return canonicalJson(content)}
      if(msg.abChoices.locked||!receipt||receipt.projectId!==activeProjectIdRef.current||msg.versionIndex!==currentRef.current||
        activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||(auth.currentUser?.uid??null)!==(authUser?.uid??null)||(authUser!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))||
        stable(siteRef.current)!==stable(msg.abChoices.a.site)||!verifySavedPreviewPair(msg.prompt,msg.abChoices.a.site,msg.abChoices.b.site)){setNotice('This design choice belongs to an older draft. Your current edits were preserved.');return}
      if(choice!=='A')commitSite(chosen.site,`Selected draft ${choice}: ${chosen.title}`,'Dojo / Neo','Selected the independently checked visual composition.')
      setMessages(prev=>prev.map((m,idx)=>idx===msgIndex&&m.abChoices?{...m,abChoices:{...m.abChoices,selected:choice,locked:true},versionIndex:currentRef.current}:m))
      const needsQuestions=detectCategory(advisoryPromptFor(msg.prompt))!=='unspecified'
      setMobilePanel(needsQuestions?'chat':'preview')
      if(requestedHeroTraceInBrief(msg.prompt)){
        const base=siteRef.current,project=activeProjectIdRef.current,version=currentRef.current,user=auth.currentUser,owner=user?.uid??null,target=base.pages?.find(p=>p.sections.includes('hero')),basis=canonicalJson(base)
        if(target){
         localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Applying the requested verified Neo technique…')
         const currentScope=()=>auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version&&canonicalJson(siteRef.current)===basis
         void(async()=>{try{
          const scope=await techniqueScope(owner,project),result=await applyVerifiedHeroTrace(base,target.id,scope)
          if(currentScope()){commitSite(result.site,'Applied requested original hero trace','Dojo / Neo','Verified original numeric technique rendered after exact A/B choice.','leaf-neo-hero-trace');setMessages(prev=>[...prev,{prompt:'',reply:result.reused?'The retained original hero-trace recipe has been applied to your selected composition without recomputing it.':'The requested original hero trace has been applied to your selected composition. Its verified Neo recipe is retained.',versionIndex:currentRef.current,tutorialStudy:{reference:'OurStudio original',logicalInstanceId:result.jobId,graph:result.graph.map(n=>({...n,state:'verified' as const}))}}])}
         }catch(e){if(currentScope())setMessages(prev=>[...prev,{prompt:'',reply:e instanceof Error?e.message:'Requested Neo technique dependency unavailable. Your selected draft was preserved.'}])}
         finally{localBuildLock.current=false;setLocalBuildBusy(false)}})();return
        }
      }
      if(needsQuestions){setDrawerOpen(false);setDrawerView('logs');runPlanFlow('auto','new-site',msg.prompt)}
      else {
        // For untyped briefs retain the exact current requirement pills.
        // A direction choice alone must not start a different text edit.
        setMobilePanel('chat');setNotice('Direction selected. Review the remaining exact required details in chat.')
      }
      return
    }

    // Phase B: Choosing A or B on an unlocked Homepage A/B card triggers full graph expansion
    if (msg.abChoices.kind === 'homepage' && !msg.abChoices.locked && msg.abChoices.plan) {
      const lockedPlan = { ...msg.abChoices.plan, chosenHomepage: choice }
      const baseHomeSite: Site = {
        ...chosen.site,
        buildPhase: 'compiled',
        buildPlan: lockedPlan,
      }
      setMessages(prev =>
        prev.map((m, idx) =>
          idx === msgIndex && m.abChoices
            ? { ...m, abChoices: { ...m.abChoices, selected: choice, locked: true, plan: lockedPlan } }
            : m,
        ),
      )
      commitSite(baseHomeSite, `Locked Homepage ${choice}: ${chosen.title}`, 'Homepage A/B', `Selected option ${choice} (${chosen.title}) — building remaining top-level pages and module graphs.`)
      triggerAbSpotlight(`Homepage ${choice}: ${chosen.title}`, baseForDiff, baseHomeSite)

      const startedAt = performance.now()
      let stepStartedAt = startedAt
      const retryBaseVersion=currentRef.current
      const expandAbort = new AbortController()
      activeAbortRef.current?.abort()
      activeAbortRef.current = expandAbort
      const expandSteps: TodoStepItem[] = [
        { label: `Locked Homepage ${choice} (${chosen.title})`, status: 'done' },
        { label: 'Generating top-level module blueprints', status: 'in_progress', detail: 'Calling architect to craft domain-specific modules.' },
        { label: 'Attaching data, views & runtime hooks', status: 'pending' },
        { label: 'Compiling full dependency map', status: 'pending' },
      ]
      activeRunMetaRef.current = {
        prompt: `Build remaining pages for ${lockedPlan.brandName}`,
        target: `Based on Homepage ${choice}`,
        startedAt,
        retryBaseVersion,
        retryAction: { kind: 'expand-graph', msgIndex, choice },
        steps: expandSteps,
      }
      setActiveRun({
        prompt: `Build remaining pages for ${lockedPlan.brandName}`,
        target: `Based on Homepage ${choice}`,
        run: {
          phaseLabel: 'Expanding module dependency graphs…',
          elapsedMs: 0,
          startedAt,
          running: true,
          steps: expandSteps.map(s => ({ ...s })),
          thoughts: [
            `Keeping ${chosen.title} palette (${baseHomeSite.accent}) consistent across every attached module.`,
            'Building only the pages and capabilities required by your prompt and answers.',
          ],
        },
      })
      const pushExpandState = (phaseLabel: string, steps: TodoStepItem[]) => {
        setActiveRun(prev =>
          prev ? { ...prev, run: { ...prev.run, phaseLabel, steps: steps.map(s => ({ ...s })) } } : prev,
        )
      }

      void (async () => {
        let activeIdx = 1
        try {
          const expanded = await requestAiExpandGraph({
            originalPrompt: lockedPlan.originalPrompt,
            archetype: lockedPlan.archetype,
            brandName: lockedPlan.brandName,
            chosenLabel: chosen.title,
            chosenAccent: baseHomeSite.accent,
            answeredAssumptions: lockedPlan.answers,
            signal: expandAbort.signal,
          })
          expandSteps[1] = {
            ...expandSteps[1],
            status: 'done',
            durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
            detail: `Planned ${expanded.modules.length} module blueprint${expanded.modules.length === 1 ? '' : 's'}.`,
          }
          activeIdx = 2
          stepStartedAt = performance.now()
          expandSteps[2] = { ...expandSteps[2], status: 'in_progress' }
          pushExpandState('Attaching modules & hooks…', expandSteps)

          let workingSite: Site = { ...baseHomeSite, modules: [] }
          const builtNames: string[] = []
          for (const bp of expanded.modules) {
            const mod = await convertBlueprintToModule(bp)
            workingSite = attachModuleToSite(workingSite, mod)
            builtNames.push(`${mod.name} (${countModuleDependencies(mod)} deps)`)
          }
          workingSite = {
            ...workingSite,
            activePageId: 'home',
            sections: workingSite.pages?.find(p => p.id === 'home')?.sections ?? ['hero'],
            buildPhase: 'compiled',
          }
          expandSteps[2] = {
            ...expandSteps[2],
            status: 'done',
            durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
            detail: builtNames.length ? builtNames.join(', ') : 'No extra modules attached.',
          }
          activeIdx = 3
          stepStartedAt = performance.now()
          expandSteps[3] = { ...expandSteps[3], status: 'in_progress' }
          pushExpandState('Compiling dependency map…', expandSteps)

          const compileReport = autoCompileSite(workingSite)
          expandSteps[3] = {
            ...expandSteps[3],
            status: 'done',
            durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
            detail: `${compileReport.compiled.errorCount} errors, ${compileReport.fixesApplied.length} auto-fix${compileReport.fixesApplied.length === 1 ? '' : 'es'}.`,
          }
          const durationMs = Math.max(0, Math.round(performance.now() - startedAt))
          const committedVersionIndex = versionsRef.current.length
          commitSite(
            compileReport.site,
            `Built ${builtNames.length} module${builtNames.length === 1 ? '' : 's'}`,
            'Graph Compiler',
            `Expanded full graph: ${builtNames.join(', ')}.`,
            'site-root',
          )
          setActiveRun(null)
          const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
          setMessages(prev => [
            ...prev,
            {
              prompt: `Expand graph for Option ${choice}: ${chosen.title}`,
              reply: `${expanded.reply}${builtNames.length ? ` Added ${builtNames.join(', ')}.` : ''}`,
              siteSnapshot: compileReport.site,
              versionIndex: committedVersionIndex,
              processingElapsedMs:measuredElapsedMs,
              todo: {
                steps: expandSteps.map(s => s.label),
                stepItems: expandSteps.map(s => ({ ...s })),
                thoughts: [
                  'Every module owns its complete nested dependency graph and can be removed cleanly with one command.',
                ],
                durationMs,
              },
            },
          ])
        } catch (error) {
          if (expandAbort.signal.aborted) return
          const errMsg = error instanceof Error ? error.message : 'Unable to expand module graph.'
          const durationMs = Math.max(0, Math.round(performance.now() - startedAt))
          expandSteps[activeIdx] = {
            ...expandSteps[activeIdx],
            status: 'failed',
            durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
            error: errMsg,
          }
          addLog('error', 'Graph Compiler', errMsg)
          setNotice(errMsg)
          setActiveRun(null)
          const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
          setMessages(prev => [
            ...prev,
            {
              prompt: `Expand graph for Option ${choice}`,
              reply: errMsg,
              retryBaseVersion,
              processingElapsedMs:measuredElapsedMs,
              todo: {
                steps: expandSteps.map(s => s.label),
                stepItems: expandSteps.map(s => ({ ...s })),
                thoughts: ['Graph expansion paused before committing incomplete modules. Click Retry to run it again.'],
                durationMs,
                failed: true,
                retryAction: { kind: 'expand-graph', msgIndex, choice },
              },
            },
          ])
        } finally {
          if (activeAbortRef.current === expandAbort) activeAbortRef.current = null
          activeRunMetaRef.current = null
        }
      })()
      return
    }

    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex && m.abChoices ? { ...m, abChoices: { ...m.abChoices, selected: choice } } : m,
      ),
    )
    if (msg.abChoices.selected !== choice) {
      commitSite(chosen.site, `Option ${choice}: ${chosen.title}`, 'A/B Test', `Switched to option ${choice} (${chosen.title}).`)
    }
    triggerAbSpotlight(`Option ${choice}: ${chosen.title}`, baseForDiff, chosen.site)
  }

  function handleFollowUp(option: FollowUpOption) {
    setHoverPreviewSite(null)
    if (option.action === 'open-logo' || option.action === 'upload-logo') {
      setBrandingTab('logo')
      setLogoStudioOpen(true)
      setSelectedItems([])
      setMobilePanel('chat')
      setNotice('Opened Brand Kit — design a vector SVG logo or adjust site styles.')
      window.setTimeout(() => {
        if (chat.current) chat.current.scrollTop = chat.current.scrollHeight
      }, 40)
      return
    }
    const promptText = option.prompt?.trim() || option.label?.trim()
    if (!promptText) return
    setLogoStudioOpen(false)

    setMobilePanel('chat')
    runPrompt(promptText, [])
  }

  function startAiImageTurn(imagePrompt: string, targetId: string, targetLabel: string, batch = 0, existingIndex?: number) {
    if(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current){setNotice('Wait for the current request to finish.');return}
    const turn={projectId:activeProjectIdRef.current,owner:auth.currentUser?.uid??null,revision:currentRef.current}
    mediaTurnRef.current=turn;setMediaTurn(turn)
    const currentTurn=()=>mediaTurnRef.current===turn&&activeProjectIdRef.current===turn.projectId&&currentRef.current===turn.revision&&(auth.currentUser?.uid??null)===turn.owner
    const aspectRatio: '16:9' | '4:3' | '1:1' = targetId === 'hero-img' ? '16:9' : '4:3'
    const baseSnapshot = siteRef.current
    const baseVersionIdx = current

    let targetIndex = existingIndex
    if (targetIndex === undefined) {
      targetIndex = messages.length
      setMessages(prev => [
        ...prev,
        {
          prompt: imagePrompt,
          reply: `Checking whether image generation is available for ${targetLabel}. No image has been generated yet.`,
          target: targetLabel,
          siteSnapshot: baseSnapshot,
          versionIndex: baseVersionIdx,
          imageTest: {
            targetId,
            targetLabel,
            prompt: imagePrompt,
            aspectRatio,
            batch,
            loading: true,
          },
        },
      ])
    } else {
      setMessages(prev =>
        prev.map((m, idx) =>
          idx === targetIndex && m.imageTest
            ? {
                ...m,
                imageTest: { ...m.imageTest, batch, loading: true, error: undefined, selected: undefined },
              }
            : m,
        ),
      )
    }

    const msgIdx = targetIndex
    void requestAiImages({ prompt: imagePrompt, aspectRatio, batch })
      .then(result => {
        if(!currentTurn())return
        setMessages(prev =>
          prev.map((m, idx) =>
            idx === msgIdx && m.imageTest
              ? {
                  ...m,
                  imageTest: {
                    ...m.imageTest,
                    loading: false,
                    error: undefined,
                    a: result.a,
                    b: result.b,
                  },
                }
              : m,
          ),
        )
        addLog('info', 'AI Images', `Generated A/B images for ${targetLabel} (batch ${batch + 1}).`)
      })
      .catch(err => {
        if(!currentTurn())return
        const message = err instanceof Error ? err.message : 'Unable to generate AI images.'
        setMessages(prev =>
          prev.map((m, idx) =>
            idx === msgIdx && m.imageTest
              ? { ...m, imageTest: { ...m.imageTest, loading: false, error: message } }
              : m,
          ),
        )
        addLog('warning', 'AI Images', message)
      }).finally(()=>{if(mediaTurnRef.current===turn){mediaTurnRef.current=null;setMediaTurn(null)}})
  }

  function handleChooseAiImage(msgIndex: number, choice: 'A' | 'B', option: AiImageOption) {
    const msg = messages[msgIndex]
    if (!msg?.imageTest) return
    const { targetId, targetLabel } = msg.imageTest
    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex && m.imageTest ? { ...m, imageTest: { ...m.imageTest, selected: choice } } : m,
      ),
    )
    const currentSite = siteRef.current
    const nextImgSite: Site = {
      ...currentSite,
      mediaOverrides: {
        ...currentSite.mediaOverrides,
        [targetId]: { src: option.src, kind: 'image' },
      },
    }
    commitSite(nextImgSite, `Applied AI image ${choice} on ${targetLabel}`, 'AI Images')
    triggerAbSpotlight(`Image ${choice} on ${targetLabel}`, currentSite, nextImgSite)
  }

  function handleSwitchToCuratedVisual(msgIndex: number) {
    const msg = messages[msgIndex]
    if (!msg?.imageTest) return
    const { targetId, targetLabel } = msg.imageTest
    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex
          ? {
              ...m,
              reply: `Switched to curated studio visuals for ${targetLabel}. Click an option to apply it or hit Show more.`,
              imageTest: undefined,
              visualTest: { targetId, targetLabel, batch: 0 },
            }
          : m,
      ),
    )
  }

  function handleChooseVisualPreset(msgIndex: number, choice: 'A' | 'B', preset: VisualPreset) {
    const msg = messages[msgIndex]
    if (!msg?.visualTest) return
    const { targetId } = msg.visualTest
    const src = imageUrls[preset.assetIndex] ?? imageUrls[0]
    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex && m.visualTest ? { ...m, visualTest: { ...m.visualTest, selected: choice } } : m,
      ),
    )
    const currentSite = siteRef.current
    const nextVisualSite: Site = {
      ...currentSite,
      mediaOverrides: {
        ...currentSite.mediaOverrides,
        [targetId]: { src, kind: 'image' },
      },
      styles: {
        ...currentSite.styles,
        [targetId]: {
          ...(currentSite.styles[targetId] ?? {}),
          filter: preset.filter,
          objectFit: preset.objectFit,
        },
      },
    }
    commitSite(nextVisualSite, `Applied visual ${choice}: ${preset.title}`, 'Visuals')
    triggerAbSpotlight(`Visual ${choice}: ${preset.title}`, currentSite, nextVisualSite)
  }

  function handleAnswerClarifyingQuestion(msgIndex: number, qIndex: number, answer: string, isCustom = false) {
    const cleaned = answer.trim()
    if (!cleaned) return
    setMessages(prev =>
      prev.map((m, idx) => {
        if (idx !== msgIndex || !m.clarifyingQuestions) return m.localBuildPlan && !m.localBuildReceipt ? { ...m, localBuildPlan: undefined } : m
        return {
          ...m,
          clarifyingQuestions: m.clarifyingQuestions.map((q, qi) =>
            qi === qIndex ? { ...q, answered: cleaned, isCustom } : q,
          ),
        }
      }),
    )
  }

  function handleSubmitClarifyingQuestions(msgIndex: number) {
    const msg = messages[msgIndex]
    const questions = msg?.clarifyingQuestions
    if (!msg || !questions || !questions.length || activeRun) return
    if (!questions.every(q => Boolean(q.answered?.trim()))) {
      setNotice('Please answer every question before generating the plan.')
      return
    }
    if(msg.repairQuestion?.nodeId===BRAND_KIT_LEAF){void openGuidedBrandKit(msgIndex);return}
    if(msg.repairQuestion){
      const base=siteRef.current,binding=msg.repairQuestion
      const resolved=resolveRepairQuestion(base,activeProjectIdRef.current,currentRef.current,binding)
      if(!resolved){setNotice('This dependency changed. Open the current fix again.');return}
      const answer=questions[0].answered!.trim()
      const isSocial=resolved.node.issues.every(i=>i.code==='SOCIAL_URL_REQUIRED')
      const rejectSocial=()=>{setMessages(prev=>prev.map((m,i)=>i===msgIndex?{...m,clarifySubmitted:false,clarifyingQuestions:m.clarifyingQuestions?.map(q=>({...q,answered:undefined,isCustom:false,detail:'Enter the correct HTTPS profile URL for this platform. No incorrect URL has been applied.'}))}:m));setNotice('Enter the correct HTTPS profile URL for this platform. The question remains open.')}
      if(!validRepairAnswer(answer)){if(isSocial)rejectSocial();else setNotice('Provide the exact required value; an unknown or skipped answer cannot satisfy this dependency.');return}
      const candidate=applyRepairAnswer(base,activeProjectIdRef.current,currentRef.current,binding,answer)
      if(!candidate){
        if(isSocial)rejectSocial();else setNotice('Provide the exact required value. The question remains open.');return
      }
      if(candidate&&!commitVerifiedLocalRepair(base,candidate,'Applied exact owner answer',[binding.nodeId]))return
      setMessages(prev=>prev.map((m,i)=>i===msgIndex?{...m,clarifySubmitted:true,reply:candidate?'Exact owner answer applied and the local leaf rechecked.':'Your answer is recorded. This dependency still needs a qualified operation; no site change was made.'}:m))
      return
    }
    const answers = questions.map(q => ({ question: q.question, answer: q.answered!.trim() }))
    setMessages(prev =>
      prev.map((m, idx) => (idx === msgIndex ? { ...m, clarifySubmitted: true } : m)),
    )

    if (msg.clarifyAction) {
      runPlanFlow(
        'review',
        msg.clarifyAction.kind,
        msg.clarifyAction.originalPrompt,
        msg.clarifyAction.targetModuleType,
        Array.from(new Map([...(msg.clarifyAction.priorAnswers ?? []), ...answers].map(a => [a.question, a])).values()),
        msgIndex,
      )
      return
    }

    // Compiler/edit follow-up: show a concise readable PlanReviewCard before applying changes
    const nonKeep = answers.filter(a => a.answer !== 'Keep auto-fix')
    if (nonKeep.length === 0) {
      setNotice('Kept Dependency Map auto-fix.')
      addLog('info', 'Compiler', 'Confirmed all Dependency Map auto-fix assumptions.')
      return
    }
    setMessages(prev => [
      ...prev,
      {
        prompt: 'Submit follow-up answers',
        reply: 'Here is the plan based on your answers—approve when you are ready to run it.',
        planReview: {
          title: 'Apply follow-up adjustments',
          summary: `Update the current site according to your ${nonKeep.length} selected preference${nonKeep.length === 1 ? '' : 's'}.`,
          intent: 'edit',
          originalPrompt: nonKeep.map(a => `${a.answer} (regarding: "${a.question}")`).join('; '),
          decisions: answers,
          scopeItems: nonKeep.map(a => ({ label: a.answer, detail: a.question })),
          plannedSteps: [
            'Apply requested follow-up edits',
            'Generate Option A & Option B variations',
            'Auto-compile dependency map',
          ],
          status: 'pending',
          clarifyMsgIndex: msgIndex,
        },
      },
    ])
  }

  function handleEditClarifyingQuestions(msgIndex: number) {
    setMessages(prev =>
      prev.map((m, idx) => (idx === msgIndex ? { ...m, clarifySubmitted: false } : m.localBuildPlan && !m.localBuildReceipt ? { ...m, localBuildPlan: undefined } : m)),
    )
  }

  function handleApprovePlan(msgIndex: number) {
    const msg = messages[msgIndex]
    const plan = msg?.planReview
    if (!plan || plan.status !== 'pending' || activeRun) return
    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex && m.planReview
          ? { ...m, planReview: { ...m.planReview, status: 'approved' } }
          : m,
      ),
    )
    if (plan.intent === 'edit') {
      runPrompt(plan.originalPrompt)
      return
    }
    runPlanFlow(
      'build',
      plan.intent,
      plan.originalPrompt,
      plan.targetModuleType,
      plan.decisions,
      plan.clarifyMsgIndex,
      plan.plannedSteps,
    )
  }

  function handleAdjustPlanAnswers(msgIndex: number) {
    const msg = messages[msgIndex]
    const clarifyIdx = msg?.planReview?.clarifyMsgIndex
    setMessages(prev =>
      prev.map((m, idx) => {
        if (idx === msgIndex && m.planReview) {
          return { ...m, planReview: { ...m.planReview, status: 'dismissed' } }
        }
        if (typeof clarifyIdx === 'number' && idx === clarifyIdx) {
          return { ...m, clarifySubmitted: false }
        }
        return m
      }),
    )
  }

  function handleDismissPlan(msgIndex: number) {
    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex && m.planReview
          ? { ...m, planReview: { ...m.planReview, status: 'dismissed' } }
          : m,
      ),
    )
    setNotice('Plan dismissed — no changes were applied.')
  }

  function handleRetryAction(action: RetryAction) {
    if (activeRun) return
    if (action.kind === 'edit') {
      runPrompt(action.prompt)
      return
    }
    if (action.kind === 'plan') {
      runPlanFlow(
        action.phase,
        action.intent,
        action.originalPrompt,
        action.targetModuleType,
        action.answeredAssumptions,
        action.clarifyMsgIndex,
      )
      return
    }
    if (action.kind === 'expand-graph') {
      const targetMsg = messages[action.msgIndex]
      if (!targetMsg?.abChoices) return
      // Reset locked flag momentarily so Phase B expansion can replay cleanly
      setMessages(prev =>
        prev.map((m, idx) =>
          idx === action.msgIndex && m.abChoices
            ? { ...m, abChoices: { ...m.abChoices, locked: false } }
            : m,
        ),
      )
      window.setTimeout(() => handleChooseAB(action.msgIndex, action.choice), 0)
    }
  }

  function messageActionCurrent(projectId:string,messageIndex:number,message:Message){
    return activeProjectIdRef.current===projectId && localMessagesRef.current[messageIndex]===message
  }
  async function copyAssistantMessage(projectId:string,index:number,message:Message){
    if(!messageActionCurrent(projectId,index,message)||!assistantPlainText(message))return
    try{
      await navigator.clipboard.writeText(assistantPlainText(message))
      if(messageActionCurrent(projectId,index,message))setNotice('Response copied.')
    }catch{
      if(messageActionCurrent(projectId,index,message))setNotice('Clipboard is unavailable. Select the response text to copy it.')
    }
  }
  function reuseAssistantMessage(projectId:string,index:number,message:Message){
    if(!messageActionCurrent(projectId,index,message)||activeRun||localBuildBusy)return
    if(prompt.length||input.current?.value.length||repairDraftRef.current||pendingAttachment||selectedItems.length){setNotice('Your current draft is protected. Clear the composer and its attachments or selection before reusing this response.');return}
    const text=reuseMessagePrompt(message)
    setPrompt(previous=>previous.length?previous:text)
    setMobilePanel('chat')
    input.current?.focus()
  }
  function requestRewind(messageIndex:number,message:Message){
    if(activeRun||localBuildBusy||!messageActionCurrent(activeProjectId,messageIndex,message))return
    const targetIndex=exactRewindVersion(message,versionsRef.current)
    if(targetIndex===null)return
    setRewindConfirm(previous=>previous?.messageIndex===messageIndex?null:{projectId:activeProjectId,revision:currentRef.current,messageIndex,message,target:versionsRef.current[targetIndex],targetIndex})
  }
  function currentRewind(messageIndex:number){
    const selection=rewindConfirm
    if(activeRun||localBuildBusy||!selection||selection.messageIndex!==messageIndex||selection.revision!==currentRef.current||
      !messageActionCurrent(selection.projectId,messageIndex,selection.message)||versionsRef.current[selection.targetIndex]!==selection.target||
      exactRewindVersion(selection.message,versionsRef.current)!==selection.targetIndex){
      setRewindConfirm(null);return null
    }
    return selection
  }
  function handleRewindPreview(msgIndex: number) {
    const selection=currentRewind(msgIndex)
    if(!selection)return
    rollbackToVersion(selection.targetIndex)
    setRewindConfirm(null)
    setDrawerView('logs')
    setNotice(`Rewound preview to edit #${msgIndex + 1}.`)
  }

  function handleRewindResetSiteAndChat(msgIndex: number) {
    const selection=currentRewind(msgIndex)
    if(!selection)return
    const restored={...selection.target,site:normalizeSite(selection.target.site),label:`Reset to edit #${msgIndex+1}`,time:formatTime(),published:false}
    setVersions([restored])
    setCurrent(0)
    // Old version indices cannot point into the new one-version history.
    setMessages(prev=>prev.slice(0,msgIndex+1).map((message,index)=>({...message,versionIndex:index===msgIndex?0:undefined})))
    setSelectedItems([])
    setEditMode(false)
    setEditDirty(false)
    setHoverPreviewSite(null)
    setRewindConfirm(null)
    setDrawerView('logs')
    setRevision(r => r + 1)
    setWavePulse(p => p + 1)
    setNotice(`Reset site & chat back to edit #${msgIndex + 1} (unsaved changes cleared).`)
    addLog('info', 'Rewind', `Reset site and chat to message #${msgIndex + 1}.`, 'site-root')
  }

  function openSiteTodo(projectId?:string){if(projectId)switchProject(projectId);else if(!hasDraft){openAuthModal('my-sites');return}setMapInitialTodo(true);setIsolatedDepNodeId('site-root');setMapFocusKey(k=>k+1);setMobilePanel('preview');setDrawerOpen(false);setDrawerView('map')}

  function openDepMapForNode(entry?: Pick<LogEntry, 'level' | 'depNodeId'>) {
    setMapInitialTodo(false)
    let targetNodeId = entry?.depNodeId
    if (!targetNodeId && (entry?.level === 'error' || entry?.level === 'warning')) {
      const compiled = buildDependencyMap(siteRef.current, undefined, responsiveEvidenceRef.current)
      const failPath = findFailingLeafPath(compiled.root, entry.level === 'warning')
      targetNodeId = failPath ? failPath[failPath.length - 1] : 'site-root'
    }
    setIsolatedDepNodeId(targetNodeId ?? 'site-root')
    setMapFocusKey(k => k + 1)
    setMobilePanel('preview')
    setDrawerOpen(false)
    setDrawerView('map')
  }

  async function handleQuickFixFromLog(entry: LogEntry,stayInChat=false) {
    const review=(entry:Parameters<typeof openDepMapForNode>[0])=>{if(!stayInChat)openDepMapForNode(entry)}
    if(entry.depNodeId==='leaf-account-session'){
      review(entry)
      return
    }
    if(entry.depNodeId==='leaf-account-verify'){openAuthModal('verify');return}
    if (entry.depNodeId === DOJO_RUNTIME_NODE_ID) {
      setNotice(DOJO_UNAVAILABLE)
      review(entry)
      return
    }
    if (siteRef.current.buildPhase === 'awaiting-clarification') {
      setNotice('Complete the plan before applying website repairs.')
      return
    }
    const compiled = buildDependencyMap(siteRef.current, undefined, responsiveEvidenceRef.current)
    let targetNode = entry.depNodeId ? compiled.nodeMap[entry.depNodeId] : undefined
    if(entry.depNodeId&&(!targetNode||!targetNode.issues.length)){
      setNotice('This recorded issue is no longer a current failing leaf. Review the current map; no different dependency was changed.')
      review({level:'info',depNodeId:targetNode?.id??'site-root'});return
    }
    if (!targetNode || targetNode.issues.length === 0) {
      const failPath = findFailingLeafPath(compiled.root, entry.level === 'warning')
      if (failPath) targetNode = compiled.nodeMap[failPath[failPath.length - 1]]
    }
    if (targetNode?.id === RESPONSIVE_LEAF_ID) { setResponsiveRecheck(n=>n+1); review({level:'error',depNodeId:RESPONSIVE_LEAF_ID}); return }
    const targetAction=targetNode&&mapLeafAction(siteRef.current,targetNode,{local:guest&&!auth.currentUser,approved:siteRef.current.sourceKind===GRAPH_RECIPE_VERSION&&messages.some(m=>m.localBuildPlan&&m.localBuildReceipt)})
    if(targetNode&&targetAction?.kind==='brand'){openMapBrandReview(targetNode.id);return}
    if(targetNode&&targetAction?.kind==='answer'){openMapOwnerInput(targetNode.id);return}
    if (targetNode && targetAction?.kind==='restore' && siteRef.current.sourceKind===GRAPH_RECIPE_VERSION) {
      const leaf=targetNode.elementId
      const message=[...messages].reverse().find(m=>m.localBuildPlan&&m.localBuildReceipt)
      if((leaf!=='about-body'&&leaf!=='footer-tagline')||!message?.localBuildPlan||!message.localBuildReceipt){
        review({level:entry.level,depNodeId:targetNode.id});setNotice('This dependency requires separate verification; no defaults inserted.');return
      }
      const p=message.localBuildPlan,base=siteRef.current,version=currentRef.current
      try{
        let result
        if(authUser&&!directHosting){
          const stage=await discoverPrivateDojoStage(activeProjectId,ownerStageToken)
          if(!stage||stage.index!==version||stage.planSeal!==p.seal||stage.revision!==acknowledgedCloud.current.get(activeProjectId))throw Error('This owner repair requires a saved current graph and qualified private staging. No change applied.')
          result=await executePrivateDojoStage(stage,ownerStageToken,'repair',leaf,true)
          const checked=await repairApprovedGraphLeaf(base,p,{projectId:activeProjectId,baseVersion:p.baseVersion,planSeal:p.seal,explicit:true},leaf,message.localBuildReceipt)
          if(JSON.stringify(checked.site)!==JSON.stringify(result.site)||JSON.stringify(checked.receipt)!==JSON.stringify(result.receipt)||auth.currentUser?.uid!==authUser.uid)throw Error('Independent current leaf readback failed.')
        }else result=(await runLocalRepair(base,p,{projectId:activeProjectId,baseVersion:p.baseVersion,planSeal:p.seal,explicit:true},leaf,message.localBuildReceipt)).result
        if(activeProjectIdRef.current!==activeProjectId||currentRef.current!==version||JSON.stringify(siteRef.current)!==JSON.stringify(base))return
        const after=buildDependencyMap(result.site)
        if(after.nodeMap[targetNode.id]?.issues.length)throw new Error('The exact leaf remains unresolved.')
        if ((auth.currentUser?.uid ?? null) !== (authUser?.uid ?? null)) return
        if(authUser){commitSite(result.site,'Restored approved '+targetNode.label,'Dojo repair',directHosting?'Verified on this device. Account sync is separate.':'Verified private staging result; account sync is separate.',targetNode.id)}
        else commitVerifiedLocalRepair(base,result.site,'Restored approved '+targetNode.label,[targetNode.id])
      }catch(e){setNotice(e instanceof Error?e.message:'The graph leaf remains blocked.')}
      return
    }
    if(targetNode&&targetAction){
      if(targetAction.kind==='local'){
        await executeSiteNeoDag('repair',{source:stayInChat?'chat':'map',text:'Repair '+targetNode.label,nodeIds:[targetNode.id]});return
      }
      setNotice(targetAction.detail);review({level:entry.level,depNodeId:targetNode.id});return
    }
    if(stayInChat){setNotice('No independently qualified repair for this exact dependency.');return}
    await executeSiteNeoDag('repair',{source:'map',text:'Check & Fix'})
  }

  function handleInspectFromDepMap(elementId: string, pageId?: string, tab?:ContextMenuTab, mediaTab?:ContextMenuMediaTab) {
    let actualShape:ReturnType<typeof graphSelectionShape>=null;try{actualShape=graphSelectionShape(buildElementGraph(siteRef.current),elementId,pageId??getActivePage(siteRef.current).id)}catch{}
    if(!actualShape||hoverPreviewSite||siteRef.current.hiddenElements?.[pageId??getActivePage(siteRef.current).id]?.includes(elementId)){setNotice('This exact element is unavailable in the current draft. Reopen the task.');return}
    const exactPage=pageId??getActivePage(siteRef.current).id,pageChanged=exactPage!==getActivePage(siteRef.current).id
    if(pageChanged)switchSitePage(exactPage)
    const focus={projectId:activeProjectIdRef.current,version:currentRef.current,pageId:exactPage,elementId};mapPreviewFocusRef.current=focus
    if(!pageChanged)requestAnimationFrame(()=>{if(mapPreviewFocusRef.current===focus&&focus.projectId===activeProjectIdRef.current&&focus.version===currentRef.current&&selectedItemsRef.current.some(item=>item.id===elementId)){iframeRef.current?.contentWindow?.postMessage({type:'os-focus-element',id:elementId},'*')}})
    setDrawerView('logs')
    setDrawerOpen(false)
    setEditMode(true);setToolsOpen(true);setLogoStudioOpen(false);setMobilePanel('chat');setInspectorFocus(prev=>({tab:tab??'content',mediaTab,token:prev.token+1}))
    setSelectedSingle({
      id: elementId,
      tag:actualShape.tag,
      label: getElementLabel(elementId),
      kind:actualShape.kind,
      mediaKind:actualShape?.mediaKind,
      text: siteRef.current.textOverrides[elementId] ?? '',
      color: siteRef.current.styles[elementId]?.color ?? '',
      backgroundColor: siteRef.current.styles[elementId]?.backgroundColor ?? '',
    })
  }

  function runPlanFlow(
    phase: 'auto' | 'review' | 'build',
    intent: 'new-site' | 'add-module',
    originalPrompt: string,
    targetModuleType?: ModuleType,
    answeredAssumptions?: Array<{ question: string; answer: string }>,
    clarifyMsgIndex?: number,
    plannedStepLabels?: string[],
  ) {
    const startedAt = performance.now()
    let stepStartedAt = startedAt
    const snapshotSite = siteRef.current
    const retryBaseVersion=currentRef.current
    setPrompt('')
    setLogoStudioOpen(false)

    setWavePulse(p => p + 1)

    const steps: TodoStepItem[] =
      phase === 'build'
        ? [
            { label: 'Plan approved', status: 'done' },
            {
              label:
                plannedStepLabels?.[0] ||
                (intent === 'new-site' ? 'Generating Option A & Option B homepages' : 'Generating module blueprint'),
              status: 'in_progress',
              detail: 'Building from your approved plan.',
            },
            {
              label: plannedStepLabels?.[1] || 'Compiling dependency map',
              status: 'pending',
            },
          ]
        : phase === 'review'
          ? [
              { label: 'Collected questionnaire answers', status: 'done' },
              { label: 'Drafting readable build plan', status: 'in_progress', detail: 'Summarizing scope, decisions, and execution steps.' },
              { label: 'Queuing live todo list', status: 'pending' },
            ]
          : [
              { label: 'Analyzing prompt scope', status: 'in_progress', detail: 'Checking whether key decisions are specified.' },
              { label: 'Preparing questions or readable plan', status: 'pending' },
              { label: 'Waiting for confirmation', status: 'pending' },
            ]

    const phaseLabel =
      phase === 'build'
        ? intent === 'new-site'
          ? 'Building 2 A/B homepage layouts…'
          : 'Attaching module subtree…'
        : phase === 'review'
          ? 'Drafting readable build plan…'
          : 'Checking for missing details…'

    const planAbort = new AbortController()
    activeAbortRef.current?.abort()
    activeAbortRef.current = planAbort
    activeRunMetaRef.current = {
      prompt:
        phase === 'review'
          ? `Draft plan for "${originalPrompt.slice(0, 48)}"`
          : phase === 'build'
            ? `Build approved plan for "${originalPrompt.slice(0, 48)}"`
            : originalPrompt,
      target: intent === 'new-site' ? 'App architecture' : `Add ${targetModuleType ?? 'module'}`,
      startedAt,
      retryBaseVersion,
      retryAction: { kind: 'plan', phase, intent, originalPrompt, targetModuleType, answeredAssumptions, clarifyMsgIndex },
      steps,
    }

    setActiveRun({
      dependencyTimeline: graphTimelinePending(),
      prompt:
        phase === 'review'
          ? `Draft plan for "${originalPrompt.slice(0, 48)}"`
          : phase === 'build'
            ? `Build approved plan for "${originalPrompt.slice(0, 48)}"`
            : originalPrompt,
      target: intent === 'new-site' ? 'App architecture' : `Add ${targetModuleType ?? 'module'}`,
      run: {
        phaseLabel,
        elapsedMs: 0,
        startedAt,
        running: true,
        steps: steps.map(s => ({ ...s })),
        thoughts:
          phase === 'build'
            ? ['Executing your approved plan step by step.']
            : phase === 'review'
              ? ['Writing a clear plan you can review before anything is built.']
              : ['Checking for unstated assumptions before creating any dependency nodes.'],
      },
    })

    const pushRunState = (nextPhase: string, nextSteps: TodoStepItem[]) => {
      setActiveRun(prev =>
        prev ? { ...prev, run: { ...prev.run, phaseLabel: nextPhase, steps: nextSteps.map(s => ({ ...s })) } } : prev,
      )
    }

    void (async () => {
      let activeIdx = phase === 'auto' ? 0 : 1
      try {
        const planResult = await requestAiPlan({
          phase,
          intent,
          prompt: originalPrompt,
          site: snapshotSite,
          targetModuleType,
          answeredAssumptions,
          signal: planAbort.signal,
        })
        if (planAbort.signal.aborted || activeAbortRef.current !== planAbort) return
        if (phase !== 'build' && (planResult.stage === 'homepage-ab' || planResult.stage === 'add-module')) {
          throw new Error('The planner returned a build before approval. Retry to review the plan first.')
        }
        const durationMs = Math.max(0, Math.round(performance.now() - startedAt))
        const dependencyTimeline = timelineFromPlanResponse(planResult)
        const implementationPlan = artifactFromAdvisoryResponse(planResult, originalPrompt, answeredAssumptions) ?? undefined
        if (planResult.stage === 'planning-complete') {
          if (dependencyTimeline.state !== 'plan-ready') throw new Error('Planner evidence is incomplete.')
          // The advisory response itself cannot authorize generation; bind its exact local answers to the current blank draft.
          const localBuildPlan = 'localBinding' in planResult && (snapshotSite.buildPhase==='awaiting-clarification'||snapshotSite.sourceKind==='axiom.local-preview.v2') && intent==='new-site'
            ? await createLocalBuildPlan(activeProjectIdRef.current,currentRef.current,planResult.evidence,planResult.localBinding) : undefined
          if(planAbort.signal.aborted || activeAbortRef.current!==planAbort) return
          setActiveRun(null)
          const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
          setMessages(prev => [...prev, {
            prompt: phase === 'review' ? 'Answers submitted' : originalPrompt,
            reply: planResult.reply + (localBuildPlan ? ' The explicit approval will use the '+localBuildPlan.paletteChoice+' visual direction and a real text-only draft.' : ''),
            dependencyTimeline,
            implementationPlan,
            localBuildPlan,
            processingElapsedMs:measuredElapsedMs,
          }])
          return
        }

        if (planResult.stage === 'clarify') {
          steps[0] = {
            ...steps[0],
            status: 'done',
            durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
            detail: `Identified ${planResult.questions.length} unspecified detail${planResult.questions.length === 1 ? '' : 's'}.`,
          }
          steps[1] = { ...steps[1], status: 'done' }
          steps[2] = { ...steps[2], status: 'waiting', detail: 'Answer below (or write your own) then click Generate Plan.' }
          setActiveRun(null)
          addLog('info', 'Planner', `Paused before build — waiting for ${planResult.questions.length} assumption answer(s).`)
          const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
          setMessages(prev => [
            ...prev,
            {
              prompt: phase === 'review' ? 'Answers submitted' : originalPrompt,
              reply: planResult.reply,
              dependencyTimeline,
              implementationPlan,
              clarifyAction: {
                kind: intent,
                originalPrompt,
                targetModuleType,
                priorAnswers: answeredAssumptions,
              },
              clarifyingQuestions: (planResult.questions ?? []).slice(0, 4).map(q => ({
                question: q.question,
                options: q.options,
              })),
              processingElapsedMs:measuredElapsedMs,
              todo: {
                steps: steps.map(s => s.label),
                stepItems: steps.map(s => ({ ...s })),
                thoughts: ['Required owner facts remain unresolved. No unconfirmed fact or connection was added.'],
                durationMs,
              },
            },
          ])
          return
        }

        if (planResult.stage === 'plan-review') {
          const pr = planResult.planReview
          steps[activeIdx] = {
            ...steps[activeIdx],
            status: 'done',
            durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
          }
          if (phase === 'auto') {
            steps[1] = { ...steps[1], status: 'done' }
            steps[2] = { ...steps[2], status: 'waiting', detail: 'Read the plan below and click Approve & Build.' }
          } else {
            steps[2] = { ...steps[2], status: 'waiting', detail: 'Click Approve & Build to run the live todo list.' }
          }
          setActiveRun(null)
          const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
          setMessages(prev => [
            ...prev,
            {
              prompt: phase === 'review' ? 'Answers submitted' : originalPrompt,
              reply: planResult.reply,
              dependencyTimeline,
              planReview: {
                title: pr?.title || 'Proposed build plan',
                summary: pr?.summary || planResult.reply,
                intent,
                originalPrompt,
                targetModuleType,
                scopeItems:
                  Array.isArray(pr?.scopeItems) && pr.scopeItems.length > 0
                    ? pr.scopeItems.slice(0, 5)
                    : [{ label: intent === 'new-site' ? 'App Core + Home' : `${targetModuleType ?? 'Module'} subtree`, detail: 'Built cleanly with connected dependencies.' }],
                decisions: answeredAssumptions ?? [],
                plannedSteps:
                  Array.isArray(pr?.plannedSteps) && pr.plannedSteps.length > 0
                    ? pr.plannedSteps.slice(0, 5)
                    : [
                        intent === 'new-site' ? 'Generate Option A & Option B homepages' : 'Generate module blueprint',
                        'Attach data, views & runtime hooks',
                        'Auto-compile dependency map',
                      ],
                status: 'pending',
                clarifyMsgIndex,
              },
              processingElapsedMs:measuredElapsedMs,
              todo: {
                steps: steps.map(s => s.label),
                stepItems: steps.map(s => ({ ...s })),
                thoughts: ['Waiting for plan approval before modifying the site or running generation.'],
                durationMs,
              },
            },
          ])
          return
        }

        if (planResult.stage === 'homepage-ab') {
          steps[1] = {
            ...steps[1],
            status: 'done',
            durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
            detail: `Prepared "${planResult.variantA.title}" and "${planResult.variantB.title}".`,
          }
          activeIdx = 2
          stepStartedAt = performance.now()
          steps[2] = { ...steps[2], status: 'in_progress' }
          pushRunState('Compiling dependency map…', steps)

          const brandName = (planResult.brandName || activeProject.name || 'Studio').trim()
          const archetype = planResult.archetype || 'services'
          const pendingPlan = {
            originalPrompt,
            archetype,
            brandName,
            answers: answeredAssumptions ?? [],
          }
          const rawA = await buildHomepageSiteFromVariant(planResult.variantA, brandName, archetype, pendingPlan)
          const rawB = await buildHomepageSiteFromVariant(planResult.variantB, brandName, archetype, pendingPlan)
          if (planAbort.signal.aborted || activeAbortRef.current !== planAbort) return
          const compileA = autoCompileSite(rawA)
          const compileB = autoCompileSite(rawB)
          steps[2] = {
            ...steps[2],
            status: 'done',
            durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
            detail: `${compileA.compiled.errorCount} errors on Option A, ${compileB.compiled.errorCount} on Option B.`,
          }
          const committedVersionIndex = versionsRef.current.length

          commitSite(
            compileA.site,
            `Homepage A/B: ${planResult.variantA.title}`,
            'Homepage A/B',
            `Built App Core + Home for Option A and B (${brandName}). Pick one to expand remaining pages.`,
            'site-root',
          )
          setActiveRun(null)
          const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
          setMessages(prev => [
            ...prev,
            {
              prompt: 'Plan approved',
              reply: planResult.reply,
              siteSnapshot: compileA.site,
              versionIndex: committedVersionIndex,
              processingElapsedMs:measuredElapsedMs,
              todo: {
                steps: steps.map(s => s.label),
                stepItems: steps.map(s => ({ ...s })),
                thoughts: ['Only App Core and Home exist so far—remaining module graphs expand once you pick A or B.'],
                durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
              },
              abChoices: {
                selected: 'A',
                kind: 'homepage',
                locked: false,
                plan: pendingPlan,
                a: {
                  title: planResult.variantA.title,
                  summary: planResult.variantA.summary,
                  swatch: planResult.variantA.swatch,
                  site: compileA.site,
                },
                b: {
                  title: planResult.variantB.title,
                  summary: planResult.variantB.summary,
                  swatch: planResult.variantB.swatch,
                  site: compileB.site,
                },
              },
            },
          ])
          return
        }

        // stage === 'add-module'
        steps[1] = {
          ...steps[1],
          status: 'done',
          durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
          detail: `Drafted ${planResult.module.name} module blueprint.`,
        }
        activeIdx = 2
        stepStartedAt = performance.now()
        steps[2] = { ...steps[2], status: 'in_progress' }
        pushRunState('Attaching module & compiling…', steps)

        const newModule = await convertBlueprintToModule(planResult.module)
        if (planAbort.signal.aborted || activeAbortRef.current !== planAbort) return
        const attached = attachModuleToSite(snapshotSite, newModule)
        const compileReport = autoCompileSite(attached)
        const depCount = countModuleDependencies(newModule)
        steps[2] = {
          ...steps[2],
          status: 'done',
          durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
          detail: `Attached ${depCount} deps (${compileReport.compiled.errorCount} errors).`,
        }
        const committedVersionIndex = versionsRef.current.length

        commitSite(
          compileReport.site,
          `Added ${newModule.name} module`,
          'Module',
          `Attached ${newModule.name} with ${depCount} connected dependencies.`,
          `page-${newModule.rootPageId}`,
        )
        setActiveRun(null)
        const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
        setMessages(prev => [
          ...prev,
          {
            prompt: 'Plan approved',
            reply: `${planResult.reply} Added ${newModule.name} with ${depCount} connected dependencies.`,
            siteSnapshot: compileReport.site,
            versionIndex: committedVersionIndex,
            processingElapsedMs:measuredElapsedMs,
            todo: {
              steps: steps.map(s => s.label),
              stepItems: steps.map(s => ({ ...s })),
              thoughts: [`Asking "Delete ${newModule.name}" in chat will cascade-delete all ${depCount} owned dependencies cleanly.`],
              durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
            },
          },
        ])
      } catch (error) {
        if (planAbort.signal.aborted) return
        const errMsg = error instanceof Error ? error.message : 'Unable to reach AI planner.'
        const durationMs = Math.max(0, Math.round(performance.now() - startedAt))
        addLog('error', 'Planner', errMsg)
        steps[activeIdx] = {
          ...steps[activeIdx],
          status: 'failed',
          durationMs: Math.max(0, Math.round(performance.now() - stepStartedAt)),
          error: errMsg,
        }
        setActiveRun(null)
        setNotice(`Planning failed: ${errMsg}`)
        const measuredElapsedMs=Math.max(0,Math.round(performance.now()-startedAt))
        setMessages(prev => [
          ...prev,
          {
            prompt:
              phase === 'build'
                ? 'Approved plan'
                : phase === 'review'
                  ? 'Answers submitted'
                  : originalPrompt,
            reply: `Planning failed: ${errMsg}`,
            retryBaseVersion,
            dependencyTimeline: graphTimelineBlocked(),
            processingElapsedMs:measuredElapsedMs,
            todo: {
              steps: steps.map(s => s.label),
              stepItems: steps.map(s => ({ ...s })),
              thoughts: [isDojoUnavailableMessage(errMsg) ? 'Dojo runtime qualification is required before planning can continue.' : 'Fix the issue above or retry the request.'],
              durationMs,
              failed: true,
              retryAction: {
                kind: 'plan',
                phase,
                intent,
                originalPrompt,
                targetModuleType,
                answeredAssumptions,
                clarifyMsgIndex,
              },
            },
          },
        ])
      } finally {
        if (activeAbortRef.current === planAbort) {
          activeAbortRef.current = null
          activeRunMetaRef.current = null
          input.current?.focus()
        }
      }
    })()
  }


  function stopActiveRun() {
    const controller = activeAbortRef.current
    const meta = activeRunMetaRef.current
    activeAbortRef.current = null
    activeRunMetaRef.current = null
    if (runIntervalRef.current) {
      window.clearInterval(runIntervalRef.current)
      runIntervalRef.current = null
    }
    runTimersRef.current.forEach(id => window.clearTimeout(id))
    runTimersRef.current = []
    if (controller) controller.abort()
    clearAiSkeleton()
    if (!meta && !activeRun) return
    const promptLabel = meta?.prompt ?? activeRun?.prompt ?? 'Current request'
    const targetLabel = meta?.target ?? activeRun?.target
    const stopStartedAt=meta?.startedAt??activeRun?.run.startedAt
    const stopElapsed=typeof stopStartedAt==='number'?Math.max(0,Math.round(performance.now()-stopStartedAt)):undefined
    const durationMs=stopElapsed??0
    const baseSteps = (meta?.steps ?? activeRun?.run.steps ?? []).map(s =>
      s.status === 'in_progress' ? { ...s, status: 'pending' as const, detail: 'Stopped by user.' } : { ...s },
    )
    setActiveRun(null)
    setNotice('Stopped generation — your page was left unchanged.')
    addLog('info', 'AI Edit', 'Generation stopped by user.')
    setMessages(prev => [
      ...prev,
      {
        prompt: promptLabel,
        reply: 'Stopped before finishing. No changes were applied.',
        retryBaseVersion:meta?.retryBaseVersion,
        target: targetLabel,
        dependencyTimeline: meta?.retryAction?.kind === 'plan' ? graphTimelineBlocked('stopped') : undefined,
        processingElapsedMs:stopElapsed,
        todo: {
          steps: baseSteps.map(s => s.label),
          stepItems: baseSteps,
          thoughts: ['Click Retry whenever you want to run this again.'],
          durationMs,
          stopped: true,
          retryAction: meta?.retryAction ?? { kind: 'edit', prompt: promptLabel },
        },
      },
    ])
    input.current?.focus()
  }

  function commitFooterSocialLinks(links:FooterSocialLink[]):boolean {
    if(!guest||auth.currentUser||activeProjectIdRef.current!==activeProjectId){setNotice('Private social-link storage is not qualified for this account. No change applied.');return false}
    const base=siteRef.current,normalized=normalizeFooterSocialLinks(links)
    if(JSON.stringify(normalized)===JSON.stringify(normalizeFooterSocialLinks(base.footerSocialLinks)))return true
    const candidate:Site={...base,footerSocialLinks:normalized}
    const previous=versionsRef.current[currentRef.current]?.capabilityBindings
    const next=[...versionsRef.current,{site:candidate,label:'Updated footer social links',elementGraph:elementGraphReference(),...(previous?{capabilityBindings:previous}:{})}]
    const records=projects.map(p=>p.id===activeProjectId?{...p,versions:next,current:next.length-1,messages,updatedAt:new Date().toISOString()}:p)
    if(!saveProjectsState(records,activeProjectId)){setNotice('Private storage unavailable; no footer change applied.');return false}
    const saved=loadProjectsState().projects.find(p=>p.id===activeProjectId)
    if(saved?.current!==next.length-1||JSON.stringify(saved.versions[saved.current]?.site)!==JSON.stringify(candidate)){setNotice('Could not verify the saved footer revision. No current change applied.');return false}
    const missing=normalized.filter(l=>!validSocialUrl(l.platform,l.url)).length
    commitSite(candidate,'Updated footer social links','Dojo local footer graph',missing?missing+' required URL leaves remain unresolved; no claim of successful compilation.':'Owner URLs pass local HTTPS and platform checks; remote profile reachability is unverified.')
    return true
  }
  function saveFooterSocialRequest(index:number,links:FooterSocialLink[]):boolean{
    const request=messages[index]?.footerSocialRequest
    if(!request||request.status!=='pending'||request.projectId!==activeProjectIdRef.current||request.versionIndex!==currentRef.current||activeRun||localBuildBusy){setNotice('The project revision changed. Open a fresh social links questionnaire.');return false}
    if(!commitFooterSocialLinks(links))return false
    const normalized=normalizeFooterSocialLinks(links),missing=normalized.filter(l=>!validSocialUrl(l.platform,l.url)).length
    setMessages(prev=>prev.map((m,i)=>i===index?{...m,footerSocialRequest:{...request,versionIndex:currentRef.current,links:normalized,status:missing?'pending':'complete'},reply:missing?'Saved your requested links. Provide '+missing+' required URL value(s) before publishing.':'Saved your selected footer links. URL syntax and platform match checked locally; remote profile reachability is not verified.'}:m))
    return true
  }

  function finishCapabilityQuestionnaire(index: number, answers: InstallAnswers): string | null {
    const request = messages[index]?.capabilityInstall
    if (!request || request.status !== 'pending' || request.projectId !== activeProjectIdRef.current || request.versionIndex !== currentRef.current || activeRun) return 'This request belongs to a different or edited project version. Start a fresh capability request.'
    if(request.kind !== 'choose' && answers.kind !== request.kind) return 'Capability choice does not match this request.'
    try {
      const result = buildCapabilityPreview(siteRef.current, versionsRef.current[currentRef.current]?.capabilityBindings, authUser?.uid ?? 'local-editor', activeProjectIdRef.current, answers)
      commitSite(result.site, result.label, 'Capability Registry', 'Local preview graph created with explicit owner inputs. External services are not connected.', 'site-root', result.bindings)
      setMessages(prev => prev.map((m,i)=>i===index ? {...m,capabilityInstall:{...request,status:'complete'},dependencyTimeline:{context:'capability-preview',state:'plan-ready',steps:['complete','complete','complete','unavailable']},reply:result.label+' added. This is a local preview; production service connections still require qualification.'} : m))
      setSelectedItems([])

      return null
    } catch(err) { return err instanceof Error ? err.message : 'Capability did not compile.' }
  }

  function scopedModuleRemoval(site:Site,moduleId:string):Site['dojoIntent'] {
    const scope=scopeForSite(site),module=site.modules?.find(m=>m.id===moduleId)
    if(!scope||!module)return site.dojoIntent
    if(site.modules?.some(m=>m.id!==moduleId&&m.type===module.type))return site.dojoIntent
    const id=module.type==='app-workspace'?'workspace':module.type
    if(!GENERAL_CAPABILITIES.some(c=>c.id===id))return site.dojoIntent
    const change=planCapabilityRemoval(scope,id)
    if(!change.allowed)throw Error(change.reason)
    return {...change.scope,installed:[]}
  }

  function confirmCapabilityRemoval(index: number) {
    const request=messages[index]?.capabilityRemove
    if(!request||request.status!=='pending'||request.projectId!==activeProjectIdRef.current||request.versionIndex!==currentRef.current||activeRun) {
      setNotice('This removal belongs to a different or edited project version. Start a new request.');return
    }
    try {
      const existing=versionsRef.current[currentRef.current]?.capabilityBindings
      if(!existing) throw new Error('No locally attached capability found.')
      const nextIntent=scopedModuleRemoval(siteRef.current,request.id)
      const result=removeCapabilityPreview(siteRef.current,existing,authUser?.uid??'local-editor',activeProjectIdRef.current,request.id,true)
      commitSite({...result.site,...(nextIntent?{dojoIntent:nextIntent}:{})},result.label,'Capability Registry','Removed preview dependency and retained local archive; no cloud data removed.','site-root',result.bindings)
      setMessages(prev=>prev.map((m,i)=>i===index?{...m,capabilityRemove:{...request,status:'complete'},reply:'Preview removed. Its local data and related overrides remain archived; unrelated site elements are preserved.'}:m))
    }catch(err){setNotice(err instanceof Error?err.message:'Removal could not be verified.')}
  }

  function openCurrentReleaseReview(){
    if(OWNER_LOCAL_ONLY){setNotice('Publishing is disabled in this owner-local build. Export a private backup from the project menu.');return}
    setPublishConnectionsOpen(false)
    if(siteRef.current.buildPhase==='awaiting-clarification'){setNotice('Complete planning and build a draft before publishing.');return}
    const blockers=capabilityReleaseBlockers(versionsRef.current[currentRef.current]?.capabilityBindings,siteRef.current)
    if(blockers.length){setNotice(blockers[0]);return}
    setPublishProgress('idle');setPublishCompletion(0)
    setPublishTarget({site:siteRef.current,versionIndex:currentRef.current});setPublishModalOpen(true)
  }

  function startFirstDraftPair(text:string,projectId:string,owner:string|null){
    const ownerUser=auth.currentUser
    if(localBuildLock.current||activeProjectIdRef.current!==projectId||(ownerUser?.uid??null)!==owner||(authUser?.uid??null)!==owner||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){setPrompt(text);setNotice('Wait for your current private workspace before preparing the draft.');return}
        // User submission authorizes only a local draft, not release or external
        // tools. Retain current owner/revision while the bounded Neo returns.
        const baseVersion=currentRef.current,baseSite=JSON.stringify(siteRef.current)
        localBuildLock.current=true;setLocalBuildBusy(true);setPrompt('')
        void (async()=>{
          try{
            const run=await runLocalInitialPreview(text,projectId,baseVersion)
            if(activeProjectIdRef.current!==projectId||currentRef.current!==baseVersion||JSON.stringify(siteRef.current)!==baseSite||auth.currentUser!==ownerUser||(owner!==null&&!cloudHydratedRef.current))return
            if(!run)throw Error('No qualified provisional preview for this request.')
            const preview=run.result.a,alternate=run.result.b
            commitSite(preview.site,'Initial local preview A','Dojo / Neo','Two independently checked draft compositions. Missing owner inputs and connections remain unresolved.')
            if(preview.intent.name)setProjects(prev=>prev.map(p=>p.id===projectId?{...p,name:projectNameAfterBuild(p.name,preview.intent.name)}:p))
            const isApp = preview.site.dojoIntent?.kind === 'app'
            const reply = [
              isApp ? 'Compare two layout drafts. The app features still need to be built and tested.' : 'Compare two complete draft layouts before deciding. Neither has been published.',
              'Choose A or B, then we can fill the remaining public details.',
              requestedHeroTraceInBrief(text)?'After you choose, Dojo will run the verified original Neo ghost-trail technique on that composition.':'',
              preview.intent.visual?.status === 'owner-input' ? 'Your colors still need review.' : '',
              preview.site.dojoIntent ? followUpForScope(preview.site.dojoIntent) : '',
            ].filter(Boolean).join(' ')
            const option=(draft:typeof preview)=>({title:draft.site.previewArt?.composition==='stacked'?'Artwork-first stacked composition':'Split artwork and copy',summary:'Same brief and page roles; original vector art, not a photo.',site:draft.site})
            setMessages([{prompt:text,reply,versionIndex:currentRef.current,localPreviewExecution:run.execution,abChoices:{kind:'local-preview',selected:'A',locked:false,a:option(preview),b:option(alternate)}}])
            // No factual questionnaire runs until the exact current direction is chosen.
            setMobilePanel('chat')

          }catch(e){
            if(activeProjectIdRef.current===projectId&&currentRef.current===baseVersion&&auth.currentUser===ownerUser&&(owner===null||cloudHydratedRef.current)){setPrompt(text);setNotice(e instanceof Error?e.message:'Local preview unavailable; your brief is preserved.')}
          }finally{localBuildLock.current=false;setLocalBuildBusy(false)}
        })()
  }

  useEffect(()=>{const u=goalUndo.current;if(u&&(u.projectId!==activeProjectId||u.owner!==(authUser?.uid??null)||u.version!==current))goalUndo.current=null},[activeProjectId,authUser?.uid,current])

  function goalPassOwnerReady(owner:string|null){return owner===(authUser?.uid??null)&&(owner===null?guest:verifiedAccountReady&&cloudHydratedRef.current&&acknowledgedCloud.current.has(activeProjectIdRef.current)&&!conflicts.current.has(activeProjectIdRef.current))}
  async function executeSiteNeoDag(mode:SiteNeoMode,options:{nodeIds?:readonly string[];source:'chat'|'map'|'automatic';text:string;submittedPrompt?:string;scopeLabel?:string;unresolvedNote?:string;quality?:boolean}):Promise<NeoDagExecution|null>{
    const user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,base=siteRef.current,basis=canonicalJson(base)
    if(!hasDraft||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||!goalPassOwnerReady(owner)){if(options.source!=='automatic')setNotice('Verify the active site and finish the current task before running Neo. Your draft is unchanged.');return null}
    const graph=buildDependencyMap(base,undefined,responsiveEvidenceRef.current),requested=options.nodeIds??Object.values(graph.nodeMap).filter(n=>!n.accountRoute&&n.issues.length&&n.id!==RESPONSIVE_LEAF_ID&&n.id!==DOJO_RUNTIME_NODE_ID).map(n=>n.id)
    const nodeIds=[...new Set(requested)].filter(id=>Boolean(graph.nodeMap[id]&&!graph.nodeMap[id].accountRoute)&&id!==RESPONSIVE_LEAF_ID&&id!==DOJO_RUNTIME_NODE_ID)
    const currentScope=()=>auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version&&canonicalJson(siteRef.current)===basis&&goalPassOwnerReady(owner)
    const abort=new AbortController(),onHide=()=>{if(document.visibilityState!=='visible')abort.abort()};document.addEventListener('visibilitychange',onHide)
    localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Dojo is instancing the exact dependency graph on this device…')
    activeAbortRef.current=abort
    if(options.source!=='automatic'){
      const startedAt=performance.now(),steps:TodoStepItem[]=[{label:'Bind current site dependency graph',status:'done'},{label:'Instance ready Neo leaves and verify child receipts',status:'in_progress'}]
      activeRunMetaRef.current={prompt:options.text,startedAt,retryBaseVersion:version,steps};setActiveRun({prompt:options.text,run:{phaseLabel:'Neo dependency workers…',elapsedMs:0,startedAt,running:true,steps,thoughts:[]}})
      if(options.source==='chat')setMobilePanel('chat')
    }
    let execution:NeoDagExecution|null=null
    try{
      const scope=await bindSiteNeoDagScope(base,project,version,owner),plan=planSiteNeoDag(base,scope,{mode,nodeIds})
      if(!currentScope()||abort.signal.aborted)return null
      const assignments=await Promise.all(plan.nodes.map(async n=>[n.id,{nodeId:n.id,neoId:await neoIdForNode(scope,n.id),status:'pending' as const,label:n.deps.length?'Split · waiting on children':'Ready for admission',job:neoJobLabel(n.recipe),summary:n.deps.length?'Waiting on '+n.deps.length+' exact child dependencies.':'Waiting for the local Neo scheduler.'}] as const));if(!currentScope()||abort.signal.aborted)return null;setNeoDagMapRun({projectId:project,baseVersion:version,running:true,nodes:Object.fromEntries(assignments),summary:'Neo is processing ready graph leaves. Parents wait for verified child receipts.'})
      const previous=[...localMessagesRef.current].reverse().find(m=>m.neoDagExecution?.report&&m.neoDagExecution.scope.projectId===project&&m.neoDagExecution.scope.baseVersion===version&&m.neoDagExecution.scope.siteDigest===scope.siteDigest)?.neoDagExecution?.report
      const result=await runSiteNeoDependencyDag(base,plan,{projectId:project,revision:version,owner,isCurrent:currentScope,signal:abort.signal,previous,onWorkerStart:(nodeId,neoId)=>{if(currentScope())setNeoDagMapRun(prev=>prev?.projectId===project&&prev.baseVersion===version?{...prev,nodes:{...prev.nodes,[nodeId]:{...prev.nodes[nodeId],nodeId,neoId,status:'running',label:'Working',workerObserved:true,summary:'Disposable worker has started on this exact dependency.'}}}:prev)},onOutcome:outcome=>{if(currentScope())setNeoDagMapRun(prev=>prev?.projectId===project&&prev.baseVersion===version?{...prev,nodes:{...prev.nodes,[outcome.nodeId]:neoNodeUi(outcome,plan.nodes.find(n=>n.id===outcome.nodeId)?.recipe)}}:prev)}})
      if(!currentScope()||abort.signal.aborted)return null
      const proposal=result.report.complete?result.candidate:result.partialCandidate
      let fixedNodeIds:string[]=[],after=base
      if(mode==='repair'&&proposal.verified&&proposal.fixedNodeIds.length&&canonicalJson(proposal.site)!==basis){
        const label='Verified Neo repair ('+proposal.fixedNodeIds.length+' leaves)'
        if(owner===null){if(commitVerifiedLocalRepair(base,proposal.site,label,proposal.fixedNodeIds)){fixedNodeIds=proposal.fixedNodeIds;after=proposal.site}}
        else {commitSite(proposal.site,label,'Dojo / Neo','Independent scalar repairs passed; unresolved branches retained.',proposal.fixedNodeIds[0]);fixedNodeIds=proposal.fixedNodeIds;after=proposal.site}
      }
      const resultVersion=currentRef.current;execution=makeNeoDagExecution({mode,report:result.report,plan,requirementsComplete:result.requirementsComplete,fixedNodeIds,escalations:result.escalations,beforeDigest:await sha256(basis),afterDigest:await sha256(canonicalJson(after)),resultVersion})
      if(activeProjectIdRef.current!==project||auth.currentUser!==user||currentRef.current!==resultVersion||canonicalJson(siteRef.current)!==canonicalJson(after))return null
      if(fixedNodeIds.length)neoDagUndo.current={before:base,execution,projectId:project,version:currentRef.current,owner}
      const unresolved=result.escalations.filter(e=>e.disposition==='owner-input');const first=unresolved[0]
      const reply=(options.quality?qualityReply(inspectDojoQuality(base,graph))+' ':options.scopeLabel?'I checked '+options.scopeLabel+'. ':'')+neoDagSummary(execution)+(first?' '+first.label+' still requires your exact information: '+first.requiredFacts.join(' '):'')+(options.unresolvedNote?' '+options.unresolvedNote:'')+(graph.nodeMap[RESPONSIVE_LEAF_ID]?.issues.length?' Rendered layout has a separate browser check.':'')
      setNeoDagMapRun({projectId:project,baseVersion:version,resultVersion:currentRef.current,running:false,nodes:Object.fromEntries(execution.nodes.map(n=>[n.nodeId,n])),summary:reply,execution})
      if(options.source!=='automatic'||fixedNodeIds.length)setMessages(prev=>[...prev,{prompt:options.source==='automatic'?'':options.text,reply,versionIndex:currentRef.current,neoDagExecution:execution!,...(options.quality?{qualityAudit:inspectDojoQuality(base,graph)}:{})}])
      if(options.source==='chat'){setPrompt(previous=>previous.trim()===(options.submittedPrompt??options.text)||normalizeDojoAddress(previous)===options.text?'':previous);setMobilePanel('chat')}
      setNotice(fixedNodeIds.length?'Saved '+fixedNodeIds.length+' verified repairs; unresolved leaves retained.':'Dependency graph checked. No draft change.')
      if(options.source==='automatic'&&nodeIds.some(id=>!fixedNodeIds.includes(id)))setAutomaticRepairBlocked({projectId:project,revision:currentRef.current,ids:nodeIds.filter(id=>!fixedNodeIds.includes(id))})
      return execution
    }catch(error){if(currentScope()&&!abort.signal.aborted){const message=error instanceof Error?error.message:'Neo dependency runner unavailable.';setNotice(message);setNeoDagMapRun(prev=>prev?.projectId===project?{...prev,running:false,summary:message}:prev);if(options.source==='automatic')setAutomaticRepairBlocked({projectId:project,revision:version,ids:nodeIds})}return null}
    finally{document.removeEventListener('visibilitychange',onHide);if(activeAbortRef.current===abort){activeAbortRef.current=null;activeRunMetaRef.current=null;setActiveRun(null)}localBuildLock.current=false;setLocalBuildBusy(false);if(!execution)setNeoDagMapRun(prev=>prev?.projectId===project&&prev.baseVersion===version?{...prev,running:false,resultVersion:version,summary:abort.signal.aborted?'Neo graph run canceled. No unverified change was saved.':prev.summary,nodes:Object.fromEntries(Object.entries(prev.nodes).map(([id,n])=>[id,n.status==='running'||n.status==='pending'?{...n,status:'cancelled' as const}:n]))}:prev)}
  }
  async function undoNeoDag(execution:NeoDagExecution){
    const u=neoDagUndo.current,owner=auth.currentUser?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,current=siteRef.current,user=auth.currentUser
    if(!u||u.projectId!==project||u.version!==version||u.owner!==owner||u.execution.afterDigest!==execution.afterDigest||!goalPassOwnerReady(owner)||localBuildLock.current||activeRunMetaRef.current){setNotice('This undo no longer belongs to the exact active draft. Nothing changed.');return}
    localBuildLock.current=true;setLocalBuildBusy(true)
    try{if(await sha256(canonicalJson(current))!==execution.afterDigest||await sha256(canonicalJson(u.before))!==execution.beforeDigest||auth.currentUser!==user||activeProjectIdRef.current!==project||currentRef.current!==version||siteRef.current!==current)throw Error('The exact repair revision changed. Nothing was undone.');commitSite(u.before,'Undid verified Neo repairs','Dojo / Neo','Restored exact prior site digest.');neoDagUndo.current=null;setMessages(prev=>[...prev,{prompt:'Undo last change',reply:'Restored the exact verified prior draft. No other site or service changed.',versionIndex:currentRef.current}]);setMobilePanel('preview')}
    catch(e){setNotice(e instanceof Error?e.message:'The repair undo could not be verified.')}
    finally{localBuildLock.current=false;setLocalBuildBusy(false)}
  }
  async function executeGoalPass(text:string,plan:GoalPass,scopeLabel?:string,unresolvedNote?:string,submittedPrompt=text){
    if(plan.kind==='repair'){const graph=buildDependencyMap(siteRef.current,undefined,responsiveEvidenceRef.current),nodeIds=plan.nodeIds??(plan.repair==='all'?undefined:Object.values(graph.nodeMap).filter(n=>n.issues.length&&n.issues.every(i=>plan.repair==='font'?i.code==='FONT_SIZE_BOUNDS':i.code.startsWith('CONTRAST'))).map(n=>n.id));await executeSiteNeoDag('repair',{source:'chat',text,submittedPrompt,scopeLabel,unresolvedNote,nodeIds});return}
    const user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,base=siteRef.current,basis=canonicalJson(base)
    if(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||!goalPassOwnerReady(owner)){setNotice('Verify the current draft and owner before running Dojo. Your prompt is unchanged.');return}
    if(plan.kind==='goal'){
      const graph=compileGeneralDojo(plan.goal),conflicts=plan.goal.excluded?.filter(id=>graph.capabilities.includes(id))??[]
      if(conflicts.length||plan.goal.uncertain?.length){setMessages(prev=>[...prev,{prompt:text,reply:'This request needs a decision first: '+[...conflicts,...(plan.goal.uncertain??[])].join(', ')+'. A conflicting or uncertain dependency cannot be silently activated. No draft change.'}]);setPrompt('');return}
    }
    localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Dojo is checking the dependency graph on this device…')
    const currentScope=()=>auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version&&canonicalJson(siteRef.current)===basis&&goalPassOwnerReady(owner)
    try{
      const result=await runLocalGoalPass(base,plan,project,version,owner)
      if(!currentScope())return
      const needs=(unresolvedNote?' '+unresolvedNote:'')+(result.receipt.pendingModules.length?' Needs exact owner records: '+result.receipt.pendingModules.join(', ')+'.'+(result.receipt.pendingModules.includes('faq')?' For FAQ, enter Add FAQ with question “Your question” and answer “Your answer”.':''):'')
      if(result.receipt.beforeDigest===result.receipt.afterDigest){appendGoalLedger(result.receipt,'pass');setMessages(prev=>[...prev,{prompt:text,reply:(scopeLabel?'I checked '+scopeLabel+'. ':'')+'No eligible changes were needed. Any remaining inputs or service connections require actual owner information.'+needs,goalPassReceipt:result.receipt}]);setPrompt('');return}
      commitSite(result.site,plan.kind==='goal'?'Updated signed dependency graph':'Verified eligible leaf repairs','Dojo / Neo','Local CPU Neo completed the scoped pass; independent static checks passed. No external service was authorized.')
      goalUndo.current={before:base,receipt:result.receipt,projectId:project,version:currentRef.current,owner}
      if(!appendGoalLedger(result.receipt,'pass'))addLog('warning','Dojo local history','The local digest ledger could not be retained; draft verification remains separate.')
      const installKind=owner===null&&plan.kind==='goal'?detectInstallRequest(text,false):null
      setMessages(prev=>[...prev,{prompt:text,reply:(plan.kind==='goal'?'I prepared the requested site changes ('+result.receipt.graphNodeCount+' dependency checks). ':scopeLabel?'I checked '+scopeLabel+'. ':'I checked the current draft. ')+(result.receipt.attached.length?'Added draft features: '+result.receipt.attached.join(', ')+'. ':'')+'Repaired '+result.receipt.fixedNodeIds.length+' eligible issues and verified '+result.receipt.unchangedSiblingDigests.length+' unchanged parts of your draft. Remaining owner inputs and service connections are not qualified. No publish action occurred.'+needs,versionIndex:currentRef.current,goalPassReceipt:result.receipt,...(installKind?{capabilityInstall:{kind:installKind,projectId:project,versionIndex:currentRef.current,status:'pending' as const}}:{})}]);setPrompt(previous=>previous.trim()===submittedPrompt||normalizeDojoAddress(previous)===text?'':previous);setMobilePanel('chat')
    }catch(e){if(currentScope())setNotice(e instanceof Error?e.message:'Verified Dojo pass unavailable. Your draft is unchanged.')}
    finally{localBuildLock.current=false;setLocalBuildBusy(false)}
  }
  async function undoGoalPass(receipt:GoalPassReceipt){
    const u=goalUndo.current,owner=auth.currentUser?.uid??null
    if(!u||canonicalJson(u.receipt)!==canonicalJson(receipt)||u.owner!==owner||u.projectId!==activeProjectIdRef.current||u.version!==currentRef.current||!goalPassOwnerReady(owner)||localBuildLock.current||activeRunMetaRef.current){setNotice('This undo is no longer the current verified revision. Nothing changed.');return}
    const current=siteRef.current,user=auth.currentUser;localBuildLock.current=true;setLocalBuildBusy(true)
    try{if(!await verifyGoalUndo(u.before,current,receipt)||auth.currentUser!==user||activeProjectIdRef.current!==u.projectId||currentRef.current!==u.version||siteRef.current!==current)throw Error('Undo digest or revision changed.')
      commitSite(u.before,'Undid last verified Neo pass','Dojo / Neo','Restored exact prior canonical site digest.');if(!await verifyGoalUndo(siteRef.current,current,receipt))throw Error('Restored digest could not be confirmed.');goalUndo.current=null;if(!appendGoalLedger(receipt,'undo'))addLog('warning','Dojo local history','The verified undo ledger could not be retained.');setMessages(prev=>[...prev,{prompt:'Undo last change',reply:'Restored the exact verified prior draft. No other project or external service changed.'}]);setMobilePanel('preview')
    }catch(e){setNotice(e instanceof Error?e.message:'Undo could not be verified. Nothing changed.')}finally{localBuildLock.current=false;setLocalBuildBusy(false)}
  }
  async function executeTypedGraphEdit(snapshotSite:Site,plan:GraphEditPlan,text:string,incoming?:string):Promise<{ok:boolean;message:string}>{
    const ownerUser=auth.currentUser,owner=ownerUser?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,basis=JSON.stringify(snapshotSite)
    const refusal=(message:string)=>{setNotice(message);return {ok:false,message}}
    if(systemUser||isSystemGraphLocation(window.location))return refusal('Switch to your website workspace before editing an image.')
    if(!hasDraft||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current)return refusal('Finish the current task before editing. Your draft is unchanged.')
    if(owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current)))return refusal('Verify the current owner workspace before editing. Your draft is unchanged.')
    const currentScope=()=>!isSystemGraphLocation(window.location)&&auth.currentUser===ownerUser&&activeProjectIdRef.current===project&&currentRef.current===version&&JSON.stringify(siteRef.current)===basis&&(!owner||cloudHydratedRef.current)
    const abort=new AbortController(),onHide=()=>{if(document.visibilityState!=='visible')abort.abort()};document.addEventListener('visibilitychange',onHide)
    localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Dojo is checking the exact graph edit…')
    const startedAt=performance.now(),editSteps:TodoStepItem[]=[{label:'Resolve exact selected or named graph leaf',status:'done'},{label:'Execute typed Neo edit and check renderer',status:'in_progress'}]
    activeAbortRef.current=abort;activeRunMetaRef.current={prompt:text,startedAt,retryBaseVersion:version,retryAction:{kind:'edit',prompt:text},steps:editSteps}
    setActiveRun({prompt:text,run:{phaseLabel:'Checking the scoped graph…',elapsedMs:0,startedAt,running:true,steps:editSteps,thoughts:[]}})
    try{
      const run=await runDojoGraphEdit(snapshotSite,plan,project,version,owner,abort.signal)
      if(!currentScope()||abort.signal.aborted)return {ok:false,message:'The current draft or editing session changed. Nothing was saved.'}
      const changed=JSON.stringify(run.site)!==basis
      if(changed){commitSite(run.site,'Dojo graph edit','Dojo / Neo','Exact typed leaf and renderer checked. No external service or release changed.');setNoticeUndoIndex(version);setEditMode(false);setEditDirty(false);setSelectedItems([]);setMobilePanel('preview')}
      if(incoming!==undefined)setPrompt(previous=>previous.trim()===incoming||normalizeDojoAddress(previous)===text?'':previous)
      const message=(changed?graphEditReply(plan):'The selected setting is already applied. No draft change was needed.')+' Local Neo executed the typed edit; Dojo checked the rendered graph. Nothing was published.'
      setMessages(prev=>[...prev,{prompt:text,reply:message,versionIndex:currentRef.current,graphEditExecution:run.execution}])
      return {ok:true,message}
    }catch(e){const message=e instanceof Error?e.message:'The local graph edit could not be verified. Your draft is unchanged.';if(currentScope()&&!abort.signal.aborted)setNotice(message);return {ok:false,message}}
    finally{if(activeAbortRef.current===abort){activeAbortRef.current=null;activeRunMetaRef.current=null;setActiveRun(null)}document.removeEventListener('visibilitychange',onHide);localBuildLock.current=false;setLocalBuildBusy(false)}
  }
  async function applyImageAppearanceEdit(id:string,prompt:string){
    const base=siteRef.current
    try{const decision=planImageAppearanceEdit(base,id,prompt);if(!decision.plan)return {ok:false,message:decision.question}
      // A named exact current image goes through the same typed Neo worker as chat.
      return await executeTypedGraphEdit(base,decision.plan,prompt)
    }catch{return {ok:false,message:'I could not check this image in the current draft. Select it again and retry.'}}
  }
  function runPrompt(rawText: string, overrideItems?: SelectedElement[], options?: { autoApply?: boolean }) {
    const incoming=rawText.trim()
    const enhanced=enhancedBuilderDraft.current
    const normalized=resolveBuilderEditBrief(incoming,siteRef.current,overrideItems??selectedItems,enhanced?.brief,Boolean(enhanced&&enhanced.owner===(auth.currentUser?.uid??null)&&enhanced.projectId===activeProjectIdRef.current&&enhanced.version===currentRef.current&&enhanced.site===canonicalJson(siteRef.current)))
    if(normalized.reason){setNotice(normalized.reason);return}
    const text=normalizeDojoAddress(normalized.text??incoming)
    if (!text) return
    if(activeRun||localBuildBusy||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current){setNotice('Wait for the current request to finish. Your draft is unchanged.');return}
    const component=planComponentCodeRequest(text)
    if(component){setPrompt('');if(component.kind==='clarify'){setMessages(prev=>[...prev,{prompt:incoming,reply:component.question}]);return}
     const owner=auth.currentUser,project=activeProjectIdRef.current,version=currentRef.current,base=siteRef.current,c=new AbortController();localBuildLock.current=true;setLocalBuildBusy(true);const current=()=>auth.currentUser===owner&&activeProjectIdRef.current===project&&currentRef.current===version&&siteRef.current===base&&!c.signal.aborted
     setMessages(prev=>[...prev,{prompt:incoming,reply:'Dojo planned '+component.graph.leaves.length+' reusable source leaves. Neo workers are writing the component.'}])
     void import('./runNeoComponentGraph').then(m=>m.runNeoComponentGraph(base,project,version,owner?.uid??null,component.graph,current,c.signal,undefined,event=>{if(current())setMessages(prev=>[...prev,{prompt:'',reply:event.message,speaker:event.speaker}])})).then(output=>{if(current()){const placement:ComponentPlacement={id:'generated-'+component.graph.component.toLowerCase(),pageId:getActivePage(base).id,graph:component.graph,receiptDigest:output.report.planDigest};if(!validComponentPlacement(placement)||(base.generatedComponents??[]).some(p=>p.id===placement.id)){setMessages(prev=>[...prev,{prompt:'',reply:'The component name is already used or the graph did not qualify. No draft changed.'}]);return}commitSite({...base,generatedComponents:[...(base.generatedComponents??[]),placement]},'Added reusable component '+component.graph.component,'Dojo / Neo','Actual scoped worker leaf receipts for generated source modules; rendered draft, not published.');setMessages(prev=>[...prev,{prompt:'',reply:'Neo produced '+output.files.length+' modular code leaves and added the reusable component to this page’s dependency graph. Nothing has been published.'}])}}).catch(e=>{if(current())setMessages(prev=>[...prev,{prompt:'',reply:e instanceof Error?e.message:'Component code generation unavailable.'}])}).finally(()=>{localBuildLock.current=false;setLocalBuildBusy(false)});return}
    if(asksEngineeringNotes(text)){setMessages(prev=>[...prev,{prompt:incoming,reply:dojoEngineeringNotesReply(),versionIndex:currentRef.current}]);setPrompt('');return}
    if(hasDraft&&!pendingAttachment&&!repairDraftRef.current&&isGraphPairRequest(text)){void startGraphPair(text,[...(overrideItems??selectedItems)],true,incoming);return}

    if(isGithubAuditRequest(text)&&!pendingAttachment&&!(overrideItems??selectedItems).length&&!repairDraftRef.current){
      const intent=parseGithubAuditIntent(text);
      if(!intent){setMessages(prev=>[...prev,{prompt:text,reply:'Enter the exact public repository, for example “Audit GitHub owner/repository” or “Audit GitHub owner/repository #38”. This only reads public metadata.'}]);setPrompt('');return}
      const user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current;
      if(owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){setNotice('Verify your current workspace first. Your prompt is unchanged.');return}
      const currentScope=()=>auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version;
      const controller=new AbortController(),cancelIfHidden=()=>{if(document.visibilityState!=='visible')controller.abort()};document.addEventListener('visibilitychange',cancelIfHidden);
      localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Dojo is inspecting public GitHub checks…');setMobilePanel('chat');setPrompt('');
      void (async()=>{try{const receipt=await runGithubAudit(intent,controller.signal);if(currentScope()&&!controller.signal.aborted)setMessages(prev=>[...prev,{prompt:text,reply:githubAuditReply(receipt),githubAuditReceipt:receipt}]);}catch(e){if(currentScope())setMessages(prev=>[...prev,{prompt:text,reply:e instanceof Error?e.message:'GitHub audit unavailable. Nothing changed.'}])}finally{document.removeEventListener('visibilitychange',cancelIfHidden);localBuildLock.current=false;setLocalBuildBusy(false)}})();return
    }

    const tutorialCommand=parseTutorialSkillCommand(text)
    if(tutorialCommand&&!pendingAttachment&&!repairDraftRef.current&&!(overrideItems??selectedItems).length&&hasDraft){
      const user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,base=siteRef.current,basis=canonicalJson(base)
      if(!goalPassOwnerReady(owner)){setNotice('Verify the current draft first. Your prompt is unchanged.');return}
      const controller=new AbortController(),hidden=()=>{if(document.visibilityState!=='visible')controller.abort()};document.addEventListener('visibilitychange',hidden)
      const currentScope=()=>!controller.signal.aborted&&auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version&&canonicalJson(siteRef.current)===basis
      localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Dojo is assigning Neo tutorial skill work…');setPrompt('');setMobilePanel('chat')
      void(async()=>{try{
       const scope=await techniqueScope(owner,project)
       if(tutorialCommand.kind==='reference'){
        const study=await intakeTutorialReference(scope,tutorialCommand.url,controller.signal)
        if(currentScope())setMessages(prev=>[...prev,{prompt:text,reply:'I retained '+study.job.title+' as an individual Neo study graph. Public reference metadata only; source rights and executable reconstruction are not verified.',tutorialStudy:{reference:study.job.reference,logicalInstanceId:study.job.logicalInstanceId,graph:study.graph}}])
       }else{
        const page=getActivePage(base),target=page.sections.includes('hero')?page:base.pages?.find(p=>p.sections.includes('hero'))
        if(!target)throw Error('Technique hero target unavailable.')
        const result=await applyVerifiedHeroTrace(base,target.id,scope,controller.signal)
        if(currentScope()){
         commitSite(result.site,'Applied verified original hero trace','Dojo / Neo','Independent numeric and exact rendered composition passed. No tutorial completion or release claimed.','leaf-neo-hero-trace')
         setMessages(prev=>[...prev,{prompt:text,reply:(result.reused?'I reused the retained original Neo recipe without recomputing it. ':'Neo qualified the original numeric recipe. ')+ 'The sampled-path technique is now rendered on '+target.name+'. The decorative trace uses local numeric output with reduced-motion support. Existing content was preserved. This is not a completed tutorial reconstruction.',versionIndex:currentRef.current,tutorialStudy:{reference:'OurStudio original',logicalInstanceId:result.jobId,graph:result.graph.map(n=>({...n,state:'verified' as const}))}}])
        }
       }
      }catch(e){if(currentScope())setMessages(prev=>[...prev,{prompt:text,reply:e instanceof Error?e.message:'Tutorial dependency unavailable. Your draft is unchanged.'}])}finally{document.removeEventListener('visibilitychange',hidden);localBuildLock.current=false;setLocalBuildBusy(false)}})();return
    }

    if(isAxiomChatCommand(text)&&!pendingAttachment&&!(overrideItems??selectedItems).length&&!repairDraftRef.current){
      const request=parseAxiomChatCommand(text)
      if(!request){setMessages(prev=>[...prev,{prompt:text,reply:specialistHelp}]);setPrompt('');setMobilePanel('chat');return}
      const user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current
      if(owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){setNotice('Verify your current workspace first. Your prompt is unchanged.');return}
      let foreground=true
      const cancelIfHidden=()=>{if(document.visibilityState!=='visible')foreground=false}
      document.addEventListener('visibilitychange',cancelIfHidden)
      const currentScope=()=>foreground&&auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version
      localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Dojo is running the installed Axiom model…');setMobilePanel('chat');setPrompt('')
      void (async()=>{try{const receipt=await runAxiomChat(request,currentScope);if(currentScope())setMessages(prev=>[...prev,{prompt:text,reply:axiomChatReply(receipt),axiomChatReceipt:receipt}])}catch(e){if(currentScope())setMessages(prev=>[...prev,{prompt:text,reply:e instanceof Error?e.message:'Local model execution did not finish. Your draft is unchanged.'}])}finally{document.removeEventListener('visibilitychange',cancelIfHidden);localBuildLock.current=false;setLocalBuildBusy(false)}})();return
    }

    // A whole-site repair request uses the same bounded, independently
    // verified executor as Check & Fix. Do this before narrow edit parsing,
    // which cannot infer a single element from an intentionally broad goal.
    const siteRepair=siteRepairChatIntent(text)
    if(siteRepair&&!pendingAttachment&&!repairDraftRef.current&&hasDraft){
      const selection=overrideItems??selectedItems,base=siteRef.current
      const graph=buildDependencyMap(base,undefined,responsiveEvidenceRef.current)
      const explicitlyWholeSite=/\b(?:site|website|draft|everything|all)\b/i.test(text)
      if(selection.length&&!explicitlyWholeSite&&siteRepair==='repair'){
        const nodeIds=selectedRepairIds(base,graph,selection)
        if(!nodeIds.length){setMessages(prev=>[...prev,{prompt:text,reply:'The selected element has no measured repair I can apply. What looks wrong with '+selection.map(item=>item.label).join(', ')+'? Your draft is unchanged.'}]);setPrompt('');setMobilePanel('chat');return}
        void executeSiteNeoDag('repair',{source:'chat',text,submittedPrompt:incoming,scopeLabel:'selected elements',nodeIds});return
      }
      if(!selection.length||explicitlyWholeSite||siteRepair==='audit'){
        void executeSiteNeoDag(siteRepair,{source:'chat',text,submittedPrompt:incoming,...(siteRepair==='audit'?{quality:true}:{scopeLabel:'the current website'})});return
      }
    }
    const compound=compoundRepairIntent(text)
    if(compound&&!pendingAttachment&&!repairDraftRef.current&&!(overrideItems??selectedItems).length&&hasDraft){
      const notes=[...(compound.brand?[compound.brand===siteRef.current.title||compound.brand===activeProject.name?'The requested brand name is already present.':'Brand name requested: '+compound.brand+'. The exact rename is a separate verified leaf; no name was assumed or overwritten.']:[]),...compound.needs.map(goal=>'I cannot yet verify '+goal.goal+'. No replacement was made.')]
      void executeGoalPass(text,{kind:'repair',repair:'all'},undefined,notes.join(' '),incoming);setMobilePanel('chat');return
    }
    if(isNextPillQuestion(text)&&hasDraft&&!pendingAttachment&&!repairDraftRef.current){
      const base=siteRef.current,page=getActivePage(base),graph=checklistGraph??buildDependencyMap(base),suggestions=builderComposerDrafts(base,checklist,overrideItems??selectedItems,'unknown',graph)
      const labels=suggestions.filter(s=>s.key!=='features:catalog').slice(0,4).map(s=>s.label)
      setMessages(prev=>[...prev,{prompt:text,reply:'For '+page.name+', I recommend '+(labels.length?labels.join('; '):'Add New Features')+'. These suggestions reflect the current graph and can prefill one exact next task. Add New Features stays last. Nothing is sent or changed until you choose and send a request.'}]);setPrompt('');setMobilePanel('chat');return
    }
    const evidenceQuestion=classifyEvidenceQuestion(text,siteRef.current,(overrideItems??selectedItems).length>0)
    if(evidenceQuestion.kind==='greeting'&&!pendingAttachment&&!repairDraftRef.current){
      const graph=buildDependencyMap(siteRef.current,undefined,responsiveEvidenceRef.current)
      setMessages(prev=>[...prev,{prompt:text,reply:'Hi, I’m Dojo. '+(hasDraft?'I’m looking at your '+getActivePage(siteRef.current).name+' page. The current draft has '+graph.errorCount+' errors and '+graph.warningCount+' warnings.':'Tell me what you want to build.')+' Ask me about this draft or a public topic.'}]);setPrompt('');setMobilePanel('chat');return
    }
    if(evidenceQuestion.kind!=='none'&&evidenceQuestion.kind!=='greeting'&&!pendingAttachment&&!repairDraftRef.current&&!isTodoListRequest(text)&&!isQualityRequest(text)){
      if(evidenceQuestion.kind==='blocked'){setMessages(prev=>[...prev,{prompt:text,reply:evidenceQuestion.reason}]);setPrompt('');return}
      const user=auth.currentUser,owner=user?.uid??null,project=activeProjectIdRef.current,version=currentRef.current
      if(owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){setNotice('Verify your current workspace first. Your prompt is unchanged.');return}
      const currentScope=()=>auth.currentUser===user&&activeProjectIdRef.current===project&&currentRef.current===version
      const controller=new AbortController();const cancelIfHidden=()=>{if(document.visibilityState!=='visible')controller.abort()};document.addEventListener('visibilitychange',cancelIfHidden)
      const basis=siteRef.current
      const selection=(overrideItems??selectedItems).map(x=>x.id)
      const localGraph=evidenceQuestion.kind==='site'?buildDependencyMap(basis,undefined,responsiveEvidenceRef.current):null
      const requestedRepair=evidenceQuestion.kind==='site'&&evidenceQuestion.repair&&localGraph?resolveEvidenceRepair(text,evidenceQuestion.repair,basis,localGraph,selection):null
      if(requestedRepair?.ambiguous){setMessages(prev=>[...prev,{prompt:text,reply:'I could not find one matching page in this draft. Available pages: '+(basis.pages??[]).map(p=>p.name).join(', ')+'. Which one needs repair? No change made.'}]);setPrompt('');return}
      if(requestedRepair&&localGraph){
        const nodeIds=requestedRepair.nodeIds.filter(id=>{
          const node=localGraph.nodeMap[id]
          return /^leaf-[a-z0-9-]{1,150}$/.test(id)&&!!node?.elementId&&node.issues.length>0&&node.issues.every(i=>['FONT_SIZE_BOUNDS','CONTRAST_FAIL','CONTRAST_LOW'].includes(i.code))
        }).slice(0,16)
        if(nodeIds.length){void executeSiteNeoDag('repair',{source:'chat',text,submittedPrompt:incoming,scopeLabel:requestedRepair.pageName??'selected elements',nodeIds:requestedRepair.nodeIds});return}
      }
      if(requestedRepair&&!requestedRepair.nodeIds.length){setMessages(prev=>[...prev,{prompt:text,reply:'I inspected '+(requestedRepair.pageName??'the selected elements')+'. The current dependency graph shows no failing leaf in that scope. Tell me what looks wrong and I can check that exact behavior; no change was made.'}]);setPrompt('');return}
      localBuildLock.current=true;setLocalBuildBusy(true);setNotice(evidenceQuestion.kind==='site'?'Dojo is checking the current site graph…':'Dojo is researching public sources…');setMobilePanel('chat');setPrompt('')
      void (async()=>{try{
        if(evidenceQuestion.kind==='site'){
          const snapshot=snapshotSiteEvidence(basis.title,localGraph!)
          const scopedSnapshot=requestedRepair?{...snapshot,nodes:snapshot.nodes.filter(n=>requestedRepair.nodeIds.includes(n.id))}:snapshot
          const receipt=await runDojoSiteEvidence(evidenceQuestion.question,scopedSnapshot,requestedRepair?.nodeIds??selection,controller.signal)
          if(currentScope()&&!controller.signal.aborted)setMessages(prev=>[...prev,{prompt:text,reply:(requestedRepair?'I inspected '+(requestedRepair.pageName??'the selected elements')+'; '+requestedRepair.nodeIds.length+' failing dependencies are in this scope. ':'')+receipt.summary,siteEvidenceReceipt:receipt}])
        }else{
          const receipt=await runDojoResearch(evidenceQuestion.intent,controller.signal)
          if(currentScope()&&!controller.signal.aborted)setMessages(prev=>[...prev,{prompt:text,reply:researchReply(receipt),researchReceipt:receipt}])
        }
      }catch(e){if(currentScope()&&!controller.signal.aborted)setMessages(prev=>[...prev,{prompt:text,reply:e instanceof Error?e.message:'Dependency Neo evidence retrieval did not finish. Your draft is unchanged.'}])}finally{document.removeEventListener('visibilitychange',cancelIfHidden);localBuildLock.current=false;setLocalBuildBusy(false)}})();return
    }

    if(!pendingAttachment&&!repairDraftRef.current&&hasDraft&&(isQualityRequest(text)||isFeaturesRequest(text)||isFixSelected(text))){
      const pageSelection=overrideItems??selectedItems,base=siteRef.current,graph=checklistGraph??buildDependencyMap(base),owner=auth.currentUser?.uid??null;
      if(activeProjectIdRef.current!==checklist.projectId||currentRef.current!==checklist.revision||owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){setNotice('The draft changed. Reopen the current page.');return}
      if(isFixSelected(text)){
        const nodeIds=selectedRepairIds(base,graph,pageSelection);
        if(nodeIds.length){void executeGoalPass(text,{kind:'repair',repair:'all',nodeIds},undefined,undefined,incoming);return}
        setMessages(prev=>[...prev,{prompt:text,reply:'No eligible deterministic repair is recorded on the selected element. Select a measured invalid leaf or request a site quality review.'}]);
      }else if(isQualityRequest(text)){
        void executeSiteNeoDag('audit',{source:'chat',text,submittedPrompt:incoming,quality:true});return
      }else{
        const available=availableFeaturePrompts(base);setMessages(prev=>[...prev,{prompt:text,reply:available.length?'Available new draft features: '+available.map(x=>x.name).join(', ')+'. Choose one by typing its exact Add command. Owner records and any live service connections still require verification.':'All currently qualified draft feature recipes are installed, excluded or awaiting an owner decision. No feature was added.',featureSuggestions:available,versionIndex:currentRef.current}]);
      }
      setPrompt('');setMobilePanel('chat');return
    }
    const requirementReview=matchRequirementReview(text,siteRef.current,checklist,checklistGraph)
    if(!requirementReview&&!/^(?:add|create|make) (?:an? |the )?(?:about(?: us)?|contact) (?:section|page)\b/i.test(text)&&OWNER_LOCAL_ONLY&&guest&&!auth.currentUser&&siteRef.current.sourceKind==='axiom.local-preview.v2'&&!pendingAttachment&&!(overrideItems??selectedItems).length){
      const plan=planLocalCapabilityBrief(text)
      if(plan.requested.length||plan.excluded.length||plan.uncertain.length||plan.blocked.length){
        const unresolved=plan.uncertain.length||plan.blocked.length
        const reply=unresolved?'Some requested effects need clarification or are not qualified yet. Nothing was applied.':plan.requested.length?'Dojo can build the explicitly requested local capability graph. Review and verify it for this exact draft.':'Those effects remain excluded. Nothing was applied.'
        setMessages(prev=>[...prev,{prompt:text,reply,localCapabilityPlan:true}])
        setPrompt('');setMobilePanel('chat');return
      }
    }

    const repairDraft=repairDraftRef.current
    if(!repairDraft&&!activeRun&&!localBuildBusy&&!pendingAttachment&&!(overrideItems??selectedItems).length&&isTodoListRequest(text)&&(auth.currentUser?.uid??null)===(authUser?.uid??null)){
      setRequestedTodo({projectId:activeProjectIdRef.current,revision:currentRef.current,owner:authUser?.uid??null})
      setPrompt('');setMobilePanel('chat');requestAnimationFrame(()=>requestAnimationFrame(()=>{if(chat.current)chat.current.scrollTop=chat.current.scrollHeight}))
      return
    }
    if(!repairDraft){
      const pending=localMessagesRef.current.findIndex(m=>m.repairQuestion&&!m.clarifySubmitted&&m.clarifyingQuestions?.length&&resolveRepairQuestion(siteRef.current,activeProjectIdRef.current,currentRef.current,m.repairQuestion))
      if(pending>=0){revealMapQuestion(pending);setNotice('Answer or cancel the current dependency question first. Your unsent prompt is preserved.');return}
    }
    if(repairDraft){
      if(repairDraft.nodeId===BRAND_KIT_LEAF){void openGuidedBrandKit();return}
      if(activeRun||localBuildBusy){setNotice('Wait for the current request before submitting this leaf.');return}
      if(text!==repairDraft.prompt){setNotice('Scoped repair prompt changed. Reopen the exact fix to answer that leaf.');repairDraftRef.current=null;return}
      const resolved=resolveRepairQuestion(siteRef.current,activeProjectIdRef.current,currentRef.current,repairDraft)
      if(!resolved){setNotice('This leaf or revision changed. Open its current fix again.');repairDraftRef.current=null;return}
      setPrompt('');repairDraftRef.current=null
      setMessages(prev=>[...prev,{prompt:text,reply:'This exact dependency requires your answer. No assumed value has been applied.',repairQuestion:repairDraft,clarifyingQuestions:[{question:resolved.question.question,options:[],depNodeId:resolved.node.id,detail:resolved.question.detail}]}])
      return
    }
    const snapshotItems = overrideItems ? [...overrideItems] : [...selectedItems]
    const snapshotSite = siteRef.current

    const releaseAction=detectReleaseChatAction(text,snapshotItems.length>0)
    if(releaseAction){
      setPrompt('');setMobilePanel('chat')
      if(snapshotSite.buildPhase==='awaiting-clarification'){setMessages(prev=>[...prev,{prompt:text,reply:'Complete the required details and approve a draft before reviewing publishing.'}]);return}
      setMessages(prev=>[...prev,{prompt:text,reply:'Review the exact current revision and publishing requirements. No purchase or publication has been requested from a provider.',releaseChatAction:{kind:releaseAction,projectId:activeProjectIdRef.current,versionIndex:currentRef.current}}]);return
    }

    // A generated review prompt is an explicit request to inspect the exact current
    // missing dependency, not an instruction to invent copy or call a remote model.
    if(requirementReview){
      const node=requirementReview.node,owner=auth.currentUser?.uid??null
      if((snapshotItems.length&&!(snapshotItems.length===1&&snapshotItems[0].id===node?.elementId))||pendingAttachment||!hasDraft||!node||activeProjectIdRef.current!==checklist.projectId||currentRef.current!==checklist.revision||owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){
        setNotice('The exact current requirement could not be confirmed. Reopen its current suggestion; your draft is unchanged.');return
      }
      if(node.id===BRAND_KIT_LEAF||node.id==='leaf-brand-logo'){setPrompt('');void openGuidedBrandKit();return}
      if(guest&&!auth.currentUser&&typedRepairQuestionKind(node)){setPrompt('');openMapOwnerInput(node.id);return}
      const pageId=node.pageId??getActivePage(snapshotSite).id
      if(node.elementId&&['hero-title','hero-subtitle','footer-brand','about-body','footer-tagline'].includes(node.elementId)&&node.issues.some(i=>i.code==='EMPTY_COPY')&&graphSelectionShape(buildElementGraph(snapshotSite),node.elementId,pageId)?.kind==='text'){
        setMessages(prev=>[...prev,{prompt:text,reply:'What exact text should be used for '+node.label+'? Enter it in the existing text editor. Nothing has been changed.'}]);setPrompt('');handleInspectFromDepMap(node.elementId,pageId,'content');return
      }
      setMessages(prev=>[...prev,{prompt:text,reply:node.label+' needs your exact input. '+node.issues[0].message+' The current workspace does not have a qualified answer adapter for this requirement. No change was made; review the existing dependency map.'}]);setPrompt('');setMobilePanel('chat');return
    }

    // Use the same exact preview-first workflow from an empty builder composer.
    if (snapshotSite.buildPhase === 'awaiting-clarification') {
      if(!localMessagesRef.current.length&&!pendingAttachment&&!snapshotItems.length&&generalNewSiteScope(originalLocalPrompt(text))){
        startFirstDraftPair(text,activeProjectIdRef.current,auth.currentUser?.uid??null);return
      }
      runPlanFlow('auto', 'new-site', text)
      return
    }

    // Only an unchanged, still-current draft can open a requirement on Send.
    // Clicking the suggestion itself only fills the composer.
    if (!snapshotItems.length && !pendingAttachment && !overrideItems && hasDraft) {
      const suggestion = builderDraftOptions.find(d => d.prompt === text)
      const action = suggestion && builderNextActions(checklist).find(a => a.key === suggestion.key)
      if (action && action.item.action?.kind === 'map') {
        const node = checklistGraph?.nodeMap[action.item.action.nodeId]
        if (!node?.issues.length || activeProjectIdRef.current !== checklist.projectId ||
            currentRef.current !== checklist.revision || (auth.currentUser?.uid ?? null) !== (authUser?.uid ?? null)) return
        if (node.id === BRAND_KIT_LEAF || node.id === 'leaf-brand-logo') {
          setPrompt('')
          void openGuidedBrandKit()
          return
        }
        if (node.elementId && ['hero-title','hero-subtitle','footer-brand','about-body','footer-tagline'].includes(node.elementId)) {
          const pageId = node.pageId ?? getActivePage(snapshotSite).id
          if (graphSelectionShape(buildElementGraph(snapshotSite),node.elementId,pageId)?.kind === 'text') {
            setPrompt('')
            handleInspectFromDepMap(node.elementId,pageId,'content')
            return
          }
        }
        if (guest && typedRepairQuestionKind(node)) {
          setPrompt('')
          openMapOwnerInput(node.id)
          return
        }
      }
    }

    if(!pendingAttachment&&snapshotSite.logo&&!snapshotItems.length&&/^(?:please )?rename (?:the )?site to (?:"[^"\n]+"|“[^”\n]+”)[.!]?$/i.test(text)){
      setNotice('This site has a custom logo. Review its brand kit before changing the public text name. Nothing was changed.');return
    }
    const nameEdit=!pendingAttachment&&previewNameEdit(snapshotSite,activeProject.name,snapshotItems,text)
    if(nameEdit){
      // The authenticated branch uses only the existing owner-direct CAS and
      // verified readback. It cannot write guest storage or release namespaces.
      if(!guest||authUser||auth.currentUser){
        const user=auth.currentUser,project=activeProjectIdRef.current,version=currentRef.current,basis=JSON.stringify(snapshotSite)
        if(!user||authUser?.uid!==user.uid||!verifiedAccountReady||!cloudHydratedRef.current||firebaseTarget.mode!=='staging'||firebaseTarget.draftStorage!=='firebase-owner-direct'||ownerNameSave.current){setNotice('Verify the exact private owner workspace before renaming. No name changed.');return}
        const latestRecord=()=>{const data=cloudSnapshotRef.current,p=data.projects.find(p=>p.id===project);return p&&activeProjectIdRef.current===project?{...p,versions:data.versions,current:data.current,messages:data.messages}:null}
        const original=latestRecord(),expected=acknowledgedCloud.current.get(project)
        if(!original||original.name!==nameEdit.oldName||!expected||conflicts.current.has(project)||confirmed.current.get(project)!==draftContent(original)){setNotice('Wait for the current private site to finish saving before renaming. Your prompt is unchanged.');return}
        const originalContent=draftContent(original),lock={owner:user,project}
        const currentScope=()=>{const latest=latestRecord();return auth.currentUser===user&&cloudHydratedRef.current&&activeProjectIdRef.current===project&&currentRef.current===version&&JSON.stringify(siteRef.current)===basis&&!!latest&&draftContent(latest)===originalContent&&!conflicts.current.has(project)}
        localBuildLock.current=true;setLocalBuildBusy(true);ownerNameSave.current=lock;setNotice('Checking the exact site name on this device…')
        void(async()=>{
          let attempted=false
          try{
            const run=await runLocalNameEdit(snapshotSite,original.name,snapshotItems,text,nameEdit,project,version,user.uid)
            if(!currentScope())return
            const work=cloudWrites.current.catch(()=>{}).then(async()=>{
              if(!currentScope()||confirmed.current.get(project)!==originalContent||acknowledgedCloud.current.get(project)!==expected)throw Error('The confirmed private revision changed. Your prompt is unchanged.')
              return saveVerifiedOwnerName({...original,cloudRevision:expected},user.uid,run.edit,run.execution,text,currentScope,async next=>{attempted=true;setCloudStatus('syncing');return saveCloudProject(user,next)})
            })
            cloudWrites.current=work
            const result=await work
            if(auth.currentUser!==user)return
            const saved=result.record
            confirmed.current.set(project,draftContent(saved));acknowledgedCloud.current.set(project,saved.cloudRevision!)
            if(!result.scopeCurrent||!currentScope()){
              conflicts.current.add(project);recordCloudFailure('save',Error('Private draft changed during the confirmed rename; reopen the saved workspace.'),project)
              if(activeProjectIdRef.current===project)setNotice('The private rename was saved, but this editor changed. Reopen your saved site before another edit.');return
            }
            const nextSite=saved.versions[saved.current].site
            queuePixelWave(siteRef.current,nextSite);versionsRef.current=saved.versions;currentRef.current=saved.current;siteRef.current=nextSite
            setProjects(prev=>prev.map(p=>p.id===project?saved:p));setHoverPreviewSite(null);setVersions(saved.versions);setCurrent(saved.current);setMessages(saved.messages);setWavePulse(p=>p+1)
            setPrompt(previous=>previous.trim()===incoming||normalizeDojoAddress(previous)===text?'':previous);setMobilePanel('preview');setNotice('Renamed site and brand · private save confirmed');settleCloudPhase('save',undefined,project);addLog('info','Dojo local name','Exact private site name and visible text brand saved; no release changed.','site-root')
          }catch(error){if(auth.currentUser===user){if(attempted){conflicts.current.add(project);recordCloudFailure('save',error,project)}if(activeProjectIdRef.current===project)setNotice(error instanceof Error?error.message:'Private rename save could not be confirmed. Review the saved project before retrying.')}}
          finally{if(ownerNameSave.current===lock)ownerNameSave.current=null;localBuildLock.current=false;setLocalBuildBusy(false);if(auth.currentUser===user)reconnect(n=>n+1)}
        })();return
      }
      const project=activeProjectIdRef.current,version=currentRef.current,basis=JSON.stringify(snapshotSite),oldName=activeProject.name
      const currentScope=()=>!auth.currentUser&&activeProjectIdRef.current===project&&currentRef.current===version&&JSON.stringify(siteRef.current)===basis
      localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Checking the exact site name on this device…')
      void(async()=>{
        try{
          const run=await runLocalNameEdit(snapshotSite,oldName,snapshotItems,text,nameEdit,project,version,null)
          if(!currentScope())return
          const stored=loadProjectsState(),record=stored.projects.find(p=>p.id===project)
          if(stored.activeId!==project||!record||record.name!==oldName||record.current!==version||JSON.stringify(record.versions[version]?.site)!==basis||JSON.stringify(record.versions)!==JSON.stringify(versionsRef.current)||JSON.stringify(record.messages)!==JSON.stringify(localMessagesRef.current))throw Error('The saved project changed. Your prompt is unchanged; reopen the current draft.')
          const nextSite=applyNameProposal(snapshotSite,run.edit),previous=versionsRef.current[version]?.capabilityBindings
          const nextVersions=[...versionsRef.current,{site:nextSite,label:'Renamed site and brand',time:formatTime(),elementGraph:elementGraphReference(),...(previous?{capabilityBindings:previous}:{})}]
          const priorMessages=localMessagesRef.current,nextMessages=timestampAppendedMessages(priorMessages,[...priorMessages,{prompt:text,reply:`Renamed this draft and its text brand to ${run.edit.name}. The headline, page paths and any published link are unchanged. Local CPU Neo checked the name and Dojo verified its renderer.`,versionIndex:nextVersions.length-1,localNameExecution:run.execution}],Date.now())
          const nextRecord={...record,name:run.edit.name,versions:nextVersions,current:nextVersions.length-1,messages:nextMessages,updatedAt:new Date().toISOString()}
          const nextRecords=stored.projects.map(p=>p.id===project?nextRecord:p)
          saveProjectsState(nextRecords,project)
          const readback=loadProjectsState(),saved=readback.projects.find(p=>p.id===project)
          if(readback.activeId!==project||JSON.stringify(saved)!==JSON.stringify(nextRecord))throw Error('Exact private rename save could not be confirmed. Review the saved project before retrying.')
          queuePixelWave(siteRef.current,nextSite);versionsRef.current=nextVersions;currentRef.current=nextVersions.length-1;siteRef.current=nextSite
          setProjects(readback.projects);setHoverPreviewSite(null);setVersions(nextVersions);setCurrent(nextVersions.length-1);setMessages(nextMessages);setWavePulse(p=>p+1)
          setPrompt(previous=>previous.trim()===incoming||normalizeDojoAddress(previous)===text?'':previous);setMobilePanel('preview');setNotice('Renamed site and brand');addLog('info','Dojo local name','Exact site name and visible text brand saved; no release changed.','site-root')
        }catch(err){if(currentScope())setNotice(err instanceof Error?err.message:'Local name verification unavailable. Your prompt is unchanged.')}
        finally{localBuildLock.current=false;setLocalBuildBusy(false)}
      })();return
    }

    const styleEdit = !pendingAttachment && previewStyleEdit(snapshotSite,snapshotItems,text)
    if(styleEdit){
      const ownerUser=auth.currentUser,owner=ownerUser?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,basis=JSON.stringify(snapshotSite)
      if(owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){setNotice('Verify the current owner workspace before editing. Your prompt is unchanged.');return}
      const currentScope=()=>auth.currentUser===ownerUser&&activeProjectIdRef.current===project&&currentRef.current===version&&JSON.stringify(siteRef.current)===basis&&(!owner||cloudHydratedRef.current)
      localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Checking the exact color edit on this device…')
      void (async()=>{
        try{
          const run=await runLocalStyleEdit(snapshotSite,snapshotItems,text,styleEdit,project,version,owner)
          if(!currentScope())return
          updateElementStyle(run.edit.id,{color:run.edit.value},getElementLabel(run.edit.id))
          setPrompt(previous=>previous.trim()===incoming||normalizeDojoAddress(previous)===text?'':previous);setMobilePanel('preview')
          setMessages(prev=>[...prev,{prompt:text,reply:`Updated the ${getElementLabel(run.edit.id).toLowerCase()} color in your draft. Local CPU Neo checked the exact color and Dojo verified its renderer. You can undo this change.`,versionIndex:currentRef.current,localStyleExecution:run.execution}])
        }catch(err){if(currentScope())setNotice(err instanceof Error?err.message:'Local color verification unavailable. Your prompt is unchanged.')}
        finally{localBuildLock.current=false;setLocalBuildBusy(false)}
      })()
      return
    }

    const copyEdit = !pendingAttachment && previewCopyEdit(snapshotSite, snapshotItems, text)
    if (copyEdit) {
      const ownerUser=auth.currentUser,owner=ownerUser?.uid??null,project=activeProjectIdRef.current,version=currentRef.current,basis=JSON.stringify(snapshotSite)
      if(owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){setNotice('Verify the current owner workspace before editing. Your prompt is unchanged.');return}
      const currentScope=()=>auth.currentUser===ownerUser&&activeProjectIdRef.current===project&&currentRef.current===version&&JSON.stringify(siteRef.current)===basis&&(!owner||cloudHydratedRef.current)
      localBuildLock.current=true;setLocalBuildBusy(true);setNotice('Checking the literal text edit on this device…')
      void (async()=>{
        try{
          const run=await runLocalCopyEdit(snapshotSite,snapshotItems,text,copyEdit,project,version,owner)
          if(!currentScope())return
          updateElementText(run.edit.id,run.edit.text)
          setPrompt(previous=>previous.trim()===incoming||normalizeDojoAddress(previous)===text?'':previous)
          setMobilePanel('preview')
          setMessages(prev=>[...prev,{prompt:text,reply:`Updated the ${getElementLabel(run.edit.id).toLowerCase()} in your draft. Local CPU Neo checked this exact text replacement; Dojo verified it. You can undo this change.`,versionIndex:currentRef.current,localCopyExecution:run.execution}])
        }catch(err){if(currentScope())setNotice(err instanceof Error?err.message:'Local text verification unavailable. Your prompt is unchanged.')}
        finally{localBuildLock.current=false;setLocalBuildBusy(false)}
      })()
      return
    }

    let graphEdit:ReturnType<typeof planDojoGraphEdit>=null
    if(!pendingAttachment&&hasDraft){try{graphEdit=planDojoGraphEdit(snapshotSite,snapshotItems,text)}catch{graphEdit={question:'I could not inspect the current element graph. Reopen the current page or choose another exact element.'}}}
    if(graphEdit?.plan){void executeTypedGraphEdit(snapshotSite,graphEdit.plan,text,incoming);return}
    if(graphEdit?.question){setPrompt('');setMobilePanel('chat');setMessages(prev=>[...prev,{prompt:text,reply:graphEdit.question+' Your draft is unchanged.'}]);return}

    const goalPass=!pendingAttachment&&!snapshotItems.length&&hasDraft?parseGoalPass(text,snapshotSite):null
    if(goalPass){void executeGoalPass(text,goalPass,undefined,undefined,incoming);return}

    const socialNetworks=detectFooterSocialRequest(text,snapshotItems.length>0)
    if(socialNetworks!==null){
      setPrompt('');setMobilePanel('chat')
      const links=normalizeFooterSocialLinks(snapshotSite.footerSocialLinks)
      for(const platform of socialNetworks)if(!links.some(l=>l.platform===platform))links.push({platform,url:''})
      if(!commitFooterSocialLinks(links))return
      setMessages(prev=>[...prev.map(m=>m.footerSocialRequest?.status==='pending'?{...m,footerSocialRequest:{...m.footerSocialRequest,status:'cancelled' as const}}:m),{prompt:text,reply:'Choose the social platforms and enter their actual profile URLs. Requested links remain unresolved until valid; no profiles are guessed.',footerSocialRequest:{projectId:activeProjectIdRef.current,versionIndex:currentRef.current,status:'pending',links}}])
      return
    }

    // Remove only a declared planning branch, never installed records.
    const planRemoval=!snapshotItems.length&&/^\s*(?:please\s+)?remove ([a-z][a-z0-9-]{0,47}) from (?:the )?plan[.!]?\s*$/i.exec(text)
    if(planRemoval&&snapshotSite.dojoIntent){
      const id=planRemoval[1].toLowerCase()
      setPrompt('')
      try{
        const scope=scopeForSite(snapshotSite)!
        if(scope.installed.includes(id))throw Error('This capability is installed. Review its removal and preserve its data separately.')
        const change=planCapabilityRemoval(scope,id)
        if(!change.allowed)throw Error(change.reason)
        const next={...snapshotSite,dojoIntent:{...change.scope,installed:[]}}
        commitSite(next,'Updated functional plan','Dojo','Removed only the requested planning branch; installed records unchanged.')
        setMessages(prev=>[...prev,{prompt:text,reply:'Removed '+id+' from the plan. No installed data or endpoints were changed.',versionIndex:currentRef.current}])
      }catch(err){setMessages(prev=>[...prev,{prompt:text,reply:err instanceof Error?err.message:'Review the exact capability in the map.'}])}
      return
    }
    const planAddition=!snapshotItems.length&&/^\s*(?:please\s+)?add ([a-z][a-z0-9-]{0,47}) to (?:the )?plan[.!]?\s*$/i.exec(text)
    if(planAddition&&snapshotSite.dojoIntent){
      const id=planAddition[1].toLowerCase()
      setPrompt('')
      if(!GENERAL_CAPABILITIES.some(c=>c.id===id)){
        setMessages(prev=>[...prev,{prompt:text,reply:'That capability needs a functional contract before Dojo can add it. Nothing was installed.'}]);return
      }
      const scope=scopeForSite(snapshotSite)!
      if(scope.requested.includes(id)||scope.installed.includes(id)){setMessages(prev=>[...prev,{prompt:text,reply:'That capability is already in the functional graph.'}]);return}
      const next={...snapshotSite,dojoIntent:{...scope,requested:[...scope.requested,id].sort(),installed:[],excluded:(scope.excluded??[]).filter(x=>x!==id),uncertain:(scope.uncertain??[]).filter(x=>x!==id),answers:[...(scope.answers??[]).filter(x=>x.id!==id),{id,decision:'include' as const}]}}
      commitSite(next,'Updated functional plan','Dojo','Declared a new capability and its dependent requirements; no endpoint connected.')
      setMessages(prev=>[...prev,{prompt:text,reply:'Added '+id+' to the plan, including its dashboard and prerequisite requirements. It is not installed or connected yet.',versionIndex:currentRef.current}])
      return
    }
    // Intercept modular lifecycle intents strictly inside Studio chat
    const intent = classifyChatIntent(text, snapshotSite, snapshotItems.length > 0)
    const existingBindings = versionsRef.current[currentRef.current]?.capabilityBindings
    if(intent.kind==='delete-module' && existingBindings?.active.some(b=>b.id===intent.module.id)){
      const sameType=(snapshotSite.modules??[]).filter(m=>m.type===intent.module.type && existingBindings.active.some(b=>b.id===m.id))
      if(sameType.length>1){
        const exact=sameType.filter(m=>text.toLowerCase().includes(m.name.toLowerCase())||text.toLowerCase().includes(m.id.toLowerCase()))
        if(exact.length!==1 || exact[0].id!==intent.module.id){setPrompt('');setMessages(prev=>[...prev,{prompt:text,reply:'Which exact capability should I remove? '+sameType.map(m=>m.name+' ('+m.id+')').join(', ')+'. Type its exact name or route.'}]);return}
      }
    }
    const removalId = intent.kind==='delete-module' && existingBindings?.active.some(b=>b.id===intent.module.id)
      ? intent.module.id
      : snapshotItems.length===0 && /^\s*(?:please\s+)?(?:remove|delete|uninstall)\s+(?:the\s+)?contact(?:\s+link)?[.!]?\s*$/i.test(text) && existingBindings?.active.some(b=>b.id==='contact-link') ? 'contact-link' : null
    if(removalId){
      setPrompt('');setMessages(prev=>[...prev,{prompt:text,reply:'Confirm removal of this local preview capability and its dependent UI. The prior configuration will be archived; no business records or cloud data will be deleted.',capabilityRemove:{id:removalId,projectId:activeProjectIdRef.current,versionIndex:currentRef.current,status:'pending'}}]);return
    }
    const installKind=detectInstallRequest(text,snapshotItems.length>0)
    if(installKind){
      setPrompt('');setMobilePanel('chat')
      setMessages(prev=>[...prev,{prompt:text,reply:'Dojo can assemble the verified local capability recipe after you answer the required questions. No production adapter is connected.',dependencyTimeline:{context:'capability-preview',state:'waiting',steps:['complete','waiting','pending','unavailable']},capabilityInstall:{kind:installKind,projectId:activeProjectIdRef.current,versionIndex:currentRef.current,status:'pending'}}]);return
    }

    if (intent.kind === 'delete-module') {
      const undoIdx = current
      let nextIntent:Site['dojoIntent']
      try{nextIntent=scopedModuleRemoval(snapshotSite,intent.module.id)}catch(err){setPrompt('');setMessages(prev=>[...prev,{prompt:text,reply:err instanceof Error?err.message:'Required dependency cannot be removed.'}]);return}
      const { site: prunedSite, removedModule, removedDependencyCount } = cascadeDeleteModule(snapshotSite, intent.module.id)
      if (removedModule) {
        setPrompt('')

        setSelectedItems([])
        commitSite(
          {...prunedSite,...(nextIntent?{dojoIntent:nextIntent}:{})},
          `Removed ${removedModule.name} (${removedDependencyCount} deps)`,
          'Cascade Delete',
          `Removed ${removedModule.name} and ${removedDependencyCount} connected dependencies cleanly.`,
          'site-root',
        )
        setNoticeUndoIndex(undoIdx)
        setNotice(`Removed ${removedModule.name} and ${removedDependencyCount} connected dependencies.`)
        setMessages(prev => [
          ...prev,
          {
            prompt: text,
            reply: `Removed ${removedModule.name} and ${removedDependencyCount} connected dependencies. App Core and your other pages were left untouched.`,
            siteSnapshot: prunedSite,
            versionIndex: versionsRef.current.length,
            deletedModule: {
              name: removedModule.name,
              dependencyCount: removedDependencyCount,
              undoVersionIndex: undoIdx,
            },
          },
        ])
        return
      }
    }
    if (intent.kind === 'new-site') {
      runPlanFlow('auto', 'new-site', text, intent.suggestedModuleType ?? undefined)
      return
    }
    if (intent.kind === 'add-module') {
      runPlanFlow('auto', 'add-module', text, intent.moduleType)
      return
    }

    // Intercept natural logo requests when no non-brand element is focused
    const wantsLogo =
      /\b(custom logo|new logo|create logo|make.*logo|brand mark|wordmark|logo options|a\/b logo)\b/i.test(text) &&
      (snapshotItems.length === 0 || snapshotItems.every(item => item.id === 'brand' || item.id === 'footer-brand'))

    if (wantsLogo) {
      setPrompt('')
      handleGenerateLogoPair({
        text: snapshotSite.textOverrides.brand || 'NORTHLINE',
        font: snapshotSite.logo?.kind === 'custom' ? snapshotSite.logo.font : 'manrope',
        accent: snapshotSite.logo?.kind === 'custom' ? snapshotSite.logo.accent : snapshotSite.accent,
        textColor: snapshotSite.logo?.kind === 'custom' ? snapshotSite.logo.textColor : '#ffffff',
      })
      return
    }

    // Intercept explicit AI image generation requests in chat (avoid hijacking general edit follow-ups)
    const wantsImageGen =
      /\b(generate|create|regenerate)\b.*\b(image|photo|picture|artwork)\b|\bai\s+(image|photo|picture)\b|\bnew\s+(hero|card)\s+(image|photo|picture)\b/i.test(text) &&
      !/\b(logo|wordmark|brand mark)\b/i.test(text)
    if (wantsImageGen) {
      const selectedMedia = snapshotItems.find(item => item.kind === 'media')
      const targetId = selectedMedia?.id ?? (/\bcard\b/i.test(text) ? `card-${snapshotSite.journeys[0]?.id || 'dolomites'}-img` : 'hero-img')
      const targetLabel = selectedMedia?.label ?? getElementLabel(targetId)
      setPrompt('')
      startAiImageTurn(text, targetId, targetLabel, 0)
      return
    }

    // Dojo owns the entire composer. Unsupported edits ask for exact input,
    // rather than routing private project state to the legacy always-503 API.
    const question=graphEdit?.question??(snapshotItems.length?'What should change in '+snapshotItems.map(item=>item.label).join(', ')+'?':'I could not identify a change I can verify on '+getActivePage(snapshotSite).name+'. What should look or work differently? For a site-wide repair, say “Check and fix”.')
    setPrompt('');setMobilePanel('chat');setMessages(prev=>[...prev,{prompt:text,reply:question+' Your draft is unchanged.'}])

  }

  // Index prompts are consumed once, only after the exact owner/project editor is mounted.
  useEffect(()=>{
    const handoff=homeHandoffRef.current
    if(!handoff||workspaceView!=='builder'||routeScene!=='settled'||activeRun)return
    if(handoff.projectId!==activeProjectId||(auth.currentUser?.uid??null)!==handoff.owner){
      homeHandoffRef.current=null;return
    }
    homeHandoffRef.current=null
    const project=projects.find(p=>p.id===handoff.projectId)
    if(!project)return
    const scoped={...project,versions,current,messages}
    if(homeRevisionKey(scoped)!==handoff.revisionKey){setPrompt(handoff.text);setNotice('The selected revision changed. Review your prompt before sending.');return}
    if(handoff.kind==='new'){
      if(messages.length||siteRef.current.buildPhase!=='awaiting-clarification'){setPrompt(handoff.text);setNotice('The draft changed. Review your saved brief before sending.');return}
      const blog=startBlog(siteRef.current,handoff.text)
      if(blog){
        commitSite({...blog,dojoIntent:generalNewSiteScope(originalLocalPrompt(handoff.text))??{kind:'website',requested:['blog'],installed:[],reviewIntent:true}},'Created blog draft','Local editor')
        setProjects(prev=>prev.map(p=>p.id===project.id?{...p,name:projectNameAfterBuild(p.name,blog.title)}:p))
        setMessages([{prompt:handoff.text,reply:'Your blog draft is ready. Open Blog posts to write or edit articles. Search and the reader work in preview. Subscriptions and publishing are disconnected.',versionIndex:currentRef.current}])
        setMobilePanel('preview')
        return
      }
      if(generalNewSiteScope(originalLocalPrompt(handoff.text))){startFirstDraftPair(handoff.text,project.id,handoff.owner);return}
      runPlanFlow('auto','new-site',handoff.text);return
    }
    const reply=answerHomeContext(scoped,handoff.text)
    if(reply){
      setMessages(prev=>[...prev,{prompt:handoff.text,reply}]);return
    }
    // A follow-up must not replace the original required-input questionnaire.
    if(siteRef.current.buildPhase==='awaiting-clarification'&&messages.some(m=>m.clarifyingQuestions?.length&&!m.clarifySubmitted)){
      setPrompt(handoff.text);setNotice('Finish the existing required details before sending this follow-up.');return
    }
    runPrompt(handoff.text,[])
  },[workspaceView,activeProjectId,routeScene,activeRun])

  const builderComposerLocked=Boolean(activeRun||localBuildBusy||mediaTurn)
  const builderComposerDialog=Boolean(authModalOpen||accountOpen||projectsOpen||pagesOpen||deviceOpen||tourOpen||historyOpen||publishModalOpen||publishConnectionsOpen||contextMenu||logoStudioOpen||(selected&&toolsOpen)||builderAttachmentOpen||(requestedTodo?.projectId===activeProjectId&&requestedTodo.revision===current&&requestedTodo.owner===(authUser?.uid??null))||composerQuestionBlock(messages))
  const builderComposerExpanded=Boolean(builderComposerFocused||prompt.trim()||pendingAttachment||builderAttachmentOpen||builderComposerLocked)
  const candidateDrafts=useMemo(()=>hasDraft?builderComposerDrafts(site,checklist,selectedItems,selectedRole,checklistGraph):planningStarterSuggestions(),[hasDraft,site,checklist,selectedItems,selectedRole,checklistGraph])
  const suggestionKey=JSON.stringify([activeProjectId,current,activePage.id,selectedItems.map(i=>i.id),authUser?.uid??null,candidateDrafts]);
  const suggestionRequest:SuggestionRequest=useMemo(()=>({scope:suggestionKey,drafts:candidateDrafts}),[suggestionKey])
  const expectedRank=useMemo(()=>rankDojoSuggestions(suggestionRequest),[suggestionRequest]);
  const [neoRank,setNeoRank]=useState<ReturnType<typeof rankDojoSuggestions>|null>(null)
  useEffect(()=>{
    if(workspaceView!=='builder'||systemUser||isSystemGraphLocation(window.location)||!hasDraft||builderComposerLocked||builderComposerDialog||!candidateDrafts.length||typeof Worker==='undefined'||document.visibilityState!=='visible')return
    let live=true,worker:Worker|undefined;let timer:number|undefined;
    try{worker=new Worker(new URL('./neoComposerRank.worker.ts',import.meta.url),{type:'module',name:'Neo current suggestion ranking'});worker.onmessage=event=>{if(live&&JSON.stringify(event.data)===JSON.stringify(expectedRank))setNeoRank(event.data);worker?.terminate();if(timer!==undefined)window.clearTimeout(timer)};worker.onerror=()=>worker?.terminate();timer=window.setTimeout(()=>worker?.terminate(),3000);worker.postMessage(suggestionRequest)}catch{}
    return()=>{live=false;worker?.terminate();if(timer!==undefined)window.clearTimeout(timer)}
  },[workspaceView,systemUser,suggestionRequest,hasDraft,builderComposerLocked,builderComposerDialog])
  const rank=neoRank?.scope===suggestionKey?neoRank:expectedRank
  const builderDraftOptions=rank.keys.flatMap(key=>candidateDrafts.filter(d=>d.key===key))
  const builderComposerSuggestionsVisible=Boolean(!builderComposerLocked&&!builderComposerDialog&&!prompt.trim()&&!repairDraftRef.current&&!pendingAttachment)
  const builderDrafts=builderComposerSuggestionsVisible?builderDraftOptions:[]
  const builderIdlePhrases=builderDraftOptions.map(suggestion=>suggestion.label)
  const builderShowTyping=!builderComposerExpanded&&!builderComposerDialog&&!prompt&&builderIdlePhrases.length>0
  function prefillBuilderDraft(text:string){
    if(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||input.current?.value.trim()||
      activeProjectIdRef.current!==activeProjectId||currentRef.current!==current||(auth.currentUser?.uid??null)!==(authUser?.uid??null))return
    if(hasDraft&&(getActivePage(siteRef.current).id!==activePage.id||JSON.stringify(selectedItemsRef.current.map(item=>item.id))!==JSON.stringify(selectedItems.map(item=>item.id))))return
    setPrompt(text);setMobilePanel('chat');setBuilderComposerFocused(true);requestAnimationFrame(()=>input.current?.focus())
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    if(builderComposerLocked||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current)return
    runPrompt(prompt)
  }

  function routeMediaFile(file: File) {
    if(builderComposerLocked||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current)return
    const isVideo = file.type.startsWith('video/')
    const isImage = file.type.startsWith('image/')
    if (!isVideo && !isImage) {
      setNotice('Choose an image or video file.')
      addLog('warning', 'Media', `Unsupported file type: ${file.type || file.name}.`)
      return
    }
    if (selected && (selected.kind === 'media' || selected.id === 'section-hero')) {
      applyMediaFile(selected.id === 'section-hero' ? 'hero-img' : selected.id, file)
      setPendingAttachment(null)
    } else if (editMode) {
      applyMediaFile('hero-img', file)
      setPendingAttachment(null)
    } else {
      setPendingAttachment({ name: file.name, kind: isVideo ? 'video' : 'image', file })
      addLog('info', 'Attach', `Staged ${file.name}. Enable Edit to place it on an image or video.`)
      setNotice(`Ready to apply ${file.name} — enter Edit mode to place it.`)
    }
  }

  function handleAttachFile(event: ChangeEvent<HTMLInputElement>): boolean {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (builderComposerLocked||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||!file || (authUser ? auth.currentUser?.uid!==authUser.uid : !!auth.currentUser)) return false
    const problem=validateHomeAttachment(file)
    if(problem){setNotice(problem);addLog('warning','Media',problem);return false}
    // The plus control confirms only local staging; placement remains an explicit editor action.
    setPendingAttachment({name:file.name,kind:file.type.startsWith('video/')?'video':'image',file})
    addLog('info','Attach',`Staged ${file.name}. Choose where to place it in Edit mode.`)
    return true
  }

  async function exportSite(targetSite: Site = site, versionIndex: number = current) {
    if (targetSite.buildPhase === 'awaiting-clarification') { setNotice('Build a website draft before exporting.'); return }
    setExporting(true)
    try {
      const embedded = await Promise.all(imageUrls.map(async url => {
        const response = await fetch(url)
        if (!response.ok) throw new Error('Image unavailable')
        const image = await response.blob()
        return new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result))
          reader.onerror = reject
          reader.readAsDataURL(image)
        })
      }))
      const url = URL.createObjectURL(new Blob([documentFor(targetSite, embedded, { exportMultiPage: true })], { type: 'text/html' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `${slugifyPage(activeProject.name)}-v${versionIndex + 1}.html`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setNotice(`Downloaded V${versionIndex + 1} (${link.download}).`)
      addLog('info', 'Export', `Downloaded V${versionIndex + 1} as ${link.download}.`)
    } catch {
      setNotice('Could not download the site. Try again.')
      addLog('error', 'Export', `Could not download V${versionIndex + 1} because an asset failed to load.`)
    } finally {
      setExporting(false)
    }
  }

  function rollbackToVersion(index: number) {
    const target = versions[index]
    if (!target) return
    queuePixelWave(siteRef.current, target.site)
    setCurrent(index)
    setSelectedSingle(null)
    setRevision(r => r + 1)
    setWavePulse(p => p + 1)
    setNotice(`Rolled back to V${index + 1}.`)
    addLog('info', 'History', `Rolled back preview to V${index + 1} · ${target.label}`)
  }

  function undoVersion() {
    if (current <= 0) return
    rollbackToVersion(current - 1)
  }

  function redoVersion() {
    if (current >= versions.length - 1) return
    rollbackToVersion(current + 1)
  }

  const errorCount = logs.filter(entry => entry.level === 'error').length
  const warningCount = logs.filter(entry => entry.level === 'warning').length
  const infoCount = logs.filter(entry => entry.level === 'info').length
  const visibleLogs = logFilter === 'all' ? logs : logs.filter(entry => entry.level === logFilter)

  function toggleLogFilter(filter: LogFilter) {
    if (drawerOpen && drawerView === 'logs' && logFilter === filter) {
      setDrawerOpen(false)
    } else {
      setLogFilter(filter)
      setDrawerView('logs')
      setDrawerOpen(true)
    }
  }

  const moveMeta = getSelectedMoveMeta()
  const parentId = selected ? getParentElementId(selected.id) : null
  const parentLabel = parentId ? getElementLabel(parentId) : null
  const hasSelectedOverrides = selected
    ? Boolean(site.styles[selected.id] || site.textOverrides[selected.id] || site.mediaOverrides[selected.id])
    : false

  if(authUser&&!verifiedAccountReady)return <main className="grid min-h-dvh place-items-center bg-shell px-4 text-sm text-ink"><div className="max-w-sm space-y-3 text-center"><h1 className="text-xl font-semibold">Verify your email</h1><p className="text-muted">Your account is signed in. Verify your email before using your private cloud workspace. Guest drafts remain on this device.</p><button type="button" onClick={()=>openAuthModal('verify')} className="rounded-lg bg-white px-4 py-2 font-medium text-black">Verify email</button><button type="button" onClick={()=>void signOutUser()} className="block w-full rounded-lg px-3 py-2 text-muted hover:text-white">Sign out to use local drafts</button></div><AuthModal open={authModalOpen} initialView="verify" authUser={authUser} cloudStatus="idle" onClose={()=>setAuthModalOpen(false)} onVerificationConfirmed={()=>{setVerifiedAccountReady(true);setAuthModalOpen(false);setAuthTick(t=>t+1)}} onProfileUpdated={()=>setAuthTick(t=>t+1)}/></main>
  if (authUser && !cloudHydratedRef.current && privateAdminOwner!==authUser.uid) {
    if (cloudStatus !== 'error') return <StudioLoader />
    return <main className="grid min-h-dvh place-items-center bg-shell text-sm text-ink">
      <div role="alert" className="space-y-3 text-center">
        <p>Your private cloud workspace could not be loaded.</p>
        <button type="button" onClick={()=>void signOutUser()} className="rounded-lg border px-3 py-2">Sign out to use local drafts</button>
      </div>
    </main>
  }
  const guestHandoffStatus=authUser&&(guestHandoffError||guestHandoff&&recoveryMessage)?<div role="status" className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-muted"><span className="flex-1">{guestHandoffError||recoveryMessage}</span>{guestHandoff&&!guestHandoffError&&<button type="button" disabled={recoveryBusy} onClick={()=>void recoverDeviceDraft()} className="rounded-md bg-white/10 px-3 py-2">Retry save</button>}</div>:null
  const privateAdminActive=Boolean(authUser&&privateAdminOwner===authUser.uid)
  const routeOverlay=routeLoading ? <PortalTransition key={routeLoading.id} entrance={routeLoading} ready={!routeLoading.waitForPreview||privateAdminActive||workspaceView==='home'||!hasDraft||routePreviewReady===routeLoading.id} target={routeTargetRef} onDone={()=>finishRouteLoader(routeLoading)} /> : null
  if(privateAdminActive&&!systemScope.ready&&!systemScope.failed)return <StudioLoader brief />
  if(privateAdminActive&&!systemScope.ready)return <main className="grid min-h-dvh place-items-center bg-shell p-4 text-sm text-ink"><div className="max-w-sm space-y-3 text-center">{systemScope.failed?<><p role="alert">Private graph unavailable</p><button type="button" className="rounded-lg bg-white px-3 py-2 text-black" onClick={systemScope.retry}>Retry</button><button type="button" className="ml-2 rounded-lg border px-3 py-2" onClick={()=>closePrivateAdmin()}>Return to websites</button></>:<span className="sr-only" role="status">Checking Site Admin access</span>}</div></main>

  if (!privateAdminActive && workspaceView === 'home') {
    const resume = projects.find(p => p.id === activeProjectId && !isEmptyPlanningProject(p))
      ?? projects.find(p => !isEmptyPlanningProject(p))
    return <><div ref={routeTargetRef} tabIndex={-1} inert={routeScene!=='settled'} data-studio-route-scene={routeScene} data-studio-route-view="home" className="min-h-dvh os-route-target"><StudioHome
      onStart={startFromHome}
      initialDraft={sourceHomeHandoff.current?.owner===authUser?.uid?sourceHomeHandoff.current??undefined:undefined}
      onInitialDraftConsumed={()=>{sourceHomeHandoff.current=null}}
      routeScene={routeScene}
      routeParticlePulse={routeParticleKey}
      projects={projects.filter(p => !isEmptyPlanningProject(p))}
      onOpenProject={openHomeProject}
      onRenameProject={renameHomeProject}
      onCreateNew={() => { setPendingAttachment(null); finishHomePlanning(false) }}
      authUser={authUser}
      accountDialogOpen={authModalOpen}
      getAdminToken={authUser?privateAdminToken:undefined}
      onOpenPrivateAdmin={openPrivateAdmin}
      showAdminMode={verifiedPlatformAdmin}
      onOpenDepMapAccount={()=>resume?openSiteTodo(resume.id):openAuthModal('my-sites')}
      onOpenAccount={view=>openAuthModal(view??(authUser?'profile':'signin'))}
      cloudStatus={cloudStatus}
      onSignOut={()=>void signOutUser().then(()=>setNotice('Signed out. Local drafts remain saved.'))}
      busy={Boolean(activeRun || localBuildBusy)}
      planningAttachment={pendingAttachment?.name}
      onRemovePlanningAttachment={()=>setPendingAttachment(null)}
      onResume={resume ? () => switchProject(resume.id) : undefined}
      onImport={authUser ? file=>void importPrivateBackup(file) : undefined}
      importError={backupError}
    />
    <AuthModal onGuestSignIn={beginGuestSignIn} guestHandoffStatus={guestHandoffStatus} open={authModalOpen} homeAlignedClose initialView={authModalView} authUser={authUser} cloudStatus={cloudStatus} projects={projects}
      onOpenProject={switchProject} onCreateNew={()=>finishHomePlanning(false)}
      onClose={()=>setAuthModalOpen(false)} onAuthenticated={provider=>{setAuthTick(t=>t+1);setNotice(`Signed in with ${provider}. Syncing projects…`)}}
      onProfileUpdated={message=>{setAuthTick(t=>t+1);setNotice(message)}}/>
    </div>{routeOverlay}</>
  }

  return <><div ref={routeTargetRef} tabIndex={-1} inert={routeScene!=='settled'} data-studio-route-scene={routeScene} data-studio-route-view="builder" data-workspace-mode={privateAdminActive?'super-admin':undefined} data-system-project={privateAdminActive?SYSTEM_PROJECT_ID:undefined} className="os-route-target os-builder-viewport flex min-h-0 flex-col overflow-clip bg-shell text-sm text-ink">
    <WorkspaceEditor expanded={expanded} mobilePanel={mobilePanel} setMobilePanel={setMobilePanel} mobileChatToggle={mobileChatToggle} planning={!privateAdminActive&&!hasDraft&&!drawerOpen&&drawerView!=='map'} previewLabel={privateAdminActive?'OurStudio system workspace':drawerView==='map'?'Compiler dependency map':'Live website preview'} header={<BuilderHeader
      projectsRef={projectsRef}
      accountRef={accountRef}
      activeProject={privateAdminActive?systemEditorIdentity:activeProject}
      activeProjectId={privateAdminActive?SYSTEM_PROJECT_ID:activeProjectId}
      projects={privateAdminActive||verifiedPlatformAdmin&&authUser&&auth.currentUser?.uid===authUser.uid?[systemEditorIdentity,...(verifiedAccountReady&&cloudHydratedRef.current?projects.filter(p=>p.id!==SYSTEM_PROJECT_ID):[])]:projects}
      currentVersionIndex={privateAdminActive?0:current}
      projectsOpen={projectsOpen}
      setProjectsOpen={setProjectsOpen}
      renamingActiveProject={!privateAdminActive&&renamingActiveProject}
      setRenamingActiveProject={privateAdminActive?scopeNoop:setRenamingActiveProject}
      editingProjectName={privateAdminActive?'':editingProjectName}
      setEditingProjectName={privateAdminActive?scopeNoop:setEditingProjectName}
      onRenameActiveProject={privateAdminActive?scopeNoop:renameActiveProject}
      onSwitchProject={id=>{if(id===SYSTEM_PROJECT_ID){setProjectsOpen(false);if(privateAdminActive)systemScope.navigate('preview');else if(verifiedPlatformAdmin)openPrivateAdmin();return}if(privateAdminActive){if(!authUser||auth.currentUser?.uid!==authUser.uid||!verifiedAccountReady||!cloudHydratedRef.current||!projects.some(p=>p.id===id))return;adminRouteAttempt.current++;setPrivateAdminOwner(null);switchProject(id,false);setMapInitialTodo(false);setIsolatedDepNodeId('site-root');setMapFocusKey(k=>k+1);setMobilePanel('preview');setDrawerOpen(false);setDrawerView('map');navigateWorkspace(id,true);setProjectsOpen(false);showRouteLoader({portal:false,waitForPreview:true});return}switchProject(id)}}
      onDeleteProject={privateAdminActive?scopeNoop:deleteProject}
      onCreateProject={privateAdminActive?scopeNoop:()=>finishHomePlanning(false)}
      onHome={privateAdminActive?()=>systemScope.navigate('preview'):()=>navigateWorkspace()}
      onOpenHistory={privateAdminActive?()=>systemScope.navigate('dependencies'):()=>setHistoryOpen(true)}
      onExportPrivateBackup={privateAdminActive?scopeNoop:downloadPrivateBackup}
      onImportPrivateBackup={!privateAdminActive&&authUser ? file=>void importPrivateBackup(file) : undefined}
      authUser={authUser}
      accountOpen={accountOpen}
      setAccountOpen={setAccountOpen}
      cloudStatus={privateAdminActive?'synced':cloudStatus}
      publishProgress={privateAdminActive?'idle':publishProgress}
      publishCompletion={privateAdminActive?0:publishCompletion}
      onOpenPublish={privateAdminActive?systemScope.openPublish:openCurrentReleaseReview}
      onOpenSiteConnections={privateAdminActive?undefined:()=>{if(OWNER_LOCAL_ONLY){setNotice('Cloud connections are disabled in this owner-local build.');return}setPublishProgress('idle');setPublishCompletion(0);setPublishTarget({site:siteRef.current,versionIndex:currentRef.current});setPublishConnectionsOpen(true);setPublishModalOpen(true)}}
      getAdminToken={authUser?privateAdminToken:undefined}
      onOpenPrivateAdmin={privateAdminActive?undefined:openPrivateAdmin}
      onOpenAdmin={privateAdminActive?()=>closePrivateAdmin():undefined}
      protectedProject={privateAdminActive}
      showAdminMode={verifiedPlatformAdmin}
      onOpenAccount={privateAdminActive?view=>{if(view==='my-sites')setProjectsOpen(true)}:view=>openAuthModal(view)}
      onOpenDepMapAccount={privateAdminActive?()=>systemScope.navigate('todo'):()=>openSiteTodo()}
      onReplayTour={privateAdminActive?undefined:()=>setTourOpen(true)}
      onSignIn={privateAdminActive?scopeNoop:()=>openAuthModal('signin')}
      onSignOut={() => {
        if(privateAdminActive)closePrivateAdmin(true);void signOutUser().then(() => setNotice('Signed out. Local drafts remain saved.'))
      }}
    />} chat={systemUser?<Suspense fallback={<span role="status" className="sr-only">Loading Dojo</span>}><OwnerScopeChat embedded getToken={privateAdminToken} ownerGraphUser={systemUser} ownerQueue={systemScope.queue} onMatrixGraphCommand={systemScope.editMatrixGraph} onMatrixGraphCheck={systemScope.checkMatrixGraph} onConversationGraph={systemScope.setConversationGraph} activeView={systemScope.view} onNavigateView={view=>{systemScope.selectElement('');systemScope.navigate(view);setMobilePanel('preview')}} onInspectSourceLeaf={id=>{const fn=systemScope.sourceDiagnostics?.moduleGraph?sourceFunctionById(systemScope.sourceDiagnostics.moduleGraph,id):null,path=fn?.path??pathFromModuleId(id);if(!path)return false;systemScope.inspectSourceFile(path,fn??undefined);setMobilePanel('preview');return true}} selectedSourceVisual={systemScope.selectedVisual} selectedSourceInspectorOpen={systemScope.selectionInspectorOpen} onToggleSourceInspector={systemScope.setSelectionInspectorOpen} selectedSourceTab={systemScope.selectionTab} selectedSourceElement={systemScope.renderedGraph?.elements.find(e=>e.id===systemScope.selectedElement)??sourceProjectElement(systemScope.selectedElement)} onClearSourceSelection={()=>systemScope.selectElement('')} onPrepareVisualSource={request=>{systemScope.prepare(request);setMobilePanel('preview')}} liveFault={systemScope.faultElement} observedMissing={systemScope.renderedGraph?.missingBindings??[]} onStressLeaf={systemScope.stressLeaf} onRepairFault={systemScope.repairFault} sourceSite={sourceProjectSite??undefined} onComponentGraphCreated={systemScope.retainGenerated} sourceDiagnosticsChanged={systemScope.setSourceDiagnostics} requestedDojo={systemScope.requestedDojo} acknowledgeDojo={systemScope.acknowledgeDojo} sourceStatus={systemScope.sourceStatus} sourceJob={systemScope.sourceJob.state} onSourceLabelRequest={(request,revision)=>{systemScope.prepare(request,revision);setMobilePanel('preview')}} onSourceImportRequest={path=>{systemScope.prepareImport(path);setMobilePanel('preview')}} onDiagnosticCandidate={(path,revision)=>{systemScope.prepareImport(path);systemScope.sourceJob.startImport({path,revision});setMobilePanel('preview')}} onClose={()=>closePrivateAdmin()}/></Suspense>:<>
        <ProjectChatTranscript scrollRef={chat}>
            {hasDraft&&!logoStudioOpen&&<LiveDojoPass busy={localBuildBusy||Boolean(activeRun)} disabled={!goalPassOwnerReady(auth.currentUser?.uid??null)} onRun={text=>{if(prompt.trim()||repairDraftRef.current||localMessagesRef.current.some(m=>m.repairQuestion&&!m.clarifySubmitted&&m.clarifyingQuestions?.length&&resolveRepairQuestion(siteRef.current,activeProjectIdRef.current,currentRef.current,m.repairQuestion))){setNotice('Finish or cancel the current chat input first. Your unsent prompt is preserved.');return false}const plan=parseGoalPass(text,siteRef.current);if(!plan){setNotice('This goal is outside the qualified local graph recipes. No changes made.');return false}void executeGoalPass(text,plan);return true}}/>}
            {messages.length === 0 && !activeRun && (
              <Assistant showLabel>
                <p className="leading-relaxed text-muted">{hasDraft ? 'Your saved website draft is ready to preview. Use Edit to select or rearrange its elements.' : activeProject.initialPrompt ? 'Planning has not finished. Your original prompt is saved below; send it when you are ready to resume.' : 'Describe what you would like to build. We will clarify the missing details before building.'}</p>
              </Assistant>
            )}
            {hasDraft&&!logoStudioOpen&&<BlogEditor key={activeProjectId+':'+current} site={site} save={next=>commitSite(next,'Article added to draft')}/>}
            {hasDraft&&<BrandKitSummary site={site} onOpen={()=>{setBrandingTab('parameters');setLogoStudioOpen(true);setSelectedItems([]);setMobilePanel('chat')}}/>}
            {guest&&hasDraft&&!isEmptyPlanningProject(activeProject)&&<div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-white/[0.07] px-2.5 py-2 text-[11px] text-muted" role="note"><span className="min-w-0 flex-1">{OWNER_LOCAL_ONLY?'Local draft stays on this device.':'Guest draft stays on this device.'}</span>{!OWNER_LOCAL_ONLY&&<button type="button" className="rounded-md px-1.5 py-1 font-medium text-white/80 hover:bg-white/5 hover:text-white " onClick={()=>openAuthModal('signin')}>Sign in to save your work</button>}</div>}
            {conversationMemory && <PrivateChatMemoryCard memory={conversationMemory} open={memoryExpanded} onToggle={()=>setMemoryExpanded(v=>!v)}/> }
            {messages.map((message, i) => conversationMemory&&!memoryExpanded&&i<conversationMemory.artifact.recent.start?null:<div key={i} id={'studio-chat-message-'+i} className="space-y-4">
              {message.prompt.trim()&&<div className="ml-7 space-y-1">
                {message.target && (
                  <div className="inline-flex items-center gap-1 rounded-md border border-line bg-shell px-2 py-0.5 text-[10px] font-medium text-muted">
                    <span>{message.target}</span>
                  </div>
                )}
                <p className="rounded-xl rounded-tr-sm border border-line bg-raised p-3.5 wrap-break-word">{message.prompt}</p>
              </div>}
              <Assistant showLabel speaker={message.speaker??'Dojo'} presentation={projectAssistantPresentation(message)} showDetails>
                {(()=>{const progress=historicalProgress(message,i===messages.length-1,current)
                  return <><p data-dependency-state={progress.timelineState} data-progress-kind="historical-reply" className="leading-relaxed text-muted">{progress.reply}</p>
                    {progress.retry&&<button type="button" disabled={Boolean(activeRun||localBuildBusy)} onClick={()=>{
                      if(activeProjectIdRef.current!==activeProjectId||currentRef.current!==current||(auth.currentUser?.uid??null)!==(authUser?.uid??null)||localMessagesRef.current.length!==i+1||localMessagesRef.current[i]!==message||activeRun||localBuildBusy)return
                      if(prompt.trim()||input.current?.value.trim()||pendingAttachment||repairDraftRef.current){setNotice('Your unsent draft is preserved. Clear it before retrying.');return}
                      handleRetryAction(progress.retry!)
                    }} className="mt-2 min-h-9 rounded-lg border border-line px-3 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-50">Retry</button>}
                    {progress.retryDraft&&<button type="button" disabled={Boolean(activeRun||localBuildBusy)} onClick={()=>{
                      if(activeProjectIdRef.current!==activeProjectId||currentRef.current!==current||(auth.currentUser?.uid??null)!==(authUser?.uid??null)||localMessagesRef.current.length!==i+1||localMessagesRef.current[i]!==message||activeRun||localBuildBusy)return
                      if(prompt.trim()||input.current?.value.trim()||pendingAttachment||repairDraftRef.current){setNotice('Your unsent draft is preserved. Clear it before reviewing a retry.');return}
                      setSelectedItems([]);setPrompt(progress.retryDraft!);setMobilePanel('chat');requestAnimationFrame(()=>input.current?.focus())
                    }} className="mt-2 min-h-9 rounded-lg border border-line px-3 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-50">Review retry draft</button>}
                  </>
                })()}
                {message.footerSocialRequest?.status==='pending'&&<FooterSocialCard key={i+'-'+message.footerSocialRequest.versionIndex} initial={message.footerSocialRequest.links} disabled={Boolean(activeRun||localBuildBusy)||message.footerSocialRequest.projectId!==activeProjectId||message.footerSocialRequest.versionIndex!==current} onSave={links=>saveFooterSocialRequest(i,links)} onCancel={()=>setMessages(prev=>prev.map((m,mi)=>mi===i&&m.footerSocialRequest?{...m,footerSocialRequest:{...m.footerSocialRequest,status:'cancelled'},reply:'Questionnaire closed. Any saved requested links remain; reopen social links to complete or remove them.'}:m))}/>}
                {validAxiomChatReceipt(message.axiomChatReceipt)&&<details aria-label="Canonical Axiom inference receipt" className="mt-2 rounded-lg border border-line p-2 text-xs text-muted"><summary className="cursor-pointer text-white">Canonical Axiom · {message.axiomChatReceipt.backend}</summary><p>Source {message.axiomChatReceipt.sourceCommit}</p><pre className="max-h-48 overflow-auto whitespace-pre-wrap wrap-break-word">{JSON.stringify(message.axiomChatReceipt.result,null,2)}</pre></details>}
                {message.siteEvidenceReceipt&&<div aria-label="Current site evidence" className="mt-2 space-y-2 text-xs text-muted">{message.siteEvidenceReceipt.missingLeaf&&<p>{message.siteEvidenceReceipt.missingLeaf} unavailable</p>}{message.siteEvidenceReceipt.nodes.map(node=><div key={node.id} className="rounded border border-line p-2"><strong className="text-white">{node.label}</strong> · {node.status}<p>{node.id}</p>{node.issues.map((issue,i)=><p key={i}>{issue.code}: {issue.message}</p>)}<button type="button" className="text-white underline" onClick={()=>openDepMapForNode({level:'info',depNodeId:node.id})}>Inspect dependency</button></div>)}</div>}
                {message.tutorialStudy&&<details className="mt-2 text-xs text-muted" aria-label="Neo tutorial dependency graph"><summary>Neo study graph · {message.tutorialStudy.logicalInstanceId.slice(0,12)}</summary>{message.tutorialStudy.graph.map(node=><p key={node.id}>{node.id.split(':').at(-1)} · {node.state}</p>)}</details>}
                {message.githubAuditReceipt&&<GithubAuditCard receipt={message.githubAuditReceipt}/>}
                {message.researchReceipt&&verifyResearchReceipt({topic:message.researchReceipt.topic,providers:message.researchReceipt.providers},message.researchReceipt)&&<div className="mt-2 space-y-2 text-xs" aria-label="Public research sources">{message.researchReceipt.notes.filter(validResearchSource).map(source=><a key={source.provider+':'+source.id} href={source.url} target="_blank" rel="noopener noreferrer" className="block rounded-lg border border-line p-3 hover:bg-white/5"><span className="block text-muted">{researchProviderLabel(source.provider)}</span><strong className="block text-white wrap-break-word">{source.title}</strong>{source.detail&&<span className="block text-muted wrap-break-word">{source.detail}</span>}</a>)}<details className="text-muted"><summary>Research dependencies</summary><p>Dojo request → Neo public source retrieval → source metadata check → Dojo response</p>{message.researchReceipt.outcomes.map(outcome=><p key={outcome.provider}>{researchProviderLabel(outcome.provider)}: {outcome.status==='complete'?outcome.sources.length+' results':'unavailable'}</p>)}</details></div>}
                {message.qualityAudit&&<details className="mt-2 text-xs text-muted"><summary className="cursor-pointer">Current dependency findings</summary>{message.qualityAudit.leaves.map(leaf=><div key={leaf.id} className="mt-2 border-l border-line pl-2"><strong className="text-white">{leaf.label} · {leaf.kind==='repair'?'Eligible repair':leaf.kind==='owner'?'Owner input':'Unqualified'}</strong><p className="break-all">{leaf.id}</p>{leaf.details.map((detail,index)=><p key={index}>{leaf.codes[index]}: {detail}</p>)}</div>)}</details>}
                {message.featureSuggestions&&message.versionIndex===current&&i===messages.length-1&&<div className="mt-2 flex flex-wrap gap-1">{message.featureSuggestions.map(feature=><button key={feature.prompt} type="button" disabled={Boolean(activeRun||localBuildBusy)} onClick={()=>prefillBuilderDraft(feature.prompt)} className="rounded-lg border border-line px-2 py-1 text-xs">{feature.name}</button>)}</div>}
                {message.graphEditExecution?.graphVerified===true&&message.graphEditExecution.rendererChecked===true&&message.graphEditExecution.scope.projectId===activeProjectId&&<details className="mt-2 text-xs text-muted"><summary className="cursor-pointer">Verified dependency graph</summary><p className="mt-2">Dojo scoped the original draft (revision {message.graphEditExecution.scope.baseVersion+1}).</p><p>Neo executed: {message.graphEditExecution.plan.kind==='structure'?message.graphEditExecution.plan.section+' '+message.graphEditExecution.plan.placement:message.graphEditExecution.plan.kind==='accent'?'Site accent':getElementLabel(message.graphEditExecution.plan.id)}.</p><p>Dojo independently checked the result and rendered graph.</p><p className="mt-1 break-all">Receipt: {message.graphEditExecution.resultDigest}</p></details>}
                {message.neoDagExecution&&<div className="mt-2 space-y-2 rounded-xl bg-white/[0.04] p-3 text-xs text-muted"><p>Dependency receipts · {message.neoDagExecution.workerStarts} Neo workers · {message.neoDagExecution.fixedNodeIds.length} saved repairs</p><details><summary className="cursor-pointer">Verified dependency results</summary>{message.neoDagExecution.nodes.map(n=><p key={n.nodeId} className="mt-1 break-all">{n.nodeId} · {n.status}{n.code?' · '+n.code:''}{n.receiptDigest?' · '+n.receiptDigest.slice(0,12):''}</p>)}{message.neoDagExecution.escalations.map(e=><p key={e.dependencyId} className="mt-1 break-words">{e.label}: {e.requiredFacts.join(' ')||e.code}</p>)}</details><div className="flex gap-2"><button type="button" onClick={()=>openDepMapForNode({level:'info',depNodeId:message.neoDagExecution!.escalations[0]?.dependencyId??'site-root'})} className="rounded-md bg-white/10 px-3 py-2 text-white">Review map</button>{neoDagUndo.current?.execution.afterDigest===message.neoDagExecution.afterDigest&&neoDagUndo.current?.version===current&&neoDagUndo.current.projectId===activeProjectId&&<button type="button" disabled={localBuildBusy} onClick={()=>void undoNeoDag(message.neoDagExecution!)} className="rounded-md bg-white px-3 py-2 font-semibold text-black">Undo last change</button>}</div></div>}
                {message.goalPassReceipt&&<div className="mt-2 space-y-2 rounded-xl bg-white/[0.04] p-3 text-xs text-muted"><p>Verified draft pass · {message.goalPassReceipt.fixedNodeIds.length} repairs · {message.goalPassReceipt.attached.length} draft modules</p><p>Remaining checks: {message.goalPassReceipt.remainingBuckets?.static??0} static · {message.goalPassReceipt.remainingBuckets?.rendered??0} rendered · {message.goalPassReceipt.remainingBuckets?.media??0} media · {message.goalPassReceipt.remainingBuckets?.endpoint??0} endpoint.</p><div className="flex flex-wrap gap-2"><button type="button" onClick={()=>openDepMapForNode({level:'info',depNodeId:message.goalPassReceipt!.ownerInputNodeIds?.[0]??'site-root'})} className="rounded-md bg-white/10 px-3 py-2 text-white">Review map</button>{goalUndo.current?.receipt.afterDigest===message.goalPassReceipt.afterDigest&&goalUndo.current?.version===current&&goalUndo.current?.projectId===activeProjectId&&<button type="button" disabled={localBuildBusy} onClick={()=>void undoGoalPass(message.goalPassReceipt!)} className="rounded-md bg-white px-3 py-2 font-semibold text-black">Undo last change</button>}</div></div>}
                {message.capabilityInstall?.status==='pending' && <CapabilityInstallCard key={i+'-'+message.capabilityInstall.kind} initialKind={message.capabilityInstall.kind} disabled={Boolean(activeRun)} onInstall={answers=>finishCapabilityQuestionnaire(i,answers)} onCancel={()=>setMessages(prev=>prev.map((m,mi)=>mi===i&&m.capabilityInstall?{...m,capabilityInstall:{...m.capabilityInstall,status:'cancelled'},dependencyTimeline:undefined,reply:'Capability request cancelled. No site changes made.'}:m))}/>}
                {message.capabilityRemove?.status==='pending' && <div className="mt-2 flex flex-wrap gap-2"><button type="button" onClick={()=>confirmCapabilityRemoval(i)} className="rounded bg-white px-3 py-2 text-xs font-semibold text-black">Confirm remove preview</button><button type="button" className="rounded border border-line px-3 py-2 text-xs" onClick={()=>setMessages(prev=>prev.map((m,mi)=>mi===i&&m.capabilityRemove?{...m,capabilityRemove:{...m.capabilityRemove,status:'cancelled'},reply:'Removal cancelled. No site changes made.'}:m))}>Cancel</button></div>}

                {message.logoTest && (
                  <LogoABCard
                    request={message.logoTest.request}
                    batch={message.logoTest.batch}
                    selected={message.logoTest.selected}
                    headerBg={site.styles.header?.backgroundColor || '#111512'}
                    onChoose={(choice, spec) => handleChooseLogo(i, choice, spec)}
                    onNextPair={() => handleNextLogoPair(i)}
                    onExportStatus={msg => {
                      setNotice(msg)
                      addLog('info', 'Logo', msg)
                    }}
                  />
                )}
                {message.imageTest && (
                  <ImageABCard
                    state={message.imageTest}
                    onChoose={(choice, opt) => handleChooseAiImage(i, choice, opt)}
                    onShowMore={() => {
                      if (!message.imageTest) return
                      startAiImageTurn(
                        message.imageTest.prompt,
                        message.imageTest.targetId,
                        message.imageTest.targetLabel,
                        message.imageTest.batch + 1,
                        i,
                      )
                    }}
                    onRetry={() => {
                      if (!message.imageTest) return
                      startAiImageTurn(
                        message.imageTest.prompt,
                        message.imageTest.targetId,
                        message.imageTest.targetLabel,
                        message.imageTest.batch,
                        i,
                      )
                    }}
                    onFallbackCurated={() => handleSwitchToCuratedVisual(i)}
                    onUploadFile={file => {
                      if (message.imageTest) applyMediaFile(message.imageTest.targetId, file)
                    }}
                  />
                )}
                {message.visualTest && (
                  <VisualABCard
                    targetLabel={message.visualTest.targetLabel}
                    batch={message.visualTest.batch}
                    selected={message.visualTest.selected}
                    imageUrls={imageUrls}
                    onChoose={(choice, preset) => handleChooseVisualPreset(i, choice, preset)}
                    onShowMore={() =>
                      setMessages(prev =>
                        prev.map((m, idx) =>
                          idx === i && m.visualTest
                            ? { ...m, visualTest: { ...m.visualTest, batch: m.visualTest.batch + 1, selected: undefined } }
                            : m,
                        ),
                      )
                    }
                    onUploadFile={file => {
                      if (message.visualTest) applyMediaFile(message.visualTest.targetId, file)
                    }}
                  />
                )}
                {message.abChoices && (
                  <ChangeABCard
                    selected={message.abChoices.selected}
                    mode={message.abChoices.kind === 'local-edit' ? 'local-edit' : message.abChoices.kind === 'local-preview' ? 'local-preview' : message.abChoices.kind === 'homepage' ? 'homepage' : 'edit'}
                    locked={Boolean(message.abChoices.locked||message.abChoices.kind==='local-edit'&&message.versionIndex!==current)}
                    cancelled={Boolean(message.abChoices.cancelled||message.abChoices.kind==='local-edit'&&!message.abChoices.locked&&message.versionIndex!==current)}
                    previewChoice={message.abChoices.kind==='local-edit'&&graphPairFocus?.project===activeProjectId&&graphPairFocus.version===current&&graphPairFocus.index===i?graphPairFocus.choice:undefined}
                    onCancel={message.abChoices.kind==='local-edit'?()=>cancelGraphPair(i):undefined}
                    scopeLabel={
                      message.abChoices.scope?.sectionLabel ||
                      (message.abChoices.kind === 'homepage' ? 'App Core · Home' : undefined)
                    }
                    a={{
                      ...message.abChoices.a,
                      diff: computeVariantDiff(message.abChoices.a.site, message.abChoices.b.site),
                      visual: extractVariantVisualPreview(message.abChoices.a.site, message.abChoices.scope),
                    }}
                    b={{
                      ...message.abChoices.b,
                      diff: computeVariantDiff(message.abChoices.b.site, message.abChoices.a.site),
                      visual: extractVariantVisualPreview(message.abChoices.b.site, message.abChoices.scope),
                    }}
                    onPreview={message.abChoices.kind==='local-edit'?choice=>previewGraphPair(i,choice):message.abChoices.kind==='local-preview'&&!message.abChoices.locked&&message.versionIndex===current?choice=>{
                      if(message.localPreviewExecution?.projectId===activeProjectIdRef.current&&message.versionIndex===currentRef.current&&message.abChoices&&verifySavedPreviewPair(message.prompt,message.abChoices.a.site,message.abChoices.b.site)){
                        setHoverPreviewSite(choice?(choice==='A'?message.abChoices.a.site:message.abChoices.b.site):null)
                        if(choice)setMobilePanel('preview')
                      }
                    }:undefined}
                    onSelect={choice => handleChooseAB(i, choice)}
                  />
                )}
                {message.deletedModule && (
                  <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2 text-[11px] ring-1 ring-white/[0.09]">
                    <span className="text-muted tabular-nums">
                      Removed <strong className="text-white">{message.deletedModule.name}</strong> ({message.deletedModule.dependencyCount} deps)
                    </span>
                    <button
                      type="button"
                      onClick={() => rollbackToVersion(message.deletedModule!.undoVersionIndex)}
                      className="rounded-md bg-white px-2.5 py-1 text-[10px] font-semibold text-black hover:bg-white/90"
                    >
                      Undo
                    </button>
                  </div>
                )}
                {message.releaseChatAction&&<ReleaseChatActionCard action={message.releaseChatAction} available={validReleaseChatAction(message.releaseChatAction,activeProjectId,current)&&hasDraft} onOpen={()=>{if(validReleaseChatAction(message.releaseChatAction,activeProjectIdRef.current,currentRef.current))openCurrentReleaseReview()}}>{message.releaseChatAction.kind==='domain'&&validReleaseChatAction(message.releaseChatAction,activeProjectId,current)&&!messages.slice(i+1).some(m=>m.releaseChatAction?.kind==='domain'&&validReleaseChatAction(m.releaseChatAction,activeProjectId,current))&&<DomainChoicePanel draft={domainDraftAt(current)} onDraftChange={draft=>updateDomainDraft(current,draft)}/>}</ReleaseChatActionCard>}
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
                {(() => {
                  const targetIndex=exactRewindVersion(message,versions)
                  const timing=messageTiming(message,Math.max(messageClock,Date.now()))
                  const confirm=rewindConfirm?.projectId===activeProjectId&&rewindConfirm.messageIndex===i&&rewindConfirm.message===message
                  return <div className="mt-2.5 space-y-2">
                    <div role="group" aria-label={`Actions for response ${i+1}`} className="flex min-w-0 flex-wrap items-center gap-1 text-muted/65">
                      {i<messages.length-1&&targetIndex!==null&&<button type="button" onClick={()=>requestRewind(i,message)}
                        title="Rewind to this saved revision" aria-label={`Rewind site to edit ${i+1}`} aria-pressed={confirm}
                        disabled={Boolean(activeRun||localBuildBusy)}
                        className={`${minimalIcon} disabled:opacity-40 ${confirm?'bg-white/10 text-white':''}`}><Icon name="rewind" size={16}/></button>}
                      <button type="button" title="Copy response" aria-label="Copy response" disabled={!assistantPlainText(message)} onClick={()=>void copyAssistantMessage(activeProjectId,i,message)} className={`${minimalIcon} disabled:opacity-40`}><Icon name="copy" size={15}/></button>
                      <button type="button" title="Reuse as prompt" aria-label="Reuse as prompt" disabled={Boolean(activeRun||localBuildBusy)} onClick={()=>reuseAssistantMessage(activeProjectId,i,message)} className={`${minimalIcon} disabled:opacity-40`}><Icon name="reuse" size={16}/></button>
                      {targetIndex!==null&&<span className="px-1 text-[10px] tabular-nums">V{targetIndex+1}</span>}
                      {timing.relative&&<div className="ml-auto flex min-w-0 flex-wrap items-center gap-x-1.5 text-[10px] tabular-nums">
                        <time dateTime={new Date(message.recordedAtMs!).toISOString()} title={new Date(message.recordedAtMs!).toLocaleString()}>{timing.relative}</time>
                      </div>}
                    </div>
                    {confirm&&<div className="os-fade-in rounded-xl bg-white/[0.045] px-3 py-2.5 text-[11px]">
                      <p className="text-[11.5px] font-medium text-ink">Rewind to edit #{i+1}? <span className="font-normal text-muted/70 tabular-nums">V{rewindConfirm!.targetIndex+1}</span></p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <button type="button" onClick={()=>handleRewindPreview(i)} className="rounded-lg bg-white/[0.09] px-2.5 py-1.5 text-[10.5px] font-medium text-ink transition-colors hover:bg-white/[0.15]">Keep history</button>
                        <button type="button" onClick={()=>handleRewindResetSiteAndChat(i)} className="rounded-lg bg-white px-2.5 py-1.5 text-[10.5px] font-semibold text-black transition-colors hover:bg-white/90">Reset here</button>
                        <button type="button" onClick={()=>setRewindConfirm(null)} className="ml-auto rounded-lg px-2 py-1 text-[10.5px] text-muted/75 transition-colors hover:text-ink">Cancel</button>
                      </div>
                    </div>}
                  </div>
                })()}
              </Assistant>
            </div>)}
            {requestedTodo?.projectId===activeProjectId&&requestedTodo.revision===current&&requestedTodo.owner===(authUser?.uid??null)&&!activeRun&&<ProjectChecklistCard key={activeProjectId+':'+current} checklist={checklist} onAction={item=>openNextAction({key:item.key,label:item.label,detail:item.detail,kind:'required',item})} disabled={localBuildBusy} onClose={()=>setRequestedTodo(null)}/>}
            {activeRun && (
              <div className="space-y-4">
                <div className="ml-7 space-y-1">
                  {activeRun.target && (
                    <div className="inline-flex items-center gap-1 rounded-md border border-line bg-shell px-2 py-0.5 text-[10px] font-medium text-muted">
                      <span>{activeRun.target}</span>
                    </div>
                  )}
                  <p className="rounded-xl rounded-tr-sm border border-line bg-raised p-3.5 wrap-break-word">{activeRun.prompt}</p>
                </div>
                <Assistant working showLabel presentation={activeProjectAssistantPresentation(activeRun.run,activeRun.dependencyTimeline)}>
                  {activeRun.dependencyTimeline ? <DependencyGraphTimeline snapshot={activeRun.dependencyTimeline} /> : <ThinkingTodo run={activeRun.run} />}
                </Assistant>
              </div>
            )}
        </ProjectChatTranscript>
        <ProjectChatControls>
          <div className="os-studio-tools-scroll">
          {logoStudioOpen && !selected && (
            <SiteBrandingCard
              site={site}
              initialTab={brandingTab}
              scopeKey={activeProjectId+':'+current}
              onApplyParameters={((guest&&!authUser)||Boolean(authUser&&verifiedAccountReady&&cloudHydratedRef.current&&auth.currentUser?.uid===authUser.uid&&acknowledgedCloud.current.has(activeProjectId)&&!conflicts.current.has(activeProjectId)))?(base,draft)=>approveBrandParameters(base,draft,activeProjectId,current):undefined}
              onPreviewSite={setHoverPreviewSite}
              onCommitSite={(nextSite, label, detail) => {
                commitSite(nextSite, label, 'Brand Kit', detail)
                setNotice(label)
              }}
              onGenerateLogoPair={handleGenerateLogoPair}
              onUploadLogo={handleUploadCustomLogo}
              onResetLogo={handleResetLogo}
              onExportStatus={msg => {
                setNotice(msg)
                addLog('info', 'Logo', msg)
              }}
              onClose={() => {
                setHoverPreviewSite(null)
                setLogoStudioOpen(false)
              }}
            />
          )}
          {(() => {
            if (selectedItems.length === 1 && selected) {
              lastSingleSelectedRef.current = selected
            }
            const showToolsPanel = selectedItems.length === 1 && Boolean(selected) && toolsOpen
            const inspectorTarget = selectedItems.length === 1 && selected ? selected : lastSingleSelectedRef.current
            if (!inspectorTarget) return null
            return (
              <div
                id="studio-element-inspector"
                aria-hidden={!showToolsPanel}
                inert={!showToolsPanel}
                className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  showToolsPanel ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="min-h-0 overflow-hidden">
                  <EditInspector
                    selected={inspectorTarget}
              site={site}
              imageUrls={imageUrls}
              parentLabel={parentLabel}
              hasOverrides={hasSelectedOverrides}
              canMoveUp={moveMeta.canMoveUp}
              canMoveDown={moveMeta.canMoveDown}
              onSelectParent={selectParentElement}
              onMove={moveSelectedElement}
              onClearSelection={clearSelection}
              onResetElement={() => resetElementOverrides(inspectorTarget.id)}
              onResetGeometry={() => resetElementGeometry(inspectorTarget.id)}
              onPreviewStyle={previewElementStyle}
              onCommitStyle={updateElementStyle}
              onPreviewAnimation={previewElementAnimation}
              onReplayAnimation={replayElementAnimation}
              onPreviewText={previewElementText}
              onCommitText={updateElementText}
              onCommitLink={updateElementLink}
              onNavigatePage={switchSitePage}
              onMediaFile={applyMediaFile}
              onMediaUrl={applyMediaUrl}
              onToggleAbout={toggleAboutSection}
              onAddCard={addJourneyCard}
              onDuplicateCard={duplicateJourneyCard}
              onDeleteCard={deleteJourneyCard}
              onAddPlan={addPricingPlan}
              onDuplicatePlan={duplicatePricingPlan}
              onDeletePlan={deletePricingPlan}
              onAddTestimonial={addTestimonial}
              onDuplicateTestimonial={duplicateTestimonial}
              onDeleteTestimonial={deleteTestimonial}
              onAddFaq={addFaqItem}
              onDuplicateFaq={duplicateFaqItem}
              onDeleteFaq={deleteFaqItem}
              onRequestImageEdit={applyImageAppearanceEdit}
              onRequestImagePair={(targetId, imgPrompt) =>
                startAiImageTurn(imgPrompt, targetId, getElementLabel(targetId))
              }
              savedStyles={(() => {
                const seen = new Set<string>()
                const combined: SavedElementStyle[] = []
                const pushUnique = (entry: SavedElementStyle) => {
                  const key = `${entry.title}|${JSON.stringify(entry.style)}`
                  if (seen.has(key)) return
                  seen.add(key)
                  combined.push(entry)
                }
                for (const item of savedElementStyles) {
                  if (item.targetId === inspectorTarget.id) pushUnique(item)
                }
                for (let mi = messages.length - 1; mi >= 0; mi--) {
                  const ab = messages[mi].abChoices
                  if (!ab) continue
                  const sa = ab.a.site.styles[inspectorTarget.id]
                  const sb = ab.b.site.styles[inspectorTarget.id]
                  if (sa && Object.keys(sa).length > 0) {
                    pushUnique({
                      id: `msg-${mi}-${inspectorTarget.id}-a`,
                      targetId: inspectorTarget.id,
                      title: ab.a.title,
                      style: sa,
                      source: 'ab',
                      createdAt: mi,
                    })
                  }
                  if (sb && Object.keys(sb).length > 0) {
                    pushUnique({
                      id: `msg-${mi}-${inspectorTarget.id}-b`,
                      targetId: inspectorTarget.id,
                      title: ab.b.title,
                      style: sb,
                      source: 'ab',
                      createdAt: mi,
                    })
                  }
                }
                return combined.slice(0, 12)
              })()}
              onSaveCurrentStyle={(targetId, label, style) => {
                const count = savedElementStyles.filter(x => x.targetId === targetId && x.source === 'saved').length + 1
                const nextEntry: SavedElementStyle = {
                  id: `saved-${Date.now()}-${targetId}`,
                  targetId,
                  title: `${label.split(' ')[0]} ${count}`,
                  style,
                  source: 'saved',
                  createdAt: Date.now(),
                }
                setSavedElementStyles(prev => {
                  const next = [nextEntry, ...prev].slice(0, 80)
                  try {
                    persistGuestStyles(next)
                  } catch {
                    // Ignore quota errors.
                  }
                  return next
                })
                setNotice(`Saved style for ${label}.`)
              }}
              onApplySavedStyle={(targetId, style, title) => {
                updateElementStyle(targetId, style, `${getElementLabel(targetId)} (${title})`)
              }}
              onDeleteSavedStyle={savedId => {
                setSavedElementStyles(prev => {
                  const next = prev.filter(x => x.id !== savedId)
                  try {
                    persistGuestStyles(next)
                  } catch {
                    // Ignore quota errors.
                  }
                  return next
                })
              }}
              onRemixAB={(targetId, label) => {
                const el = selectedItems.find(item => item.id === targetId) ?? inspectorTarget
                setMobilePanel('chat')
                runPrompt(
                  `Remix ${label} with 2 fresh, distinct A/B style and layout variations`,
                  [el],
                )
              }}
              requestedTab={inspectorFocus.tab}
              requestedMediaTab={inspectorFocus.mediaTab}
              requestedTabToken={inspectorFocus.token}
              motionScope={(() => {
                const ownerScope = brandOwnerScope()
                return ownerScope ? { ownerScope, projectId: activeProjectId, revision: current } : undefined
              })()}
                  />
                </div>
              </div>
            )
          })()}
          </div>
          <StudioComposerFrame
            onSubmit={submit}
            data-composer-expanded={builderComposerExpanded?'true':'false'}
            data-pills-visible={builderDrafts.length?'true':'false'} data-neo-ranked={neoRank?.scope===suggestionKey?'true':'false'}
            data-composer-locked={builderComposerLocked?'true':'false'}
            data-composer-focused={builderComposerFocused?'true':'false'}
            aria-busy={builderComposerLocked||undefined}
            onFocusCapture={()=>setBuilderComposerFocused(true)}
            onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setBuilderComposerFocused(false)}}
            onDragEnter={event => {
              if (!event.dataTransfer.types.includes('Files')||builderComposerLocked||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current) return
              event.preventDefault()
              dragDepthRef.current += 1
              setComposerDragActive(true)
            }}
            onDragOver={event => {
              if (!event.dataTransfer.types.includes('Files')||builderComposerLocked||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current) return
              event.preventDefault()
              event.dataTransfer.dropEffect = 'copy'
            }}
            onDragLeave={() => {
              dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
              if (dragDepthRef.current === 0) setComposerDragActive(false)
            }}
            onDrop={event => {
              dragDepthRef.current = 0
              setComposerDragActive(false)
              if (!event.dataTransfer.files.length||builderComposerLocked||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current) return
              event.preventDefault()
              routeMediaFile(event.dataTransfer.files[0])
            }}
            className={`${builderComposerLocked?'os-thinking-composer':''} ${composerDragActive?'ring-1 ring-white/35':''}`}
          >
            <div className="os-builder-pill-fold" data-pills-visible={builderDrafts.length?'true':'false'} data-neo-ranked={neoRank?.scope===suggestionKey?'true':'false'} inert={!builderDrafts.length} aria-hidden={!builderDrafts.length}>
              <div className="min-h-0 overflow-hidden">
                {builderDrafts.length>0&&<ComposerSuggestionRail label={selected?'Suggestions for '+selected.label:'Suggested next actions'} className="px-2.5 pt-2.5 pb-1.5">
                  {builderDrafts.map(suggestion=><button key={suggestion.key} type="button" data-next-action-key={suggestion.key} title="Draft only. Review and send separately." onMouseDown={e=>e.preventDefault()} onClick={()=>prefillBuilderDraft(suggestion.prompt)} className="os-composer-suggestion min-h-8 max-w-full rounded-full border border-white/10 bg-white/[0.025] px-2.5 text-left text-[11px] text-white/75 transition-colors hover:bg-white/[0.08] hover:text-white">{suggestion.label}</button>)}
                </ComposerSuggestionRail>}
              </div>
            </div>
            {composerDragActive && (
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-panel/85 text-[12px] font-medium text-white backdrop-blur-[2px]">
                Drop image or video to {selected?.kind === 'media' ? `replace ${selected.label}` : editMode ? 'update hero cover' : 'attach'}
              </div>
            )}
            <fieldset disabled={builderComposerLocked} className="contents">
            {(selectedItems.length > 0 || pendingAttachment) && (
              <div className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.06] px-2.5 py-2">
                {selectedItems.map(item => {
                  const isActive = item.id === selected?.id
                  return (
                    <span
                      key={item.id}
                      className={`inline-flex max-w-full items-center gap-1 rounded-lg py-1 pr-1 pl-2 text-[11px] font-medium transition-colors duration-150 ${
                        isActive ? 'bg-white/[0.12] text-white' : 'bg-white/[0.06] text-white/80 hover:bg-white/[0.09]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => focusSelectedItem(item.id)}
                        title={`Inspect ${item.label}`}
                        className="inline-flex min-w-0 items-center gap-1.5 text-left"
                      >
                        <span className="shrink-0 font-mono text-[10px] text-white/60">&lt;{item.tag}&gt;</span>
                        <span className="truncate">{item.label}</span>
                      </button>
                      {isActive && selectedItems.length === 1 && <button type="button" aria-label={`Actions for ${item.label}`} aria-haspopup="menu" onClick={event => {
                        const box=event.currentTarget.getBoundingClientRect()
                        setContextMenu({x:box.left,y:box.bottom,elementId:item.id})
                      }} className="inline-flex size-6 shrink-0 items-center justify-center rounded text-white/70 hover:bg-white/10 "><span aria-hidden="true">···</span></button>}
                      <button
                        type="button"
                        onClick={() => removeSelectedItem(item.id)}
                        aria-label={`Remove ${item.label} scope`}
                        title={`Remove ${item.label}`}
                        className="inline-flex size-5 shrink-0 items-center justify-center rounded-md text-white/60 transition-colors duration-150 hover:bg-white/[0.14] hover:text-white"
                      >
                        <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m6 6 12 12M18 6 6 18" />
                        </svg>
                      </button>
                    </span>
                  )
                })}
                {selectedItems.length === 1 && (
                  <button
                    type="button"
                    onClick={() => setToolsOpen(prev => !prev)}
                    aria-expanded={toolsOpen}
                    aria-controls="studio-element-inspector"
                    aria-label={toolsOpen ? 'Hide element tools' : 'Show element tools'}
                    title={toolsOpen ? 'Hide element tools' : 'Show element tools'}
                    className={`ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
                      toolsOpen
                        ? 'bg-white/[0.16] text-white'
                        : 'bg-white/[0.06] text-white/75 hover:bg-white/[0.11] hover:text-white'
                    }`}
                  >
                    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4" />
                    </svg>
                    <span>Tools</span>
                    <svg
                      aria-hidden="true"
                      width="11"
                      height="11"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={`transition-transform duration-200 ${toolsOpen ? 'rotate-180' : ''}`}
                    >
                      <path d="m18 15-6-6-6 6" />
                    </svg>
                  </button>
                )}
                {selectedItems.length > 1 && (
                  <button
                    type="button"
                    onClick={clearSelection}
                    title="Clear all selected elements (Esc)"
                    className="ml-auto shrink-0 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-medium text-muted/70 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white"
                  >
                    Clear
                  </button>
                )}
                {pendingAttachment && (
                  <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-white/[0.06] py-1 pr-1 pl-2 text-[11px] text-ink">
                    <span className="truncate">{pendingAttachment.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (selected && (selected.kind === 'media' || selected.id === 'section-hero')) {
                          applyMediaFile(selected.id === 'section-hero' ? 'hero-img' : selected.id, pendingAttachment.file)
                          setPendingAttachment(null)
                          return
                        }
                        if (editMode) {
                          applyMediaFile('hero-img', pendingAttachment.file)
                          setPendingAttachment(null)
                          return
                        }
                        setEditMode(true)
                        setEditDirty(false)
                        setNotice(`Edit mode on — click Apply to hero or pick an image to place ${pendingAttachment.name}.`)
                      }}
                      className="shrink-0 whitespace-nowrap rounded-md bg-white/[0.1] px-1.5 py-0.5 text-[10px] font-medium text-white transition-colors duration-150 hover:bg-white/[0.18]"
                    >
                      {selected && (selected.kind === 'media' || selected.id === 'section-hero')
                        ? `Use on ${selected.label}`
                        : editMode
                          ? 'Apply to hero'
                          : 'Apply in Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingAttachment(null)}
                      aria-label={`Remove ${pendingAttachment.name}`}
                      title="Remove attachment"
                      className="inline-flex size-5 shrink-0 items-center justify-center rounded-md text-muted/70 transition-colors duration-150 hover:bg-white/[0.12] hover:text-white"
                    >
                      <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m6 6 12 12M18 6 6 18" />
                      </svg>
                    </button>
                  </span>
                )}
              </div>
            )}
            </fieldset>
            <div className={`flex min-w-0 gap-1 ${builderComposerExpanded?'flex-col p-1.5':'items-center p-1 sm:p-1.5'}`}>
              <div className="relative min-w-0 flex-1">
              <StudioComposerTextarea
                ref={input}
                expanded={builderComposerExpanded}
                showTyping={builderShowTyping}
                aria-label={
                  selectedItems.length > 1
                    ? `Describe a change to ${selectedItems.length} selected items`
                    : selected
                      ? `Describe a change to ${selected.label}`
                      : 'Describe a website change'
                }
                placeholder={builderShowTyping||builderComposerFocused||builderComposerLocked?'':
                  selectedItems.length > 1
                    ? `Change ${selectedItems.length} selected items…`
                    : selected
                      ? selected.kind === 'media'
                        ? `Replace or restyle ${selected.label}…`
                        : selected.kind === 'container'
                          ? `Restyle ${selected.label} colors, spacing, or layout…`
                          : `Change only ${selected.label} text, color, or spacing…`
                      : 'What would you like to change?'
                }
                value={prompt}
                disabled={builderComposerLocked}
                maxLength={1000}
                onChange={event => {if(!builderComposerLocked&&!activeRunMetaRef.current&&!localBuildLock.current&&!mediaTurnRef.current){if(!event.target.value.trim())enhancedBuilderDraft.current=null;setPrompt(event.target.value)}}}
                onKeyDown={event => {
                  if(builderComposerLocked||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current){event.preventDefault();return}
                  if (event.key === 'Escape' && selected) {
                    event.preventDefault()
                    clearSelection()
                    return
                  }
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                rows={1}
              />
              {builderShowTyping&&<HomeTypingPlaceholder phrases={builderIdlePhrases}/>}
              </div>
              <div className={`flex min-w-0 items-center gap-1 ${builderComposerExpanded?'justify-between':'shrink-0 justify-end'}`}>
              <fieldset disabled={builderComposerLocked} className="contents">
              {builderComposerExpanded&&<ComposerAttachmentButton accept={HOME_MEDIA_ACCEPT} onChange={handleAttachFile} label={selected?.kind === 'media' ? `Replace ${selected.label}` : 'Attach image or video'} signedIn={Boolean(authUser)} onSignIn={OWNER_LOCAL_ONLY?undefined:()=>openAuthModal('signin')} disabled={builderComposerLocked} onMenuOpenChange={setBuilderAttachmentOpen} />}
              </fieldset>
              <div className="flex shrink-0 items-center gap-0 ml-auto">
              <fieldset disabled={builderComposerLocked} className="contents">
              <PromptAssistActions draft={prompt} alwaysVisible scope={JSON.stringify([authUser?.uid??null,activeProjectId,current,activePage.id,selectedItems.map(i=>i.id)])} enhanceDraft={hasDraft?value=>value===enhancedBuilderDraft.current?.brief.text?null:createBuilderEditBrief(value,site,selectedItems,selectionGraph):undefined} onApply={(hasDraft||!messages.length&&!selectedItems.length)&&!repairDraftRef.current&&!pendingAttachment&&!activeRun&&!localBuildBusy?text=>{if(activeProjectIdRef.current===activeProjectId&&currentRef.current===current&&getActivePage(siteRef.current).id===activePage.id&&JSON.stringify(selectedItemsRef.current.map(i=>i.id))===JSON.stringify(selectedItems.map(i=>i.id))&&(auth.currentUser?.uid??null)===(authUser?.uid??null)&&input.current?.value===prompt){if(hasDraft){const brief=createBuilderEditBrief(prompt,site,selectedItems,selectionGraph);if(brief?.text!==text)return;enhancedBuilderDraft.current={brief,owner:authUser?.uid??null,projectId:activeProjectId,version:current,site:canonicalJson(siteRef.current)}}else enhancedBuilderDraft.current=null;setPrompt(text);input.current?.focus()}}:undefined}/>
              </fieldset>
              <SendStopButton
                running={Boolean(activeRun)}
                canSend={!builderComposerLocked&&Boolean(prompt.trim())}
                onStop={stopActiveRun}
              />
              </div>
              </div>
            </div>
            {repairDraftRef.current&&!builderComposerLocked?<div className="px-2 pb-1"><button type="button" onClick={()=>{repairDraftRef.current=null;setPrompt('');setNotice('Scoped repair canceled. No dependency changed.')}} className="min-h-8 rounded-md px-2 text-xs text-muted hover:text-white ">Cancel scoped repair</button></div>:null}
          </StudioComposerFrame>
        </ProjectChatControls>
      </>} preview={<>
        <div className="relative min-h-0 flex-1 overflow-clip">
          <div
            aria-hidden={!privateAdminActive&&drawerView === 'map'}
            inert={!privateAdminActive&&drawerView === 'map'}
            className={`absolute inset-0 flex min-h-0 flex-col transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              !privateAdminActive&&drawerView === 'map'
                ? 'pointer-events-none scale-[0.985] opacity-0'
                : 'pointer-events-auto scale-100 opacity-100'
            }`}
          >
        {(privateAdminActive||hasDraft) && <PreviewToolbar
          protectedProject={privateAdminActive}
          onOpenSource={undefined}
          editMode={privateAdminActive?systemScope.visualEditing&&systemScope.view==='preview':editMode}
          editDirty={!privateAdminActive&&editDirty}
          onToggleEditMode={privateAdminActive?systemScope.toggleVisualEdit:toggleEditMode}
          pagesMenuRef={pagesMenuRef}
          pagesOpen={pagesOpen}
          setPagesOpen={setPagesOpen}
          activePage={privateAdminActive?systemEditorPages[0]:activePage}
          sitePages={privateAdminActive?systemEditorPages:sitePages}
          onSwitchSitePage={privateAdminActive?()=>{systemScope.navigate('preview');setPagesOpen(false)}:switchSitePage}
          onDeleteSitePage={privateAdminActive?scopeNoop:deleteSitePage}
          newPageName={privateAdminActive?'':newPageName}
          setNewPageName={privateAdminActive?scopeNoop:setNewPageName}
          onCreateSitePage={privateAdminActive?scopeNoop:createSitePage}
          deviceMenuRef={deviceMenuRef}
          deviceOpen={deviceOpen}
          setDeviceOpen={setDeviceOpen}
          device={device}
          setDevice={next=>{setDevice(next);if(privateAdminActive)systemScope.navigate('preview')}}
          canUndo={!privateAdminActive&&current>0}
          canRedo={!privateAdminActive&&current<versions.length-1}
          onUndo={privateAdminActive?scopeNoop:undoVersion}
          onRedo={privateAdminActive?scopeNoop:redoVersion}
          historyOpen={privateAdminActive?systemScope.view==='dependencies'||systemScope.view==='todo':historyOpen}
          onToggleHistory={privateAdminActive?()=>systemScope.navigate(systemScope.view==='dependencies'||systemScope.view==='todo'?'preview':'dependencies'):()=>setHistoryOpen(open=>!open)}
          expanded={expanded}
          onToggleExpanded={() => setExpanded(!expanded)}
          hiddenElements={privateAdminActive?[]:hiddenOnPage(site,activePage.id).map(id=>({id,label:getElementLabel(id)}))}
          onShowHidden={privateAdminActive?undefined:id=>setDraftElementVisibility(id,false)}
        />}
        <div className="relative flex min-h-0 flex-1 justify-center overflow-clip bg-panel p-2 sm:p-4 xl:p-5">
          {/* The full-width protected homepage already renders the same moving field. Keep the visible surrounding gutter static instead of allocating a second animated canvas. */}
          {systemUser&&systemScope.view==='preview'&&routeScene==='settled'?<div aria-hidden="true" data-system-static-gutter className="pointer-events-none absolute inset-0 bg-[#101012]" style={{backgroundImage:'radial-gradient(circle at center,rgba(110,110,110,.35) 0 1px,transparent 1.3px)',backgroundSize:'22px 22px'}}/>:<WaveguideBackground pulseKey={wavePulse+routeParticleKey} active={routeScene!=='loading'} interactive={routeScene==='settled'} background="#101012" />}
          {systemUser?<Suspense fallback={<span role="status" className="sr-only">Loading preview</span>}>
            {systemScope.view==='preview'?<SourceProjectCanvas device={device} editing={systemScope.visualEditing} selected={systemScope.selectedElement} candidate={systemScope.sourceStatus?.candidate} faultId={systemScope.faultElement} onReviewCandidate={()=>systemScope.navigate('source')} onGraph={systemScope.setRenderedGraph} onSelect={(id,visual)=>{systemScope.selectElement(id,visual);if(id)setMobilePanel('chat')}} onGraphLeaf={id=>{systemScope.selectElement(id);systemScope.navigate('dependencies');setMobilePanel('preview')}} onEditLeaf={(id,tab)=>{systemScope.selectElement(id,systemScope.selectedVisual??undefined);systemScope.setSelectionTab(tab);systemScope.setSelectionInspectorOpen(true);setMobilePanel('chat')}} onNotice={setNotice} onOpenHome={()=>{if(systemUser&&auth.currentUser?.uid===systemUser.uid)closePrivateAdmin(true)}} onContinueHome={(text,attachment)=>{if(!systemUser||auth.currentUser?.uid!==systemUser.uid)return;sourceHomeHandoff.current={owner:systemUser.uid,text,attachment};closePrivateAdmin(true)}}/>:<div className={`relative z-10 flex min-h-0 w-full min-w-0 flex-col ${systemScope.view==='source'?'overflow-auto':'overflow-hidden'}`}>{systemScope.view==='source'?<><button type="button" onClick={()=>systemScope.navigate('dependencies')} className="mb-2 rounded-md border border-line px-3 py-2 text-xs">Back to dependency graph</button><OwnerScopeSource key={systemUser.uid} user={systemUser} inspectPath={systemScope.inspectPath} inspectFunction={systemScope.inspectFunction} generatedFile={systemScope.generatedFile} request={systemScope.request} expectedRevision={systemScope.expectedRevision} importRequest={systemScope.importRequest} publishRequested={false} onStatus={systemScope.sourceResult} job={systemScope.sourceJob}/></>:(sourceProjectSite?<><div role="status" className="px-3 text-xs text-muted">{!systemScope.sourceDiagnostics?.moduleGraph?'Source inventory loading or unavailable. Dojo can retry with Audit source code.':null}{systemScope.queueUnavailable?' Private to-do retrieval unavailable.':null}</div><DependencyMapView key={systemScope.view} site={sourceProjectSite} projectGraph={sourceTree} onFocusedGraphChange={setFocusedMatrixGraph} projectLeafValue={editSourceGraphLeaf} onGraphAuthoring={prompt=>{if(systemScope.requestedDojo){setNotice('Wait for the current Dojo request.');return}systemScope.askDojo(prompt)}} initialTodo={systemScope.view==='todo'} projectGraphCommand={(mode,id)=>{systemScope.askDojo(/^(?:design-|matrix-v[45]-|matrix-draft-|site-root$)/.test(id??'')?(mode==='repair'?'Check graph ':'Compile graph ')+(id??'site-root'):/^source-(?:dir|module|function|region|regions|region-group):/.test(id??'')?(mode==='repair'?'Fix source scope: ':'Compile source scope: ')+id:mode==='repair'&&systemScope.faultElement===id?'Repair broken leaf':'Check graph '+(id??'site-root'));setMobilePanel('chat')}} initialFocusNodeId={systemScope.selectedElement||undefined} focusRequestKey={sourceMapFocusKey} onBackToSite={()=>systemScope.navigate('preview')} onApplySite={()=>{}} onInspectElement={id=>{if(id.startsWith('generated-code:')){systemScope.inspectGenerated(id.slice(15));setMobilePanel('preview');return}const fn=systemScope.sourceDiagnostics?.moduleGraph?sourceFunctionById(systemScope.sourceDiagnostics.moduleGraph,id):null,path=fn?.path??pathFromModuleId(id);if(path){systemScope.inspectSourceFile(path,fn??undefined);setMobilePanel('preview')}else{systemScope.inspectElement(id);setMobilePanel('chat')}}} onLog={()=>{}} /></>:<p role="status">Source project metadata unavailable.</p>)}</div>}
          </Suspense>:!hasDraft ? (() => {
            const newerBuilt = resolveNewerBuiltVersion(versions, current, messages)
            return (
              <div className="relative z-10 flex min-h-0 w-full min-w-0 flex-col gap-2">
                {newerBuilt && (
                  <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-shell/95 px-3 py-2 text-xs text-ink">
                    <span className="min-w-0">Viewing planning seed V{current + 1}. A newer built draft (V{newerBuilt.versionNumber}) is saved in this project.</span>
                    <button
                      type="button"
                      onClick={() => rollbackToVersion(newerBuilt.index)}
                      className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-black hover:bg-white/90"
                    >
                      Switch to Draft V{newerBuilt.versionNumber}
                    </button>
                  </div>
                )}
                <PlanningWorkingMap projectId={activeProjectId} revision={current}
                  plan={messages.at(-1)?.localBuildReceipt?undefined:messages.at(-1)?.localBuildPlan}
                  timeline={activeRun?.dependencyTimeline??readSavedTimeline([...messages].reverse().find(m=>m.dependencyTimeline)?.dependencyTimeline)}
                  busy={localBuildBusy} error={localBuildError} progress={planningProgress}/>
              </div>
            )
          })() : (() => {
            const spotlightIds = abClickSpotlight?.ids ?? []
            const activeBadge = abClickSpotlight ? abClickSpotlight.label : null
            const badgeCount = abClickSpotlight ? spotlightIds.length : 0
            return (
              <ProjectPreviewCanvas frameRef={iframeRef} revision={revision} onLoad={handleIframeLoad} title={`${projectDisplayName(activeProject)} website preview`} srcDoc={previewSrcDoc} device={device} editing={editMode} localOnly={OWNER_LOCAL_ONLY}>
                {activeBadge && (
                  <button
                    type="button"
                    onClick={() => {
                      if (abSpotlightTimerRef.current) {
                        window.clearTimeout(abSpotlightTimerRef.current)
                        abSpotlightTimerRef.current = null
                      }
                      setAbClickSpotlight(null)
                      setHoverPreviewSite(null)
                    }}
                    className="os-fade-in absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/80 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-sm transition-colors hover:border-white/45"
                  >
                    <span className="size-1.5 rounded-full bg-white" aria-hidden="true" />
                    <span>
                      {activeBadge}{badgeCount > 0 ? ` · ${badgeCount} ${badgeCount === 1 ? 'change' : 'changes'}` : ''}
                    </span>
                  </button>
                )}
              </ProjectPreviewCanvas>
            )
          })()}
        </div>
          </div>

          {!privateAdminActive&&<div
            aria-hidden={drawerView !== 'map'}
            inert={drawerView !== 'map'}
            className={`absolute inset-0 flex min-h-0 flex-col bg-shell p-2 sm:p-4 xl:p-5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              drawerView === 'map'
                ? 'pointer-events-auto scale-100 opacity-100'
                : 'pointer-events-none scale-[1.015] opacity-0'
            }`}
          >
            <DependencyMapView
              key={`${isolatedDepNodeId ?? 'site-root'}-${mapFocusKey}`}
              site={site}
              active={drawerView === 'map'}
              accountContext={accountDepContext}
              responsiveEvidence={responsiveEvidence}
              onRecheckResponsive={() => { setResponsiveEvidence(null); setResponsiveRecheck(n => n+1) }}
              onRepairResponsive={responsiveGeometryCandidates(site,responsiveEvidence).length?repairExactResponsiveLayout:undefined}
              onRetryCloudSync={retryCloudSync}
              onRequestOwnerInput={openMapOwnerInput}
              onReviewBrand={openMapBrandReview}
              localRepairAvailable={goalPassOwnerReady(auth.currentUser?.uid??null)}
              neoDagRun={neoDagMapRun?.projectId===activeProjectId&&(neoDagMapRun.running&&neoDagMapRun.baseVersion===current||!neoDagMapRun.running&&neoDagMapRun.resultVersion===current)?neoDagMapRun:(()=>{const e=[...messages].reverse().find(m=>m.neoDagExecution?.scope.projectId===activeProjectId&&m.neoDagExecution.resultVersion===current)?.neoDagExecution;return e?{projectId:activeProjectId,baseVersion:e.scope.baseVersion,resultVersion:current,running:false,nodes:Object.fromEntries(e.nodes.map(n=>[n.nodeId,n])),summary:neoDagSummary(e),execution:e}:null})()}
              neoBindings={neoBindings?.projectId===activeProjectId&&neoBindings.owner===(authUser?.uid??null)?neoBindings.ids:undefined}
              onRunNeoDag={(mode,nodeIds)=>executeSiteNeoDag(mode,{source:'map',text:mode==='repair'?'Fix current dependencies':'Compile current dependencies',nodeIds})}
              onAskDojoLeaf={id=>{setDrawerView('logs');setDrawerOpen(false);setMobilePanel('chat');const graph=buildDependencyMap(siteRef.current,undefined,responsiveEvidenceRef.current),node=graph.nodeMap[id];if(!node||node.accountRoute){setNotice('This dependency requires the current account or site context.');return}const ids=Object.values(graph.nodeMap).filter(n=>!n.accountRoute&&n.issues.length&&(n.id===id||getNodeAncestors(graph.parentMap,n.id).includes(id))).map(n=>n.id);if(!ids.length){setMessages(prev=>[...prev,{prompt:'Review '+node.label,reply:'No current direct issue was recorded on this branch. Rendered and service checks are separate.'}]);setMobilePanel('chat');return}const action=mapLeafAction(siteRef.current,node,{local:guest&&!auth.currentUser,approved:siteRef.current.sourceKind===GRAPH_RECIPE_VERSION});if(action?.kind==='answer'){openMapOwnerInput(id);return}if(action?.kind==='brand'){openMapBrandReview(id);return}void executeSiteNeoDag('repair',{source:'chat',text:'Fix '+node.label+' ['+id+']',nodeIds:ids,scopeLabel:node.label})}}
              humanWork={{automaticRepairEnabled:guest&&!auth.currentUser||Boolean(authUser&&verifiedAccountReady&&cloudStatus==='synced'),automaticRepairBlocked:automaticRepairBlocked?.projectId===activeProjectId&&automaticRepairBlocked.revision===current?automaticRepairBlocked.ids:[],responsiveUnavailable:responsiveEvidence?.key===layoutKey&&responsiveEvidence.state==='unknown',approved:site.sourceKind===GRAPH_RECIPE_VERSION&&messages.some(m=>m.localBuildPlan&&m.localBuildReceipt)}}
              onReviewPage={(pageId)=>{switchSitePage(pageId);setDrawerView('logs');setDrawerOpen(false);setMobilePanel('preview');setEditMode(true);setNotice('Viewing the exact page. No content was changed.')}}
              onApplyVerifiedRepair={(next,label,ids)=>commitVerifiedLocalRepair(site,next,label,ids)}
              onEditGraphLeaf={async(plan,expected)=>{if(plan.kind!=='style'||siteRef.current.styles[plan.id]?.[plan.key]!==expected)return false;const result=await executeTypedGraphEdit(siteRef.current,plan,'Edit dependency leaf '+plan.id+' · '+plan.key);return result.ok}}

              onRestoreApprovedLeaf={site.sourceKind===GRAPH_RECIPE_VERSION && messages.some(m=>m.localBuildPlan&&m.localBuildReceipt)? (nodeId)=>handleQuickFixFromLog({id:0,level:'error',source:'Dependency Map',message:'Restore exact approved value',time:formatTime(),depNodeId:nodeId}) : undefined}
              initialFocusNodeId={isolatedDepNodeId} initialTodo={mapInitialTodo}
              onBackToSite={() => setDrawerView('logs')}
              onApplySite={(nextSite, label, source, depNodeId) => {
                if (siteRef.current.buildPhase === 'awaiting-clarification') {
                  setNotice('Complete the plan before applying website repairs.')
                  return
                }
                commitSite(nextSite, label, source, undefined, depNodeId)
              }}
              onInspectElement={handleInspectFromDepMap}
              onOpenAccountView={view => openAuthModal(view)}
              onLog={addLog}
            />
          </div>}
        </div>
        {privateAdminActive?<DiagnosticsDrawer matrixWorkspace
          drawerOpen={sourceDrawerOpen} setDrawerOpen={setSourceDrawerOpen} logFilter={sourceLogFilter} setLogFilter={setSourceLogFilter}
          onToggleFilter={filter=>{setSourceDrawerOpen(open=>!(open&&sourceLogFilter===filter));setSourceLogFilter(filter)}}
          logs={sourceLogs} visibleLogs={sourceLogFilter==='all'?sourceLogs:sourceLogs.filter(l=>l.level===sourceLogFilter)}
          errorCount={sourceLogs.filter(l=>l.level==='error').length} warningCount={sourceLogs.filter(l=>l.level==='warning').length} infoCount={sourceLogs.filter(l=>l.level==='info').length}
          onClearLogs={()=>{systemScope.setSourceDiagnostics(null)}} onQuickFix={entry=>{if(entry.depNodeId){openSystemLogComponent(entry)}else if(entry.level==='error'){systemScope.askDojo(systemScope.faultElement?'Repair broken leaf':'Fix the code');setMobilePanel('chat')}}}
          getQuickActionLabel={entry=>entry.depNodeId?'Inspect component':entry.level==='error'?'Fix with Dojo':'Inspect'} onShowMap={openSystemLogComponent} onOpenDependencyMap={()=>{systemScope.selectElement('');systemScope.navigate('dependencies');setSourceDrawerOpen(false)}} dependencyView={systemScope.view==='dependencies'||systemScope.view==='todo'?systemScope.view:undefined} focusedGraphName={focusedMatrixGraph??sourceTree.root.label} currentVersionNumber={1} versionLabel={systemScope.sourceStatus?.candidate?.revision.slice(0,8)??'Matrix'} responsiveStatus="pending" onShowResponsive={()=>systemScope.navigate('dependencies')} hostInstancePair={hostInstancePair} siteInstancePair={siteInstancePair} />:<DiagnosticsDrawer
          drawerOpen={drawerOpen}
          setDrawerOpen={setDrawerOpen}
          logFilter={logFilter}
          setLogFilter={setLogFilter}
          onToggleFilter={toggleLogFilter}
          logs={logs}
          visibleLogs={visibleLogs}
          errorCount={errorCount}
          warningCount={warningCount}
          infoCount={infoCount}
          onClearLogs={() => setLogs([])}
          onQuickFix={handleQuickFixFromLog}
          getQuickActionLabel={entry=>{
            if(entry.depNodeId===DOJO_RUNTIME_NODE_ID)return 'Inspect'
            const node=entry.depNodeId?buildDependencyMap(siteRef.current,accountDepContext,responsiveEvidenceRef.current).nodeMap[entry.depNodeId]:undefined
            return node?mapLeafAction(siteRef.current,node,{local:guest&&!auth.currentUser,approved:siteRef.current.sourceKind===GRAPH_RECIPE_VERSION&&messages.some(m=>m.localBuildPlan&&m.localBuildReceipt)})?.label??'Review':'Review'
          }}

          onShowMap={openDepMapForNode}
          onOpenDependencyMap={()=>openDepMapForNode()} onOpenTodo={()=>openSiteTodo()} dependencyView={drawerView==='map'?mapInitialTodo?'todo':'dependencies':undefined}
          currentVersionNumber={current + 1}
          responsiveStatus={hasDraft ? layoutVerified ? 'verified' : responsiveEvidence?.key === layoutKey && responsiveEvidence.state === 'failed' ? 'failed' : 'pending' : undefined}
          onShowResponsive={() => openDepMapForNode({level:layoutVerified ? 'info' : 'error',depNodeId:RESPONSIVE_LEAF_ID})}
          hostInstancePair={hostInstancePair}
          siteInstancePair={siteInstancePair}
          onReplayTour={() => setTourOpen(true)}
        />}
      </>} />

    {!privateAdminActive&&<>
    <div
      aria-hidden={!historyOpen}
      onClick={() => setHistoryOpen(false)}
      className={`fixed inset-0 z-40 bg-black/55 backdrop-blur-[1px] transition-opacity duration-200 ${historyOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
    />
    <aside
      aria-label="History changelog"
      aria-hidden={!historyOpen}
      inert={!historyOpen}
      className={`fixed inset-y-0 right-0 z-50 flex w-[min(92vw,372px)] flex-col border-l border-line bg-panel shadow-2xl transition-transform duration-200 ease-out ${historyOpen ? 'translate-x-0' : 'pointer-events-none translate-x-full'}`}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Icon name="history" size={16} />
          <h2 className="text-sm font-semibold text-white">History changelog</h2>
          <span className="rounded-md bg-raised px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted">
            {versions.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setHistoryOpen(false)}
          aria-label="Close history changelog"
          className="inline-flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-raised hover:text-white"
        >
          <Icon name="close" size={16} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <ol className="relative space-y-3 before:absolute before:top-3 before:bottom-3 before:left-[11px] before:w-px before:bg-line">
          {versions
            .map((version, index) => ({ version, index }))
            .reverse()
            .map(({ version, index }) => {
              const isCurrent = index === current
              return (
                <li key={index} className="relative pl-7">
                  <span
                    aria-hidden="true"
                    className={`absolute top-2.5 left-1.5 size-2.5 rounded-full border-2 border-panel ${isCurrent ? 'bg-white' : version.published ? 'bg-sky-400' : 'bg-line'}`}
                  />
                  <div className={`rounded-xl p-3 transition-colors ${isCurrent ? 'bg-white/[0.08]' : 'bg-white/[0.035] hover:bg-white/[0.06]'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-bold text-white">V{index + 1}</span>
                        {isCurrent && (
                          <span className="rounded bg-white px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-black">
                            Current
                          </span>
                        )}
                        {version.published && (
                          <span title="Local legacy release flag; check Published links for server-confirmed state" className="rounded bg-white/[0.12] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/80">
                            Marked
                          </span>
                        )}
                      </div>
                      {version.time && (
                        <time className="tabular-nums text-[10px] text-muted">{version.time}</time>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink wrap-break-word">{version.label}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isCurrent}
                        onClick={() => rollbackToVersion(index)}
                        className="inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/[0.07] px-2.5 text-[11px] font-medium text-ink transition-colors hover:bg-white/[0.13] hover:text-white disabled:opacity-35"
                      >
                        <Icon name="history" size={12} />
                        <span>{isCurrent ? 'Active' : 'Roll back'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={version.site.buildPhase === 'awaiting-clarification'}
                        onClick={() => {
                          if (version.site.buildPhase === 'awaiting-clarification') return
                          const capabilityBlockers=capabilityReleaseBlockers(version.capabilityBindings,version.site)
                          if(capabilityBlockers.length){setNotice(capabilityBlockers[0]);return}
                          setPublishConnectionsOpen(false)
                          setPublishTarget({ site: version.site, versionIndex: index })
                          setPublishModalOpen(true)
                        }}
                        className="inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-white/90"
                      >
                        <Icon name="globe" size={12} />
                        <span>Publish</span>
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
        </ol>
      </div>
    </aside>
    {privateAdminActive&&systemUser&&systemScope.ready&&systemScope.publishRequested&&<Suspense fallback={null}><OwnerScopePublish key={systemUser.uid} user={systemUser} graph={sourceTree.root} job={systemScope.sourceJob} priorDiagnostics={systemScope.sourceDiagnostics} onDiagnostics={systemScope.setSourceDiagnostics} onClose={systemScope.closePublish} onPrepareCandidate={()=>systemScope.navigate('source')} onInspect={id=>{if(sourceTree.nodeMap[id]){systemScope.selectElement(id);systemScope.navigate('dependencies');setSourceMapFocusKey(n=>n+1);setMobilePanel('preview')}else setNotice('This compiler diagnostic has no exact mapped component yet. Audit source first.')}}/></Suspense>}
    <PublishModal
      open={publishModalOpen&&!privateAdminActive}
      startInConnections={publishConnectionsOpen}
      returnFocus={()=>projectsRef.current?.querySelector<HTMLElement>('button[aria-label$="site switcher"]')??null}
      projectName={activeProject.name}
      projectId={activeProject.id}
      hasPublishedRevision={versions.some(v=>v.published===true)}
      versionIndex={publishTarget?.versionIndex ?? current}
      versionLabel={`V${(publishTarget?.versionIndex ?? current) + 1}`}
      versionSnapshot={versions[publishTarget?.versionIndex??current]}
      domainDraft={domainDraftAt(publishTarget?.versionIndex??current)}
      onDomainDraftChange={draft=>updateDomainDraft(publishTarget?.versionIndex??current,draft)}

      site={publishTarget?.site ?? site}
      responsiveEvidence={responsiveEvidence}
      capabilityBlockedReason={capabilityReleaseBlockers(versions[publishTarget?.versionIndex??current]?.capabilityBindings,publishTarget?.site??site)[0]}
      authUser={authUser}
      exporting={exporting}
      onClose={() => {setPublishModalOpen(false);setPublishConnectionsOpen(false)}}
      onSignIn={async () => {
        setAuthModalOpen(true)
      }}
      onFixLocal={kind=>{
        const target=publishTarget?.site??site,idx=publishTarget?.versionIndex??current
        if(activeProjectIdRef.current!==activeProjectId||currentRef.current!==idx||JSON.stringify(siteRef.current)!==JSON.stringify(target)){
          setNotice('That release revision changed. Open Publish again for the current version.');return
        }
        if(kind==='plan'){setMobilePanel('chat');setDrawerOpen(false);setDrawerView('logs');setNotice('Complete the required plan questions or approval in chat.');return}
        if(kind==='revision'){setNotice('The exact saved revision is unavailable. Review the saved project before reopening Publish.');return}
        if(kind==='responsive'){setResponsiveEvidence(null);setResponsiveRecheck(n=>n+1);openDepMapForNode({level:'error',depNodeId:RESPONSIVE_LEAF_ID});return}
        const compiled=buildDependencyMap(siteRef.current,undefined,responsiveEvidenceRef.current)
        const path=findFailingLeafPath(compiled.root,false)
        const node=path?compiled.nodeMap[path[path.length-1]]:undefined
        if(!node||node.id===RESPONSIVE_LEAF_ID){openDepMapForNode({level:'error',depNodeId:node?.id??'site-root'});setNotice('Review the remaining connection and dependency checks. No release requested.');return}
        if(canRequestOwnerAnswer(node)){prefillOwnerRepair(node.id);return}
        if(fixDependencyNode(siteRef.current,node).site!==siteRef.current){
          void handleQuickFixFromLog({id:0,level:'error',source:'Publish',message:'Fix exact blocked dependency',time:formatTime(),depNodeId:node.id});return
        }
        openDepMapForNode({level:'error',depNodeId:node.id})
        setNotice('This dependency needs separate verification. No release requested.')
      }}
      onDownloadHtml={() => exportSite(publishTarget?.site ?? site, publishTarget?.versionIndex ?? current)}
      onProgress={(phase,completion=0) => {
        if (activeProjectIdRef.current !== activeProjectId || currentRef.current !== (publishTarget?.versionIndex ?? current)) return
        if (phase === 'confirmed' && JSON.stringify(normalizeSite(siteRef.current)) !== JSON.stringify(normalizeSite(publishTarget?.site ?? site))) { setPublishProgress('idle'); return }
        setPublishCompletion(completion)
        setPublishProgress(phase)
      }}
      onPublished={(slug, url) => {
        if (activeProjectIdRef.current !== activeProjectId) return
        const idx = publishTarget?.versionIndex ?? current
        const target = JSON.stringify(normalizeSite(publishTarget?.site ?? site))
        setVersions(prev => prev.map((v, vi) => (vi === idx && JSON.stringify(normalizeSite(v.site)) === target ? { ...v, published: true } : v)))
        setNotice(`Published verified HTTPS link: ${url}`)
        addLog('info', 'Publish', `Published verified release link: ${url}`)
      }}
      onUnpublished={slug => {
        setNotice(`Unpublished verified release: ${slug}`)
        addLog('info', 'Publish', `Unpublished verified release: ${slug}`)
      }}
    />
    <AuthModal
      onGuestSignIn={beginGuestSignIn} guestHandoffStatus={guestHandoffStatus}
      open={authModalOpen}
      initialView={authModalView}
      authUser={authUser}
      cloudStatus={cloudStatus}
      projects={projects}
      onOpenProject={switchProject}
      onCreateNew={()=>finishHomePlanning(false)}
      onClose={() => setAuthModalOpen(false)}
      onAuthenticated={provider => {
        setAuthTick(t => t + 1)
        setNotice(`Signed in with ${provider}. Syncing projects…`)
      }}
      onProfileUpdated={message => {
        setAuthTick(t => t + 1)
        setNotice(message)
      }}
      onOpenDepMapAccount={() => {
        setMapInitialTodo(false)
        setIsolatedDepNodeId('group-account')
        setMapFocusKey(k => k + 1)
        setDrawerView('map')
        setMobilePanel('preview')
      }}
    />
    {contextMenu && selected && contextMenu.elementId === selected.id && (() => {
      const cardMatch = site.journeys.find(t => `card-${t.id}` === selected.id)
      const plans = site.pricing ?? defaultPricing
      const planMatch = plans.find(p => `plan-${p.id}` === selected.id)
      const quotes = site.testimonials ?? defaultTestimonials
      const quoteMatch = quotes.find(t => `testimonial-${t.id}` === selected.id)
      const faqs = site.faq ?? defaultFaq
      const faqMatch = faqs.find(f => `faq-item-${f.id}` === selected.id)
      const canDup = Boolean(cardMatch || planMatch || quoteMatch || faqMatch)
      const deleteTarget = safeDeleteTarget(site,activePage.id,selected.id)
      const canDel = Boolean(deleteTarget)
      const hidden = hiddenOnPage(site,activePage.id).includes(selected.id)
      const canHide = canHideElement(site,activePage.id,selected.id)
      const selStyle = site.styles[selected.id]
      const hasGeom = Boolean(selStyle?.width || selStyle?.height || selStyle?.transform)
      const selectedDependency=(()=>{try{return hoverPreviewSite?null:resolvePreviewDependency(buildDependencyMap(site),selectionGraph??buildElementGraph(site),selected,activePage.id)}catch{return null}})()
      let pairDecision:GraphPairDecision;try{pairDecision=planGraphPair(site,[selected],selectionGraph??buildElementGraph(site))}catch{pairDecision={reason:'The exact renderer graph for '+selected.id+' could not be read.'}}
      return (
        <PreviewContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          selected={selected}
          parentLabel={parentLabel}
          hasOverrides={hasSelectedOverrides}
          hasGeometryOverrides={hasGeom}
          canMoveUp={moveMeta.canMoveUp}
          canMoveDown={moveMeta.canMoveDown}
          canDuplicate={canDup}
          canDelete={canDel}
          deleteLabel="Delete"
          deleteDetail={deleteTarget?.kind === 'record' ? 'Remove this page-owned item and its own saved overrides. Other items remain intact. Undo restores the previous revision.' : 'Remove this section from this page. Its reusable content records are retained. Undo restores the previous revision.'}
          canHide={canHide}
          hidden={hidden}
          onVisibility={() => setDraftElementVisibility(selected.id,!hidden)}
          onClose={() => setContextMenu(null)}
          onOpenTab={(tab, mediaTab) => {
            setToolsOpen(true)
            setInspectorFocus(prev => ({ tab, mediaTab, token: prev.token + 1 }))
            setMobilePanel('chat')
          }}
          aiPairAvailable={Boolean(pairDecision.plan&&!activeRun&&!localBuildBusy)}
          aiPairReason={pairDecision.reason??(activeRun||localBuildBusy?'Wait for the current Dojo task to complete.':undefined)}
          onViewDependency={selectedDependency?()=>{if(currentRef.current!==current||activeProjectIdRef.current!==activeProjectId||getActivePage(siteRef.current).id!==activePage.id){setNotice('Selection changed. Reopen the current element menu.');return}let live=null;try{live=resolvePreviewDependency(buildDependencyMap(siteRef.current),buildElementGraph(siteRef.current),selected,activePage.id)}catch{}if(!live||live.id!==selectedDependency.id){setNotice('The selected dependency is no longer uniquely available.');return}openDepMapForNode({level:'info',depNodeId:live.id})}:undefined}
          onAskAiPair={() => void startGraphPair('Compare A/B styles for '+selected.label,[selected],false)}
          onDuplicate={
            cardMatch
              ? () => duplicateJourneyCard(cardMatch.id)
              : planMatch
                ? () => duplicatePricingPlan(planMatch.id)
                : quoteMatch
                  ? () => duplicateTestimonial(quoteMatch.id)
                  : faqMatch
                    ? () => duplicateFaqItem(faqMatch.id)
                    : undefined
          }
          onMove={moveSelectedElement}
          onSelectParent={selectParentElement}
          onReset={() => resetElementOverrides(selected.id)}
          onResetGeometry={() => resetElementGeometry(selected.id)}
          onDelete={() => deleteContextElement(selected.id)}
        />
      )
    })()}
    <div role="status" className={notice ? 'os-studio-notice absolute right-3 top-[72px] z-10 flex max-w-[calc(100%-1.5rem)] max-h-[calc(100%-5rem)] overflow-y-auto overscroll-contain items-center gap-2 rounded-xl bg-[#1a1a1c]/95 px-3 py-2 text-xs text-white shadow-[0_14px_40px_rgba(0,0,0,0.62)] backdrop-blur-xl lg:bottom-12 lg:top-auto lg:gap-3 lg:px-4 lg:py-2.5 lg:text-sm' : 'sr-only top-0 left-0'}>
      <span className="min-w-0 break-words">{notice}</span>
      {notice && noticeUndoIndex !== null && (
        <button
          type="button"
          onClick={() => {
            rollbackToVersion(noticeUndoIndex)
            setNoticeUndoIndex(null)
            setNotice('')
          }}
          className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-black hover:bg-white/90"
        >
          Undo
        </button>
      )}
      {notice && <button type="button" aria-label="Dismiss notification" onClick={()=>{setNotice('');setNoticeUndoIndex(null)}} className="grid size-7 shrink-0 place-items-center rounded-md text-white/65 hover:bg-white/10 hover:text-white "><Icon name="close" size={13}/></button>}
    </div>
    <OnboardingTour open={tourOpen} onClose={() => setTourOpen(false)} />
    </>}
  </div>{routeOverlay}</>
}
