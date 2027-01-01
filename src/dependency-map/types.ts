import type {Site} from '../builderData'

export type DepStatus = 'ok' | 'warning' | 'error'

export type DepIssue = {
  id: string
  severity: 'error' | 'warning'
  code: string
  message: string
  fixLabel: string
}

export type DepNodeKind =
  | 'site'
  | 'group'
  | 'page'
  | 'section'
  | 'card'
  | 'leaf'
  | 'theme'
  | 'asset'

export type AccountViewId = 'signin' | 'signup' | 'reset' | 'verify' | 'profile' | 'security' | 'my-sites'

export type AccountDepContext = {
  signedIn: boolean
  email?: string | null
  displayName?: string | null
  emailVerified?: boolean
  providerLabel?: string
  isPasswordUser?: boolean
  cloudStatus?: 'idle' | 'syncing' | 'synced' | 'error'
  cloudFailureReason?: string
  cloudRetryable?: boolean
}

export type DepNode = {
  id: string
  label: string
  sublabel: string
  kind: DepNodeKind
  elementId?: string
  pageId?: string
  accountRoute?: AccountViewId
  requirementIds?: string[]
  matrixContract?: {purpose:string;inputs:string[];outputs:string[];checks:string[]}
  status: DepStatus
  ownStatus: DepStatus
  issues: DepIssue[]
  issueCount: number
  errorCount: number
  warningCount: number
  children: DepNode[]
}

export type DependencyCompileResult = {
  root: DepNode
  nodeMap: Record<string, DepNode>
  parentMap: Record<string, string | null>
  totalNodes: number
  errorCount: number
  warningCount: number
  okCount: number
  compiled: boolean
}

export type DepMapAssumption = {
  depNodeId: string
  question: string
  detail: string
  options: string[]
}

export type AutoCompileReport = {
  site: Site
  compiled: DependencyCompileResult
  fixesApplied: string[]
  fixedNodeIds: string[]
  assumptions: DepMapAssumption[]
  remainingErrorNodeId?: string
  remainingWarningNodeId?: string
}
