import type {NeoDagExecution,NeoDagMapRun} from '../neoDagPresentation'
import type {SiteNeoMode} from '../siteNeoDependencyDag'
import type {ContextMenuTab,ContextMenuMediaTab} from '../PreviewContextMenu'
import type {HumanWorkOptions} from '../humanDependencyWork'
import type {ResponsiveEvidence} from '../responsiveVerification'
import type {AccountDepContext,AccountViewId,DepNode,DependencyCompileResult} from '../dependencyMap'
import type {Site} from '../builderData'
import type {GraphLeafValue} from '../components/GraphParameters'

export type TraceState = {
  running: boolean
  direction: 'down' | 'up' | 'idle'
  message: string
  activePath: string[]
  focusedId: string | null
  fixesApplied: number
}

export type DependencyMapViewProps={
  site: Site
  projectGraph?:DependencyCompileResult
  codeTools?:import('react').ReactNode
  projectGraphCommand?:(mode:'audit'|'repair',nodeId:string)=>void
  projectLeafValue?:(node:DepNode)=>GraphLeafValue|null
  onGraphAuthoring?: (prompt:string)=>void
  onFocusedGraphChange?: (label:string|null)=>void
  onEditGraphLeaf?:(plan:import('../dojoGraphEdit').GraphEditPlan,expectedBefore:string)=>Promise<boolean>
  active?: boolean
  accountContext?: AccountDepContext
  responsiveEvidence?: ResponsiveEvidence | null
  onRecheckResponsive?: () => void
  onRepairResponsive?: () => Promise<void>
  onRetryCloudSync?: () => Promise<void>
  onRestoreApprovedLeaf?: (nodeId: string) => Promise<void>
  onRequestOwnerInput?: (nodeId:string)=>void
  onReviewBrand?: (nodeId:string)=>void
  onReviewPage?: (pageId:string)=>void
  localRepairAvailable?: boolean
  humanWork?: HumanWorkOptions
  onApplyVerifiedRepair?: (site:Site,label:string,nodeIds:string[])=>boolean
  neoDagRun?:NeoDagMapRun|null
  neoBindings?:Record<string,string>
  onRunNeoDag?:(mode:SiteNeoMode,nodeIds?:readonly string[])=>Promise<NeoDagExecution|null>
  onAskDojoLeaf?:(nodeId:string)=>void
  initialFocusNodeId?: string | null
  focusRequestKey?:number
  initialTodo?:boolean
  onBackToSite?: () => void
  onApplySite: (nextSite: Site, label: string, source?: string, depNodeId?: string) => void
  onInspectElement: (elementId: string, pageId?: string, tab?:ContextMenuTab,mediaTab?:ContextMenuMediaTab) => void
  onOpenAccountView?: (view: AccountViewId) => void
  onLog: (level: 'error' | 'warning' | 'info', source: string, message: string, depNodeId?: string) => void
}
