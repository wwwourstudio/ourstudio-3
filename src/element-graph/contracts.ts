/** Versioned compiler recipe; bump when renderer structure/behavior changes, not for customer inputs. */
export const ELEMENT_GRAPH_RECIPE = 'ourstudio.documentFor/element-graph/v1' as const
export type ElementGraphReference = { schema: 1; recipe: typeof ELEMENT_GRAPH_RECIPE; source: 'version.site' }
export const elementGraphReference = (): ElementGraphReference => ({ schema: 1, recipe: ELEMENT_GRAPH_RECIPE, source: 'version.site' })

export type RenderRule = { id: string; selector: string; condition: string; declarations: string }
export type ElementDefinition = { id: string; tag: string; role: string; parentDefinition?: string }
export type ParameterInstance = {
  id: string; parentId: string | null; pageId: string; elementId?: string; definitionId: string
  attributes: Record<string, string>; directText: string; inlineCss: string
  sourceReferences: string[]; declaredStyle: Record<string, unknown>; parameters: Record<string, unknown>
  ruleIds: string[]; childIds: string[]; browserValidation: 'not-measured'
}
export type ElementGraph = {
  recipe: ElementGraphReference; definitions: Record<string, ElementDefinition>
  instances: Record<string, ParameterInstance>; roots: string[]; rules: Record<string, RenderRule>
  cssStatus: 'declared-rules' | 'rules-unavailable'; unmatchedStyleKeys: string[]
}

export type GraphDiagnosticCode =
  | 'CYCLE'
  | 'MISSING_CHILD'
  | 'DUPLICATE_CHILD'
  | 'DUPLICATE_ROOT'
  | 'ROOT_HAS_PARENT'
  | 'PARENT_MISMATCH'
  | 'CROSS_PAGE_CHILD'
  | 'MISSING_DEFINITION'
  | 'MISSING_PARENT_DEFINITION'
  | 'DEFINITION_CYCLE'
  | 'DEFINITION_PARENT_MISMATCH'
  | 'ROOT_EXPECTS_PARENT_DEFINITION'
  | 'MISSING_RULE'
  | 'UNREACHABLE_INSTANCE'
  | 'MAX_DEPTH_EXCEEDED'
  | 'EMPTY_CONTAINER'
  | 'DUPLICATE_ELEMENT_ID'
  | 'REDUNDANT_INHERITED_STYLE'
  | 'INHERITED_STYLE_CONFLICT'
  | 'UNMATCHED_STYLE_KEY'

export type GraphDiagnosticIssue = {
  code: GraphDiagnosticCode
  severity: 'error' | 'warning'
  id: string
  pageId: string | null
  path: string[]
  reason: string
  property?: string
  inheritedFromId?: string
}

export type InheritedPropertyEntry = {
  value: string
  sourceId: string
  origin: 'self-inline' | 'self-declared' | 'self-rule' | 'inherited'
}

export type NodeInheritanceSnapshot = {
  id: string
  depth: number
  isLeaf: boolean
  pageId: string
  definitionChain: string[]
  resolved: Record<string, InheritedPropertyEntry>
  redundantOverrides: Array<{ property: string; value: string; inheritedFromId: string }>
}

export type ElementGraphDiagnosis = {
  structuralVerified: boolean
  checked: number
  leafCount: number
  containerCount: number
  maxDepth: number
  errors: GraphDiagnosticIssue[]
  warnings: GraphDiagnosticIssue[]
  failingLeafPaths: string[][]
  inheritance: Record<string, NodeInheritanceSnapshot>
  redundantOverrideCount: number
  definitionChainDepthMax: number
  browserMeasurementsPending: number
  productionBuildVerified: false
}

export const MAX_DIAGNOSIS_DEPTH = 64
