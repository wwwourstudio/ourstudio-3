import {routeSpecialPrompt} from './workspace-prompt/routeSpecialPrompt'
import {routeEvidencePrompt} from './workspace-prompt/routeEvidencePrompt'
import {routeRequirementPrompt} from './workspace-prompt/routeRequirementPrompt'
import {routeExactEditPrompt} from './workspace-prompt/routeExactEditPrompt'
import {routeFeaturePrompt} from './workspace-prompt/routeFeaturePrompt'
import {workspacePlanQuestionnaireActions} from './workspace-interaction/workspacePlanQuestionnaireActions'
import {workspaceCapabilityQuestionnaireActions} from './workspace-interaction/workspaceCapabilityQuestionnaireActions'
import {workspacePageActions} from './workspace-interaction/workspacePageActions'
import {workspaceBrandActions} from './workspace-interaction/workspaceBrandActions'
import {workspaceMessageActions} from './workspace-interaction/workspaceMessageActions'
import {workspaceProjectMaintenance} from './workspaceProjectMaintenance'
import {workspaceMediaActions} from './workspaceMediaActions'
import {workspaceProjectNavigation} from './workspaceProjectNavigation'
import {normalizeDojoAddress} from './dojoEvidenceQuestion'
import {createBuilderEditBrief,resolveBuilderEditBrief,type BuilderEditBrief} from './builderEditBrief'
import {validAxiomChatReceipt} from './axiomBrowserRuntime/chat'
import {researchProviderLabel,validResearchSource,verifyResearchReceipt} from './neoResearch'
import {GithubAuditCard} from './GithubAuditCard'
import {type GoalPassReceipt} from './localGoalPass'
import {responsiveGeometryCandidates} from './responsiveGeometryRepair'
import {verifyOwnerLocalSession} from './localMotionClient'
import {OWNER_LOCAL_ONLY} from './localOnlyMode'
import {MOTION,PEEL} from '../kits/axiom-site-dojo-scoped-companion-v1/capability-catalog.mjs'
import {LocalDojoMotion} from './components/LocalDojoMotion'
import {generalNewSiteScope} from './generalDojoIntent'
import {originalLocalPrompt,advisoryPromptFor} from './promptBrief'
import {detectCategory} from './plannerContract'
import {startBlog} from './localBlog'
import {BlogEditor} from './components/BlogEditor'
import {verifySavedPreviewPair} from './initialPreviewVerifier'
import {canonicalJson,sha256} from './releaseProtocol'
import {bindSiteNeoDagScope} from './siteNeoDependencyDag'
import {neoDagSummary,type NeoDagExecution,type NeoDagMapRun} from './neoDagPresentation'
import {neoIdForNode} from './neoDependencyDag'
import {runLocalGraph} from './localCompute'
import { assistantPlainText, exactRewindVersion, messageTiming, timestampAppendedMessages } from './chatMessageActions'
import {BrandKitWorkflowCard} from './components/BrandKitWorkflowCard'
import {BRAND_KIT_LEAF} from './brandKitWorkflow'
import {useCloudStatus} from './workspace-owner/useCloudStatus'
import {useOwnerPersistence} from './workspace-owner/useOwnerPersistence'
import {useGuestPersistence} from './workspace-owner/useGuestPersistence'
import {useGuestRecovery} from './workspace-owner/useGuestRecovery'
import {FooterSocialCard} from './components/FooterSocialCard'
import {type RepairQuestionBinding} from './repairQuestion'
import {canRequestOwnerAnswer} from './dependencyMap'
import {deriveProjectChecklist} from './projectChecklist'
import {ProjectChecklistCard} from './components/ProjectChecklistCard'
import {WorkspaceEditorToolPanel} from './components/WorkspaceEditorToolPanel'
import {WorkspaceEditingComposer} from './components/WorkspaceEditingComposer'
import {workspaceMediaAttachmentActions} from './workspaceMediaAttachmentActions'
import {WorkspaceEditor} from './components/WorkspaceEditor'
import {ProjectPreviewCanvas} from './components/ProjectPreviewCanvas'
import {ProjectChatTranscript,ProjectChatControls} from './components/ProjectChatSurface'
import {useAccountDepContext} from './useAccountDepContext'
import {useOwnedProjectGraphWorkspace} from './project-graph/useProjectGraphWorkspace'
import {createSiteAdoptionPort} from './project-graph/site-adoption'
import {commitWorkspaceSite} from './workspaceSiteCommit'
import {ProjectGraphMapSurface,ProjectGraphChatTurns} from './project-graph/ProjectGraphSurface'
import {parseProjectGraphRequest} from './project-graph/plan'
import {useWorkspaceRouteEntrance,useWorkspaceInitialRoute} from './useWorkspaceRouteEntrance'
import {WorkspaceHistoryDrawer} from './components/WorkspaceHistoryDrawer'
import {useScopedHistory} from './useScopedHistory'
import {WorkspaceSystemDiagnostics} from './components/WorkspaceSystemDiagnostics'
import {useWorkspaceSystemPresentation} from './useWorkspaceSystemPresentation'
import {WorkspaceSystemView} from './components/WorkspaceSystemView'
import {WorkspaceSystemDrawers} from './components/WorkspaceSystemDrawers'
import {WorkspaceSystemUnavailable} from './components/WorkspaceSystemUnavailable'
import {WorkspaceSystemChat} from './components/WorkspaceSystemChat'
import {WorkspaceNotice} from './components/WorkspaceNotice'
import {Assistant,OurStudioSparkle,projectAssistantPresentation,activeProjectAssistantPresentation} from './components/StudioAssistant'
import {builderNextActions,isTodoListRequest,nextLeafAction,type BuilderNextAction} from './builderNextActions'
import {rankDojoSuggestions,type SuggestionRequest} from './neoComposerRank'
import {builderComposerDrafts} from './builderComposerDrafts'
import {DomainChoicePanel,initialDomainDraft,type DomainFormDraft} from './components/DomainChoicePanel'
import {validReleaseChatAction} from './releaseChatAction'
import {ReleaseChatActionCard} from './components/ReleaseChatActionCard'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminAccess'
import {useSystemEditorScope,systemEditorIdentity,systemEditorPages} from './useSystemEditorScope'
import {SYSTEM_PROJECT_ID} from './protectedSystemProject'
import {queueQuestionBlock as composerQuestionBlock} from './promptQueue'
import {PrivateChatMemoryCard,useProjectChatRollup} from './components/PrivateChatMemoryCard'
import {BrandKitSummary} from './components/BrandKitSummary'
import { buildElementGraph } from './elementGraph'
import {selectedElementRole} from './selectedElementRole'
import {resolvePreviewDependency} from './todoContext'
import {historicalProgress} from './chatProgressPresentation'
import { RESPONSIVE_LEAF_ID, responsiveKey, validResponsiveEvidence, verifyResponsiveSite, type ResponsiveEvidence } from './responsiveVerification'
import { compileApprovedGraph, GRAPH_RECIPE_VERSION } from './graphSiteCompiler'
import { discoverPrivateDojoStage, executePrivateDojoStage } from './privateDojoStageClient'
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type ReactNode, type SetStateAction } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import {
  requestAiImages,
  slugifyPage,
} from './aiClient'
import { computeVariantDiff } from './abDiff'
import { extractVariantVisualPreview } from './abScope'
import { AssumptionChecklist } from './AssumptionChecklist'
import { ChangeABCard } from './ChangeABCard'
import { saveCloudProject } from './cloudProjects'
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
import { answerHomeContext, homeRevisionKey } from './homeComposerContext'
import {mobilePlanningPanel} from './mobilePlanningPanel'
import {PlanningWorkingMap} from './components/PlanningWorkingMap'
import type {GraphNodeProgress} from './graphSiteCompiler'
import {resolveNewerBuiltVersion,planningStarterSuggestions} from './revisionCoherence'
import {bindAxiomInstancePair,type AxiomInstancePair} from './axiomSiteInstance'
import {OnboardingTour,readTourPersistence} from './components/OnboardingTour'
import {mapLeafAction} from './mapLeafAction'
import { DependencyMapView } from './DependencyMapView'
import type { SavedElementStyle } from './EditInspector'
import { draftContent } from './ownerDrafts'
import { auth, firebaseTarget, signOutUser } from './firebase'
import { clearOtherVerificationRequest } from './emailVerificationFlow'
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
import { readGuestHandoff, type GuestHandoff } from './guestDraftRecovery'
import {projectDisplayName,projectNameAfterBuild,isPlaceholderProjectName} from './projectDisplayName'
import { createBlankProject, isEmptyPlanningProject, loadProjectsState, saveProjectsState, exportProjectBackup, importProjectBackup, type ProjectRecord } from './projectStorage'
import { PlanReviewCard } from './PlanReviewCard'
import { CapabilityInstallCard } from './components/CapabilityInstallCard'
import {capabilityReleaseBlockers,type CapabilityBindings} from './capabilityInstallFlow'
import {type ContextMenuMediaTab,type ContextMenuTab} from './PreviewContextMenu'
import {WorkspaceSelectionMenu} from './components/WorkspaceSelectionMenu'
import {workspaceVerifiedRepairActions} from './workspaceVerifiedRepairActions'
import {workspaceMapOwnerInputActions} from './workspaceMapOwnerInputActions'
import {workspaceResponsiveRepairActions} from './workspaceResponsiveRepairActions'
import {workspaceMapDiagnosticActions} from './workspaceMapDiagnosticActions'
import {workspaceSiteDagActions} from './workspaceSiteDagActions'
import {workspaceGoalPassActions} from './workspaceGoalPassActions'
import {workspaceTypedGraphEditActions} from './workspaceTypedGraphEditActions'
import {workspacePlanRunActions} from './workspacePlanRunActions'
import {stopWorkspaceActiveRun} from './workspaceStopRun'
import {workspaceContentActions} from './workspaceContentActions'
import {workspaceElementSelectionActions} from './workspaceElementSelectionActions'
import {workspaceElementMutationActions} from './workspaceElementMutationActions'
import {workspaceGraphPairActions} from './workspaceGraphPairActions'
import {workspacePreviewPairActions} from './workspacePreviewPairActions'
import {workspaceFirstDraftPairActions} from './workspaceFirstDraftPairActions'
import {useWorkspacePreviewEvents} from './useWorkspacePreviewEvents'
import {getSelectedMoveMeta} from './editorSelectionOperations'
import { canHideElement, hiddenOnPage, setElementHidden, safeDeleteTarget, deleteOwnedElement } from './elementVisibility'
import { PublishModal } from './PublishModal'
import { ThinkingTodo, type TodoRunState } from './ThinkingTodo'
import { VisualABCard, type VisualPreset } from './VisualABCard'
import { WaveguideBackground } from './WaveguideBackground'
import { StudioHome } from './components/StudioHome'
import { ImplementationPlanCard } from './components/ImplementationPlanCard'
import { DependencyGraphTimeline } from './components/DependencyGraphTimeline'
import { readSavedTimeline, type GraphTimelineSnapshot } from './dependencyTimeline'
import { StudioLoader,LocalInventoryUnavailable } from './components/StudioLoader'
import { PortalTransition } from './components/PortalTransition'
import { DOJO_RUNTIME_NODE_ID, DOJO_UNAVAILABLE,isDojoUnavailableMessage } from './dojoCapabilities'
import { readWorkspaceLocation, workspaceRouteProject, workspaceHref, isSystemGraphLocation, SYSTEM_PREVIEW_HREF, SYSTEM_TODO_HREF, systemWorkspaceReturnState, systemWorkspaceReturnProject } from './workspaceRoute'
import {
  assets,
  diffSiteChangedTargets,
  documentFor,
  getActivePage,
  getElementLabel,
  getParentElementId,
  normalizeSite,
  original,
  sectionLabels,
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
  const {initialStore,projects,setProjects,workspaceView,setWorkspaceView,activeProjectId,setActiveProjectId,guestInventoryUnavailable}=useWorkspaceInitialRoute(guest)
  const {workspaceViewRef,workspaceProjectRef,routeTargetRef,routeLoading,routePreviewReady,setRoutePreviewReady,routeParticleKey,routeScene,showRouteLoader,transitionWorkspace,finishRouteLoader}=useWorkspaceRouteEntrance(workspaceView,activeProjectId)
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
  const {memory:conversationMemory,rollup:chatRollup,expanded:memoryExpanded,setExpanded:setMemoryExpanded}=useProjectChatRollup(memoryProject,authUser?.uid??null)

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
  const [historyOpen,setHistoryOpen]=useScopedHistory(isSystemGraphLocation(window.location)?'system:'+(authUser?.uid??'pending'):'site:'+activeProjectId)
  const [accountOpen, setAccountOpen] = useState(false)
  const [privateAdminOwner,setPrivateAdminOwner]=useState<string|null>(null)
  const systemUser=authUser&&privateAdminOwner===authUser.uid?authUser:null
  const systemScope=useSystemEditorScope(systemUser)
  const sourceHomeHandoff=useRef<{owner:string;text:string;attachment?:File}|null>(null)
  useEffect(()=>{if(sourceHomeHandoff.current?.owner!==authUser?.uid)sourceHomeHandoff.current=null},[authUser?.uid])
  const systemPresentation=useWorkspaceSystemPresentation(systemUser,systemScope,{setMobilePanel,setNotice})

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
  const {cloudStatus,setCloudStatus,cloudFailures,cloudFailuresRef,cloudRetryInFlight,settleCloudPhase,recordCloudFailure}=useCloudStatus(guest)
  const accountDepContext=useAccountDepContext(authUser,authTick,cloudStatus,cloudFailures,activeProjectId)
  const openAuthModal = (view: AccountViewId = 'signin') => {
    if(OWNER_LOCAL_ONLY){setNotice('Cloud accounts are disabled in the owner-local build.');return}
    setAuthModalView(view)
    setAuthModalOpen(true)
  }
  useEffect(()=>{if(OWNER_LOCAL_ONLY||!isSystemGraphLocation(window.location))return;if(!authUser){setAuthModalView('signin');setAuthModalOpen(true);return}if(verifiedAccountReady&&verifiedPlatformAdmin&&privateAdminOwner!==authUser.uid){setAuthModalOpen(false);openPrivateAdmin()}},[authUser?.uid,verifiedAccountReady,verifiedPlatformAdmin,privateAdminOwner,systemRouteEpoch,openPrivateAdmin])
  const {cloudHydratedRef,projectGraphWorkspace}=useOwnedProjectGraphWorkspace(authUser,{...activeProject,versions,current},activeProjectId,!!(authUser&&verifiedAccountReady&&privateAdminOwner!==authUser.uid&&workspaceView==='builder'),()=>activeProjectIdRef.current,createSiteAdoptionPort(()=>auth.currentUser===authUser&&authUser&&cloudHydratedRef.current&&versionsRef.current[currentRef.current]&&(siteRef.current===versionsRef.current[currentRef.current].site||canonicalJson(siteRef.current)===canonicalJson(normalizeSite(versionsRef.current[currentRef.current].site)))?{ownerUid:authUser.uid,projectId:activeProjectIdRef.current,index:currentRef.current,version:versionsRef.current[currentRef.current],nextIndex:versionsRef.current.length}:null,(next,label,leaf)=>{const old=currentRef.current;commitSite(next,label,'Dojo / Neo','Exact authorized graph candidate adopted in the draft. Private sync remains separate.',leaf);setNoticeUndoIndex(old);setMobilePanel('preview')}))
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

  const {persistGuestProjects,persistGuestStyles}=useGuestPersistence({guest,guestInventoryUnavailable,activeProjectId,versions,current,messages,setProjects,setNotice,formatTime})

  const {drafts,confirmed,conflicts,cloudSnapshotRef,cloudWrites,ownerNameSave,acknowledgedCloud,deletingProjects,retryCloudSync,reconnect}=useOwnerPersistence({authUser,verifiedAccountReady,cloudHydratedRef,initialStore,projects,activeProject,activeProjectId,activeProjectIdRef,versions,current,messages,activeAbortRef,runTimersRef,runIntervalRef,openAuthModal,addLog,setProjects,setActiveProjectId,setVersions,setCurrent,setMessages,setPrompt,setMobilePanel,setRevision,setNotice,navigateWorkspace,cloudStatus,setCloudStatus,cloudFailuresRef,cloudRetryInFlight,recordCloudFailure,settleCloudPhase})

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

  function navigationActions(){return workspaceProjectNavigation({transitionWorkspace,setWorkspaceView,launchLockRef,brandKitReviewSerial,repairDraftRef,homeHandoffRef,setPendingAttachment,activeAbortRef,activeRunMetaRef,runTimersRef,runIntervalRef,clearAiSkeleton,setActiveRun,projects,activeProjectId,authUser,setProjectsOpen,setPrompt,setMobilePanel,setPublishModalOpen,setPublishTarget,setDrawerView,setActiveProjectId,setVersions,setCurrent,setMessages,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite,setRevision,setNotice,addLog,setLocalBuildError,siteRef,versionsRef,currentRef,setExpanded,setDrawerOpen,setProjects,activeProjectIdRef,persistGuestProjects})}
  function navigateWorkspace(projectId?: string, replace=false, verifiedBuild=false, opening:'new'|'saved'='saved'){return navigationActions().navigateWorkspace(projectId,replace,verifiedBuild,opening)}
  function cancelProjectRun(){return navigationActions().cancelProjectRun()}
  function switchProject(projectId:string,navigate=true){return navigationActions().switchProject(projectId,navigate)}
  function createProject(firstPrompt:string){return navigationActions().createProject(firstPrompt)}
  function startFromHome(firstPrompt:string,attachment?:File){return navigationActions().startFromHome(firstPrompt,attachment)}
  function openHomeProject(projectId:string,text?:string,attachment?:File){return navigationActions().openHomeProject(projectId,text,attachment)}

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
      if((authUser&&!cloudHydratedRef.current)||(guestInventoryUnavailable))return
      const target=workspaceRouteProject(projects,location.projectId,activeProjectId)
      if (!target) {
        navigateWorkspace(undefined, true)
        return
      }
      if(!transitionWorkspace('builder',target.id)&&leavingAdmin)showRouteLoader({portal:false,waitForPreview:true})
      switchProject(target.id, false)
      setWorkspaceView('builder')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [projects, activeProjectId, privateAdminOwner])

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

  function maintenanceActions(){return workspaceProjectMaintenance({projects,activeProject,activeProjectId,versions,current,messages,guest,authUser,setNotice,setRenamingActiveProject,setEditingProjectName,setProjects,persistGuestProjects,addLog,activeRun,localBuildBusy,verifiedAccountReady,cloudHydratedRef,conflicts,cloudWrites,acknowledgedCloud,confirmed,setBackupError,cancelProjectRun,setActiveProjectId,setVersions,setCurrent,setMessages,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite,setRevision,setPrompt,navigateWorkspace,privateAdminOwner,deletingProjects,cloudSnapshotRef,activeProjectIdRef,activeRunMetaRef,localBuildLock,mediaTurnRef,drafts,settleCloudPhase})}
  function renameActiveProject(rawName:string){return maintenanceActions().renameActiveProject(rawName)}
  async function renameHomeProject(projectId:string,rawName:string):Promise<void>{return maintenanceActions().renameHomeProject(projectId,rawName)}
  function downloadPrivateBackup(){return maintenanceActions().downloadPrivateBackup()}
  async function importPrivateBackup(file:File){return maintenanceActions().importPrivateBackup(file)}
  async function deleteProject(projectId:string){return maintenanceActions().deleteProject(projectId)}

  const {recoveryBusy,recoveryMessage,beginGuestSignIn,recoverDeviceDraft}=useGuestRecovery({guest,workspaceView,authUser,verifiedAccountReady,guestHandoff,onGuestHandoff,onGuestHandoffError,projects,activeProjectId,versions,current,messages,revision,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,cloudHydratedRef,drafts,cloudWrites,cloudSnapshotRef,conflicts,confirmed,acknowledgedCloud,cancelProjectRun,setProjects,setActiveProjectId,setVersions,setCurrent,setMessages,setPrompt,setMobilePanel,setRevision,navigateWorkspace,setSelectedItems,setEditMode,setEditDirty:value=>setEditDirty(value),setHoverPreviewSite})

  const {switchSitePage,createSitePage,deleteSitePage}=workspacePageActions({hoverPreviewSite,messages,currentRef,siteRef,versionsRef,setHoverPreviewSite,setPagesOpen,setVersions,setSelectedItems,lastScrollYRef,setRevision,setNotice,newPageName,setNewPageName,commitSite})

  const {addJourneyCard,duplicateJourneyCard,deleteJourneyCard,addPricingPlan,duplicatePricingPlan,deletePricingPlan,addTestimonial,duplicateTestimonial,deleteTestimonial,addFaqItem,duplicateFaqItem,deleteFaqItem,deletePageSection,setDraftElementVisibility,deleteContextElement,resetElementGeometry}=workspaceContentActions({siteRef,currentRef,commitSite,setNotice,setNoticeUndoIndex,setSelectedItems})

  function addLog(level: LogLevel, source: string, message: string, depNodeId?: string) {
    const id = nextLogId.current++
    // A missing AI runtime is an external dependency, never a site-content defect.
    const blocked = level === 'error' && isDojoUnavailableMessage(message)
    setLogs(prev => [{ id, level, source: blocked ? 'Dojo runtime' : source, message, time: formatTime(), depNodeId: blocked ? DOJO_RUNTIME_NODE_ID : depNodeId }, ...prev].slice(0, 100))
  }

  const [editDirty, setEditDirty] = useState(false)
  const {setSelectedSingle,patchSelectedItem,removeSelectedItem,focusSelectedItem,clearSelection,toggleAboutSection,selectParentElement,moveSelectedElement,toggleEditMode}=workspaceElementSelectionActions({site,siteRef,selected,selectedRef,selectedItemsRef,selectionGraph,activePage,iframeRef,setSelectedItems,editMode,editDirty,current,liveManualPreviewSite,setEditMode,setEditDirty,setWavePulse,setNotice,commitSite,addLog})
  const {updateElementStyle,updateElementText,updateElementLink,applyMediaFile,previewElementStyle,previewElementAnimation,replayElementAnimation,previewElementText,applyMediaUrl,resetElementOverrides}=workspaceElementMutationActions({siteRef,selectedItemsRef,activeProjectIdRef,editModeRef,hoverPreviewSite,iframeRef,setEditDirty,setNotice,commitSite,addLog,patchSelectedItem})

  function commitSite(nextSite: Site, label: string, source = 'Editor', logMessage?: string, depNodeId?: string, capabilityBindings?: CapabilityBindings, keepLivePreview=false) {
    commitWorkspaceSite({versionsRef,currentRef,siteRef,activeProjectIdRef,guest,projects,messages,formatTime,liveManualPreviewSite,pendingWaveRef,clearAiSkeleton,queuePixelWave,setHoverPreviewSite,setVersions,setCurrent,setWavePulse,setNotice,editModeRef,setEditDirty,addLog},nextSite,label,source,logMessage,depNodeId,capabilityBindings,keepLivePreview)
  }

  function workspaceVerifiedRepairActionsContext(){return workspaceVerifiedRepairActions({guest,activeProjectIdRef,activeProjectId,siteRef,setNotice,versionsRef,currentRef,formatTime,projects,messages,commitSite,setLogs})}
  function commitVerifiedLocalRepair(...args:Parameters<ReturnType<typeof workspaceVerifiedRepairActions>['commitVerifiedLocalRepair']>){return workspaceVerifiedRepairActionsContext().commitVerifiedLocalRepair(...args)}

  const {brandOwnerScope,openGuidedBrandKit,approveGuidedBrandKit,approveBrandParameters,closeGuidedBrandKit}=workspaceBrandActions({authUser,activeRun,localBuildBusy,brandKitApprovalLock,setNotice,siteRef,repairDraftRef,setPrompt,setHoverPreviewSite,setBrandingTab,setLogoStudioOpen,setSelectedItems,setDrawerView,setDrawerOpen,setMobilePanel,activeProjectIdRef,currentRef,guest,localMessagesRef,commitVerifiedLocalRepair,setMessages,verifiedAccountReady,cloudHydratedRef,ownerNameSave,cloudSnapshotRef,acknowledgedCloud,conflicts,confirmed,cloudWrites,setCloudStatus,recordCloudFailure,queuePixelWave,versionsRef,setProjects,setVersions,setCurrent,setWavePulse,settleCloudPhase,addLog,projects,messages,formatTime,commitSite})

  function workspaceMapOwnerInputActionsContext(){return workspaceMapOwnerInputActions({activeRun,localBuildBusy,setNotice,siteRef,activeProjectIdRef,currentRef,prompt,repairDraftRef,setPrompt,setDrawerView,setDrawerOpen,setMobilePanel,setSelectedItems,input,setLogoStudioOpen,setMemoryExpanded,openGuidedBrandKit,guest,localMessagesRef,setMessages})}
  function prefillOwnerRepair(...args:Parameters<ReturnType<typeof workspaceMapOwnerInputActions>['prefillOwnerRepair']>){return workspaceMapOwnerInputActionsContext().prefillOwnerRepair(...args)}
  function revealMapQuestion(...args:Parameters<ReturnType<typeof workspaceMapOwnerInputActions>['revealMapQuestion']>){return workspaceMapOwnerInputActionsContext().revealMapQuestion(...args)}
  function openMapBrandReview(...args:Parameters<ReturnType<typeof workspaceMapOwnerInputActions>['openMapBrandReview']>){return workspaceMapOwnerInputActionsContext().openMapBrandReview(...args)}
  function openMapOwnerInput(...args:Parameters<ReturnType<typeof workspaceMapOwnerInputActions>['openMapOwnerInput']>){return workspaceMapOwnerInputActionsContext().openMapOwnerInput(...args)}

  useWorkspacePreviewEvents({iframeRef,input,siteRef,editModeRef,lastScrollYRef,expanded,setExpanded,setContextMenu,setSelectedItems,setHoverPreviewSite,setMobilePanel,setEditMode,setEditDirty,updateElementText,updateElementStyle,switchSitePage,commitSite})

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
  function workspaceResponsiveRepairActionsContext(){return workspaceResponsiveRepairActions({responsiveRepairLock,activeRunMetaRef,localBuildLock,mediaTurnRef,editModeRef,hoverPreviewSite,siteRef,activeProjectIdRef,currentRef,responsiveEvidenceRef,authUser,verifiedAccountReady,cloudHydratedRef,guest,setNotice,imageUrls,commitSite,commitVerifiedLocalRepair,setResponsiveEvidence})}
  function repairExactResponsiveLayout(...args:Parameters<ReturnType<typeof workspaceResponsiveRepairActions>['repairExactResponsiveLayout']>){return workspaceResponsiveRepairActionsContext().repairExactResponsiveLayout(...args)}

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


  const {triggerAbSpotlight,startGraphPair,previewGraphPair,cancelGraphPair,chooseGraphPair}=workspaceGraphPairActions({siteRef,activeProjectIdRef,currentRef,localBuildLock,mediaTurnRef,activeAbortRef,activeRunMetaRef,setActiveRun,setLocalBuildBusy,setMessages,setPrompt,setMobilePanel,setNotice,setHoverPreviewSite,commitSite,abSpotlightTimerRef,setAbClickSpotlight,waveSeqRef,pendingWaveRef,iframeRef,goalPassOwnerReady,repairDraftRef,pendingAttachment,graphPairPreviewEpoch,localMessagesRef,setGraphPairFocus,setEditMode,setEditDirty,setSelectedItems,setToolsOpen,setNoticeUndoIndex})
  const {handleChooseAB}=workspacePreviewPairActions({siteRef,activeProjectIdRef,currentRef,localBuildLock,mediaTurnRef,activeAbortRef,activeRunMetaRef,setActiveRun,setLocalBuildBusy,setMessages,setPrompt,setMobilePanel,setNotice,setHoverPreviewSite,commitSite,messages,authUser,verifiedAccountReady,cloudHydratedRef,versionsRef,chooseGraphPair,triggerAbSpotlight,setDrawerOpen,setDrawerView,runPlanFlow,addLog})
  const {startFirstDraftPair}=workspaceFirstDraftPairActions({siteRef,activeProjectIdRef,currentRef,localBuildLock,setLocalBuildBusy,setMessages,setPrompt,setMobilePanel,setNotice,commitSite,authUser,verifiedAccountReady,cloudHydratedRef,setProjects})
  function mediaActions(){return workspaceMediaActions({setLogoStudioOpen,setSelectedItems,setWavePulse,setMessages,setMobilePanel,setNotice,addLog,siteRef,commitSite,triggerAbSpotlight,messages,current,imageUrls,authUser,selectedItemsRef,brandKitReviewSerial,activeRunMetaRef,localBuildLock,mediaTurnRef,setMediaTurn,activeProjectIdRef,currentRef})}
  function handleGenerateLogoPair(request:LogoPairRequest){return mediaActions().handleGenerateLogoPair(request)}
  function handleChooseLogo(msgIndex:number,choice:'A'|'B',spec:CustomLogoSpec){return mediaActions().handleChooseLogo(msgIndex,choice,spec)}
  function handleNextLogoPair(msgIndex:number){return mediaActions().handleNextLogoPair(msgIndex)}
  function startAiImageTurn(imagePrompt:string,targetId:string,targetLabel:string,batch=0,existingIndex?:number){return mediaActions().startAiImageTurn(imagePrompt,targetId,targetLabel,batch,existingIndex)}
  function handleChooseAiImage(msgIndex:number,choice:'A'|'B',option:AiImageOption){return mediaActions().handleChooseAiImage(msgIndex,choice,option)}
  function handleSwitchToCuratedVisual(msgIndex:number){return mediaActions().handleSwitchToCuratedVisual(msgIndex)}
  function handleChooseVisualPreset(msgIndex:number,choice:'A'|'B',preset:VisualPreset){return mediaActions().handleChooseVisualPreset(msgIndex,choice,preset)}

  const {handleFollowUp,handleAnswerClarifyingQuestion,handleSubmitClarifyingQuestions,handleEditClarifyingQuestions,handleApprovePlan,handleAdjustPlanAnswers,handleDismissPlan,handleRetryAction}=workspacePlanQuestionnaireActions({setHoverPreviewSite,setBrandingTab,setLogoStudioOpen,setSelectedItems,setMobilePanel,setNotice,chat,runPrompt,setMessages,messages,activeRun,openGuidedBrandKit,siteRef,activeProjectIdRef,currentRef,commitVerifiedLocalRepair,runPlanFlow,addLog,handleChooseAB})

  const {copyAssistantMessage,reuseAssistantMessage,requestRewind,handleRewindPreview,handleRewindResetSiteAndChat}=workspaceMessageActions({activeProjectIdRef,localMessagesRef,setNotice,activeRun,localBuildBusy,prompt,input,repairDraftRef,pendingAttachment,selectedItems,setPrompt,setMobilePanel,activeProjectId,versionsRef,currentRef,setRewindConfirm,rewindConfirm,rollbackToVersion,setDrawerView,formatTime,setVersions,setCurrent,setMessages,setSelectedItems,setEditMode,setEditDirty,setHoverPreviewSite,setRevision,setWavePulse,addLog})

  function workspaceMapDiagnosticActionsContext(){return workspaceMapDiagnosticActions({switchProject,hasDraft,openAuthModal,setMapInitialTodo,setIsolatedDepNodeId,setMapFocusKey,setMobilePanel,setDrawerOpen,setDrawerView,siteRef,responsiveEvidenceRef,setNotice,setResponsiveRecheck,guest,messages,openMapBrandReview,openMapOwnerInput,currentRef,authUser,directHosting,activeProjectId,ownerStageToken,acknowledgedCloud,activeProjectIdRef,commitSite,commitVerifiedLocalRepair,executeSiteNeoDag,hoverPreviewSite,switchSitePage,mapPreviewFocusRef,selectedItemsRef,iframeRef,setEditMode,setToolsOpen,setLogoStudioOpen,setInspectorFocus,setSelectedSingle})}
  function openSiteTodo(...args:Parameters<ReturnType<typeof workspaceMapDiagnosticActions>['openSiteTodo']>){return workspaceMapDiagnosticActionsContext().openSiteTodo(...args)}
  function openDepMapForNode(...args:Parameters<ReturnType<typeof workspaceMapDiagnosticActions>['openDepMapForNode']>){return workspaceMapDiagnosticActionsContext().openDepMapForNode(...args)}
  function handleQuickFixFromLog(...args:Parameters<ReturnType<typeof workspaceMapDiagnosticActions>['handleQuickFixFromLog']>){return workspaceMapDiagnosticActionsContext().handleQuickFixFromLog(...args)}
  function handleInspectFromDepMap(...args:Parameters<ReturnType<typeof workspaceMapDiagnosticActions>['handleInspectFromDepMap']>){return workspaceMapDiagnosticActionsContext().handleInspectFromDepMap(...args)}

  function runPlanFlow(...args:Parameters<ReturnType<typeof workspacePlanRunActions>['runPlanFlow']>){return workspacePlanRunActions({siteRef,currentRef,versionsRef,activeProjectIdRef,activeProjectName:activeProject.name,activeAbortRef,activeRunMetaRef,input,setPrompt,setLogoStudioOpen,setWavePulse,setActiveRun,setMessages,setNotice,addLog,commitSite}).runPlanFlow(...args)}
  function stopActiveRun(){return stopWorkspaceActiveRun({activeAbortRef,activeRunMetaRef,runIntervalRef,runTimersRef,clearAiSkeleton,activeRun,input,setActiveRun,setNotice,addLog,setMessages})}

  const {commitFooterSocialLinks,saveFooterSocialRequest,finishCapabilityQuestionnaire,scopedModuleRemoval,confirmCapabilityRemoval}=workspaceCapabilityQuestionnaireActions({guest,activeProjectIdRef,activeProjectId,setNotice,siteRef,versionsRef,currentRef,projects,messages,commitSite,activeRun,localBuildBusy,setMessages,authUser,setSelectedItems})

  function openCurrentReleaseReview(){
    if(OWNER_LOCAL_ONLY){setNotice('Publishing is disabled in this owner-local build. Export a private backup from the project menu.');return}
    setPublishConnectionsOpen(false)
    if(siteRef.current.buildPhase==='awaiting-clarification'){setNotice('Complete planning and build a draft before publishing.');return}
    const blockers=capabilityReleaseBlockers(versionsRef.current[currentRef.current]?.capabilityBindings,siteRef.current)
    if(blockers.length){setNotice(blockers[0]);return}
    setPublishProgress('idle');setPublishCompletion(0)
    setPublishTarget({site:siteRef.current,versionIndex:currentRef.current});setPublishModalOpen(true)
  }

  useEffect(()=>{const u=goalUndo.current;if(u&&(u.projectId!==activeProjectId||u.owner!==(authUser?.uid??null)||u.version!==current))goalUndo.current=null},[activeProjectId,authUser?.uid,current])

  function goalPassOwnerReady(owner:string|null){return owner===(authUser?.uid??null)&&(owner===null?guest:verifiedAccountReady&&cloudHydratedRef.current&&acknowledgedCloud.current.has(activeProjectIdRef.current)&&!conflicts.current.has(activeProjectIdRef.current))}
  function workspaceSiteDagActionsContext(){return workspaceSiteDagActions({siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,hasDraft,goalPassOwnerReady,setNotice,responsiveEvidenceRef,activeAbortRef,setLocalBuildBusy,setActiveRun,setMobilePanel,setNeoDagMapRun,localMessagesRef,commitVerifiedLocalRepair,commitSite,neoDagUndo,setMessages,setPrompt,setAutomaticRepairBlocked})}
  function executeSiteNeoDag(...args:Parameters<ReturnType<typeof workspaceSiteDagActions>['executeSiteNeoDag']>){return workspaceSiteDagActionsContext().executeSiteNeoDag(...args)}
  function undoNeoDag(...args:Parameters<ReturnType<typeof workspaceSiteDagActions>['undoNeoDag']>){return workspaceSiteDagActionsContext().undoNeoDag(...args)}
  function workspaceGoalPassActionsContext(){return workspaceGoalPassActions({siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,goalPassOwnerReady,setNotice,responsiveEvidenceRef,setLocalBuildBusy,setMessages,setPrompt,commitSite,goalUndo,addLog,setMobilePanel,executeSiteNeoDag})}
  function executeGoalPass(...args:Parameters<ReturnType<typeof workspaceGoalPassActions>['executeGoalPass']>){return workspaceGoalPassActionsContext().executeGoalPass(...args)}
  function undoGoalPass(...args:Parameters<ReturnType<typeof workspaceGoalPassActions>['undoGoalPass']>){return workspaceGoalPassActionsContext().undoGoalPass(...args)}
  function workspaceTypedGraphEditActionsContext(){return workspaceTypedGraphEditActions({siteRef,activeProjectIdRef,currentRef,activeRunMetaRef,localBuildLock,mediaTurnRef,hasDraft,setNotice,setLocalBuildBusy,activeAbortRef,setActiveRun,setMessages,setPrompt,commitSite,setNoticeUndoIndex,setEditMode,setEditDirty,setSelectedItems,setMobilePanel,systemUser,authUser,verifiedAccountReady,cloudHydratedRef})}
  function executeTypedGraphEdit(...args:Parameters<ReturnType<typeof workspaceTypedGraphEditActions>['executeTypedGraphEdit']>){return workspaceTypedGraphEditActionsContext().executeTypedGraphEdit(...args)}
  function applyImageAppearanceEdit(...args:Parameters<ReturnType<typeof workspaceTypedGraphEditActions>['applyImageAppearanceEdit']>){return workspaceTypedGraphEditActionsContext().applyImageAppearanceEdit(...args)}
  function runPrompt(rawText: string, overrideItems?: SelectedElement[], options?: { autoApply?: boolean }) {
    const incoming=rawText.trim()
    const enhanced=enhancedBuilderDraft.current
    const normalized=resolveBuilderEditBrief(incoming,siteRef.current,overrideItems??selectedItems,enhanced?.brief,Boolean(enhanced&&enhanced.owner===(auth.currentUser?.uid??null)&&enhanced.projectId===activeProjectIdRef.current&&enhanced.version===currentRef.current&&enhanced.site===canonicalJson(siteRef.current)))
    if(normalized.reason){setNotice(normalized.reason);return}
    const text=normalizeDojoAddress(normalized.text??incoming)
    if (!text) return
    if(activeRun||localBuildBusy||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current){setNotice('Wait for the current request to finish. Your draft is unchanged.');return}
    const request={incoming,text,overrideItems}
    if(routeSpecialPrompt({selectedItems,pendingAttachment,repairDraftRef,setPrompt,setMobilePanel,localBuildLock,setLocalBuildBusy,projectGraphWorkspace,setMessages,activeProjectIdRef,currentRef,siteRef,hasDraft,authUser,verifiedAccountReady,cloudHydratedRef,setNotice,startGraphPair,goalPassOwnerReady,commitSite},request))return
    if(routeEvidencePrompt({selectedItems,pendingAttachment,repairDraftRef,hasDraft,siteRef,responsiveEvidenceRef,executeSiteNeoDag,setMessages,setPrompt,setMobilePanel,activeProject,executeGoalPass,checklistGraph,checklist,authUser,verifiedAccountReady,cloudHydratedRef,setNotice,activeProjectIdRef,currentRef,localBuildLock,setLocalBuildBusy},request))return
    const snapshot=routeRequirementPrompt({siteRef,checklist,checklistGraph,guest,pendingAttachment,selectedItems,setMessages,setPrompt,setMobilePanel,repairDraftRef,activeRun,localBuildBusy,authUser,activeProjectIdRef,currentRef,setRequestedTodo,chat,localMessagesRef,revealMapQuestion,setNotice,openGuidedBrandKit,verifiedAccountReady,cloudHydratedRef,hasDraft,openMapOwnerInput,handleInspectFromDepMap,startFirstDraftPair,runPlanFlow,builderDraftOptions},request)
    if(!snapshot)return
    if(routeExactEditPrompt({pendingAttachment,activeProject,guest,authUser,verifiedAccountReady,cloudHydratedRef,ownerNameSave,setNotice,activeProjectIdRef,currentRef,siteRef,localBuildLock,setLocalBuildBusy,cloudSnapshotRef,acknowledgedCloud,conflicts,confirmed,cloudWrites,setCloudStatus,queuePixelWave,versionsRef,setProjects,setHoverPreviewSite,setVersions,setCurrent,setMessages,setWavePulse,setPrompt,setMobilePanel,settleCloudPhase,addLog,recordCloudFailure,reconnect,formatTime,localMessagesRef,updateElementStyle,updateElementText},request,snapshot))return
    routeFeaturePrompt({pendingAttachment,hasDraft,executeTypedGraphEdit,setPrompt,setMobilePanel,setMessages,executeGoalPass,commitFooterSocialLinks,activeProjectIdRef,currentRef,commitSite,versionsRef,current,scopedModuleRemoval,setSelectedItems,setNoticeUndoIndex,setNotice,runPlanFlow,handleGenerateLogoPair,startAiImageTurn},request,snapshot)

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

  const {routeMediaFile,handleAttachFile}=workspaceMediaAttachmentActions({builderComposerLocked,interactionLocked:()=>Boolean(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current),authUser,selected,editMode,setNotice,addLog,applyMediaFile,setPendingAttachment})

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

  const moveMeta = getSelectedMoveMeta(site,selected)
  const parentId = selected ? getParentElementId(selected.id) : null
  const parentLabel = parentId ? getElementLabel(parentId) : null
  const hasSelectedOverrides = selected
    ? Boolean(site.styles[selected.id] || site.textOverrides[selected.id] || site.mediaOverrides[selected.id])
    : false

  if(guestInventoryUnavailable)return <LocalInventoryUnavailable/>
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
  if(privateAdminActive&&!systemScope.ready)return <WorkspaceSystemUnavailable failed={systemScope.failed} onRetry={systemScope.retry} onClose={()=>closePrivateAdmin()}/>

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
      onOpenHistory={()=>setHistoryOpen(true)}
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
    />} chat={systemUser?<WorkspaceSystemChat systemUser={systemUser} systemScope={systemScope} sourceProjectSite={systemPresentation.sourceProjectSite} getToken={privateAdminToken} setMobilePanel={setMobilePanel} onClose={()=>closePrivateAdmin()}/>:<>
        <ProjectChatTranscript scrollRef={chat}>
            {messages.length === 0 && !activeRun && (
              <Assistant showLabel>
                <p className="leading-relaxed text-muted">{hasDraft ? 'Your saved website draft is ready to preview. Use Edit to select or rearrange its elements.' : activeProject.initialPrompt ? 'Planning has not finished. Your original prompt is saved below; send it when you are ready to resume.' : 'Describe what you would like to build. We will clarify the missing details before building.'}</p>
              </Assistant>
            )}
            {hasDraft&&!logoStudioOpen&&<BlogEditor key={activeProjectId+':'+current} site={site} save={next=>commitSite(next,'Article added to draft')}/>}
            {hasDraft&&<BrandKitSummary site={site} onOpen={()=>{setBrandingTab('parameters');setLogoStudioOpen(true);setSelectedItems([]);setMobilePanel('chat')}}/>}
            {guest&&hasDraft&&!isEmptyPlanningProject(activeProject)&&<div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-white/[0.07] px-2.5 py-2 text-[11px] text-muted" role="note"><span className="min-w-0 flex-1">{OWNER_LOCAL_ONLY?'Local draft stays on this device.':'Guest draft stays on this device.'}</span>{!OWNER_LOCAL_ONLY&&<button type="button" className="rounded-md px-1.5 py-1 font-medium text-white/80 hover:bg-white/5 hover:text-white " onClick={()=>openAuthModal('signin')}>Sign in to save your work</button>}</div>}
            {conversationMemory&&chatRollup&&<PrivateChatMemoryCard key={activeProjectId+authUser?.uid} memory={conversationMemory} rollup={chatRollup} scope={activeProjectId} open={memoryExpanded} onToggle={()=>setMemoryExpanded(v=>!v)}/>}
            {messages.map((message, i) => !memoryExpanded&&chatRollup?.indices.has(i)?null:<div key={i} id={'studio-chat-message-'+i} className="space-y-4">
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
            <ProjectGraphChatTurns workspace={projectGraphWorkspace}/>
        </ProjectChatTranscript>
        <ProjectChatControls>
          <WorkspaceEditorToolPanel branding={logoStudioOpen && !selected && (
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
              onUploadLogo={mediaActions().handleUploadCustomLogo}
              onResetLogo={mediaActions().handleResetLogo}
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
            selectedItems={selectedItems} selected={selected} lastSingleSelectedRef={lastSingleSelectedRef} toolsOpen={toolsOpen} inspectorProps={{site,imageUrls,parentLabel,hasOverrides:hasSelectedOverrides,canMoveUp:moveMeta.canMoveUp,canMoveDown:moveMeta.canMoveDown,onSelectParent:selectParentElement,onMove:moveSelectedElement,onClearSelection:clearSelection,onPreviewStyle:previewElementStyle,onCommitStyle:updateElementStyle,onPreviewAnimation:previewElementAnimation,onReplayAnimation:replayElementAnimation,onPreviewText:previewElementText,onCommitText:updateElementText,onCommitLink:updateElementLink,onNavigatePage:switchSitePage,onMediaFile:applyMediaFile,onMediaUrl:applyMediaUrl,onToggleAbout:toggleAboutSection,onAddCard:addJourneyCard,onDuplicateCard:duplicateJourneyCard,onDeleteCard:deleteJourneyCard,onAddPlan:addPricingPlan,onDuplicatePlan:duplicatePricingPlan,onDeletePlan:deletePricingPlan,onAddTestimonial:addTestimonial,onDuplicateTestimonial:duplicateTestimonial,onDeleteTestimonial:deleteTestimonial,onAddFaq:addFaqItem,onDuplicateFaq:duplicateFaqItem,onDeleteFaq:deleteFaqItem,onRequestImageEdit:applyImageAppearanceEdit,onRequestImagePair:(targetId,imgPrompt)=>startAiImageTurn(imgPrompt,targetId,getElementLabel(targetId)),requestedTab:inspectorFocus.tab,requestedMediaTab:inspectorFocus.mediaTab,requestedTabToken:inspectorFocus.token}}
            savedElementStyles={savedElementStyles} messages={messages} setSavedElementStyles={setSavedElementStyles} persistGuestStyles={persistGuestStyles} setNotice={setNotice} resetElementOverrides={resetElementOverrides} resetElementGeometry={resetElementGeometry} updateElementStyle={updateElementStyle} remixElement={(label,el)=>{setMobilePanel('chat');runPrompt(`Remix ${label} with 2 fresh, distinct A/B style and layout variations`,[el])}} motionScope={()=>{const ownerScope=brandOwnerScope();return ownerScope?{ownerScope,projectId:activeProjectId,revision:current}:undefined}}/>
          <WorkspaceEditingComposer submit={submit} builderComposerExpanded={builderComposerExpanded} builderDrafts={builderDrafts} ranked={neoRank?.scope===suggestionKey} builderComposerLocked={builderComposerLocked} builderComposerFocused={builderComposerFocused} setBuilderComposerFocused={setBuilderComposerFocused} interactionLocked={()=>Boolean(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current)} dragDepthRef={dragDepthRef} setComposerDragActive={setComposerDragActive} composerDragActive={composerDragActive} routeMediaFile={routeMediaFile}
            selected={selected} selectedItems={selectedItems} editMode={editMode} prefillBuilderDraft={prefillBuilderDraft} focusSelectedItem={focusSelectedItem} setContextMenu={setContextMenu} removeSelectedItem={removeSelectedItem} setToolsOpen={setToolsOpen} toolsOpen={toolsOpen} clearSelection={clearSelection} pendingAttachment={pendingAttachment} applyMediaFile={applyMediaFile} setPendingAttachment={setPendingAttachment} setEditMode={setEditMode} setEditDirty={setEditDirty} setNotice={setNotice}
            input={input} builderShowTyping={builderShowTyping} prompt={prompt} onDraftChange={value=>{if(!value.trim())enhancedBuilderDraft.current=null;setPrompt(value)}} builderIdlePhrases={builderIdlePhrases} handleAttachFile={handleAttachFile} signedIn={Boolean(authUser)} onSignIn={OWNER_LOCAL_ONLY?undefined:()=>openAuthModal('signin')} setBuilderAttachmentOpen={setBuilderAttachmentOpen}
            promptAssistProps={{draft:prompt,alwaysVisible:true,scope:JSON.stringify([authUser?.uid??null,activeProjectId,current,activePage.id,selectedItems.map(i=>i.id)]),enhanceDraft:hasDraft?value=>value===enhancedBuilderDraft.current?.brief.text?null:createBuilderEditBrief(value,site,selectedItems,selectionGraph):undefined,onApply:(hasDraft||!messages.length&&!selectedItems.length)&&!repairDraftRef.current&&!pendingAttachment&&!activeRun&&!localBuildBusy?text=>{if(activeProjectIdRef.current===activeProjectId&&currentRef.current===current&&getActivePage(siteRef.current).id===activePage.id&&JSON.stringify(selectedItemsRef.current.map(i=>i.id))===JSON.stringify(selectedItems.map(i=>i.id))&&(auth.currentUser?.uid??null)===(authUser?.uid??null)&&input.current?.value===prompt){if(hasDraft){const brief=createBuilderEditBrief(prompt,site,selectedItems,selectionGraph);if(brief?.text!==text)return;enhancedBuilderDraft.current={brief,owner:authUser?.uid??null,projectId:activeProjectId,version:current,site:canonicalJson(siteRef.current)}}else enhancedBuilderDraft.current=null;setPrompt(text);input.current?.focus()}}:undefined}}
            running={Boolean(activeRun)} stopActiveRun={stopActiveRun} repairPending={Boolean(repairDraftRef.current)} cancelRepair={()=>{repairDraftRef.current=null;setPrompt('');setNotice('Scoped repair canceled. No dependency changed.')}}/>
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
          historyOpen={historyOpen}
          onToggleHistory={()=>setHistoryOpen(open=>!open)}
          expanded={expanded}
          onToggleExpanded={() => setExpanded(!expanded)}
          hiddenElements={privateAdminActive?[]:hiddenOnPage(site,activePage.id).map(id=>({id,label:getElementLabel(id)}))}
          onShowHidden={privateAdminActive?undefined:id=>setDraftElementVisibility(id,false)}
        />}
        <div className="relative flex min-h-0 flex-1 justify-center overflow-clip bg-panel p-2 sm:p-4 xl:p-5">
          {/* The full-width protected homepage already renders the same moving field. Keep the visible surrounding gutter static instead of allocating a second animated canvas. */}
          {systemUser&&systemScope.view==='preview'&&routeScene==='settled'?<div aria-hidden="true" data-system-static-gutter className="pointer-events-none absolute inset-0 bg-[#101012]" style={{backgroundImage:'radial-gradient(circle at center,rgba(110,110,110,.35) 0 1px,transparent 1.3px)',backgroundSize:'22px 22px'}}/>:<WaveguideBackground pulseKey={wavePulse+routeParticleKey} active={routeScene!=='loading'} interactive={routeScene==='settled'} background="#101012" />}
          {systemUser?<WorkspaceSystemView user={systemUser} systemScope={systemScope} presentation={systemPresentation} device={device} onNotice={setNotice} onOpenHome={()=>{if(auth.currentUser?.uid===systemUser.uid)closePrivateAdmin(true)}} onContinueHome={(text,attachment)=>{if(auth.currentUser?.uid!==systemUser.uid)return;sourceHomeHandoff.current={owner:systemUser.uid,text,attachment};closePrivateAdmin(true)}}/>:!hasDraft ? (() => {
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

          {!privateAdminActive&&<ProjectGraphMapSurface active={drawerView==='map'} workspace={projectGraphWorkspace} onPlan={parent=>{if(prompt.trim()){setNotice('Finish the current prompt first.');return}setDrawerView('logs');setDrawerOpen(false);setMobilePanel('chat');setPrompt('Plan a workflow for [name] under '+parent)}}>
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
          </ProjectGraphMapSurface>}
        </div>
        {privateAdminActive?<WorkspaceSystemDiagnostics systemScope={systemScope} presentation={systemPresentation} setMobilePanel={setMobilePanel} hostInstancePair={hostInstancePair} siteInstancePair={siteInstancePair}/>:<DiagnosticsDrawer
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

    {systemUser&&systemScope.ready?<WorkspaceSystemDrawers user={systemUser} systemScope={systemScope} presentation={systemPresentation} publishEnabled={privateAdminActive} historyOpen={historyOpen} onCloseHistory={()=>setHistoryOpen(false)}/>:!isSystemGraphLocation(window.location)&&<WorkspaceHistoryDrawer mode="site" historyOpen={historyOpen} versions={versions} current={current} onClose={()=>setHistoryOpen(false)} onRollback={rollbackToVersion} onPublish={(version,index)=>{
      if(version.site.buildPhase==='awaiting-clarification'||isSystemGraphLocation(window.location))return
      const blockers=capabilityReleaseBlockers(version.capabilityBindings,version.site);if(blockers.length){setNotice(blockers[0]);return}
      setPublishConnectionsOpen(false);setPublishTarget({site:version.site,versionIndex:index});setPublishModalOpen(true)
    }}/>}

    {!privateAdminActive&&<>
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
    <WorkspaceSelectionMenu contextMenu={contextMenu} selected={selected} site={site} pageId={activePage.id} parentLabel={parentLabel}
      hasSelectedOverrides={hasSelectedOverrides} moveMeta={moveMeta} hoverPreviewSite={hoverPreviewSite} selectionGraph={selectionGraph}
      busy={Boolean(activeRun||localBuildBusy)} onClose={()=>setContextMenu(null)}
      onOpenTab={(tab,mediaTab)=>{setToolsOpen(true);setInspectorFocus(prev=>({tab,mediaTab,token:prev.token+1}));setMobilePanel('chat')}}
      onViewDependency={expectedId=>{if(!selected)return;if(currentRef.current!==current||activeProjectIdRef.current!==activeProjectId||getActivePage(siteRef.current).id!==activePage.id){setNotice('Selection changed. Reopen the current element menu.');return}let live=null;try{live=resolvePreviewDependency(buildDependencyMap(siteRef.current),buildElementGraph(siteRef.current),selected,activePage.id)}catch{}if(!live||live.id!==expectedId){setNotice('The selected dependency is no longer uniquely available.');return}openDepMapForNode({level:'info',depNodeId:live.id})}}
      onAskAiPair={()=>{if(selected)void startGraphPair('Compare A/B styles for '+selected.label,[selected],false)}}
      setDraftElementVisibility={setDraftElementVisibility} duplicateJourneyCard={duplicateJourneyCard} duplicatePricingPlan={duplicatePricingPlan}
      duplicateTestimonial={duplicateTestimonial} duplicateFaqItem={duplicateFaqItem} moveSelectedElement={moveSelectedElement}
      selectParentElement={selectParentElement} resetElementOverrides={resetElementOverrides} resetElementGeometry={resetElementGeometry}
      deleteContextElement={deleteContextElement}/>
    <WorkspaceNotice notice={notice} noticeUndoIndex={noticeUndoIndex} onUndo={index=>{rollbackToVersion(index);setNoticeUndoIndex(null);setNotice('')}} onDismiss={()=>{setNotice('');setNoticeUndoIndex(null)}}/>
    <OnboardingTour open={tourOpen} onClose={() => setTourOpen(false)} />
    </>}
  </div>{routeOverlay}</>
}
