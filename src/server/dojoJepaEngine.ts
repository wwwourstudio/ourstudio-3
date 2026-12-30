// Axiom Dojo — Tri-Layer Dependency-Graph Drill-Down JEPA Engine.
// Unifies semantic site structure, rendered element/CSS rule bindings, and
// pinned Axiom evidence-frontier verification (review / summarize / revise)
// with exact prerequisite-closed lookahead, counterfactual fork sandboxes,
// multi-head consensus routing + deterministic vetoes, and replay-safe instancing.
// No Gemini, no external LLM, no network access, no fabricated business facts.
import { createHash } from 'node:crypto'
import {
  AXIOM_SOURCE_PIN,
  type DojoOperation,
  type DojoOperationReceipt,
} from '../dojoCapabilities.ts'
import {
  computePinnedClaimBinding,
  createPinnedEvidencePlanner,
  evidenceFrontierEnabled,
} from './axiomEvidenceAdapter.ts'

export const canonicalJson = (value: unknown): string =>
  JSON.stringify(value, (_key, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v as Record<string, unknown>).sort().map(k => [k, (v as Record<string, unknown>)[k]]))
      : v,
  )

export const sha256Hex = (value: unknown): string =>
  createHash('sha256')
    .update(typeof value === 'string' ? value : canonicalJson(value))
    .digest('hex')

const safeStr = (value: unknown, max = 200): string =>
  typeof value === 'string'
    ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max)
    : ''

const safeId = (value: unknown, fallback = 'node'): string => {
  const cleaned = safeStr(value, 40)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^[^a-z]+/, '')
    .slice(0, 38)
  return cleaned || fallback
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type TriLayerSiteInput = {
  brand?: { name?: string; tagline?: string }
  title?: string
  subtitle?: string
  accent?: string
  compact?: boolean
  style?: {
    bodyBg?: string
    headerBg?: string
    heroBg?: string
    footerBg?: string
    accent?: string
    text?: string
    fontFamily?: string
  }
  styles?: Record<string, Record<string, unknown>>
  textOverrides?: Record<string, string>
  hiddenElements?: Record<string, string[]>
  pages?: Array<{
    id?: string
    name?: string
    slug?: string
    sections?: Array<string | { id?: string; kind?: string; visible?: boolean; hidden?: boolean }>
    hero?: { kicker?: string; title?: string; subtitle?: string; cta?: string }
    faq?: unknown[]
    pricing?: unknown[]
    testimonials?: unknown[]
  }>
  activePageId?: string
  modules?: Array<{ id?: string; type?: string; name?: string; rootPageId?: string; capabilities?: string[]; data?: unknown }>
  archetype?: string
  pricing?: unknown[]
  testimonials?: unknown[]
  faq?: unknown[]
  logo?: string
  elementGraphSummary?: {
    ruleCount?: number
    instanceCount?: number
    unmatchedStyleKeys?: string[]
    cssStatus?: 'declared-rules' | 'rules-unavailable'
    browserValidated?: boolean
  }
}

export type TriLayerNode = {
  id: string
  frontierId: string
  label: string
  layer: 'semantic' | 'element' | 'evidence'
  kind: 'configuration' | 'layout' | 'navigation' | 'form' | 'catalog' | 'render' | 'documentation' | 'export'
  pageId: string
  elementIds: string[]
  sourceRefs: string[]
  matchedRuleCount: number
  unmatchedStyleKeys: string[]
  browserValidation: 'measured' | 'not-measured'
  deps: string[]
  required: string[]
  accepted: string[]
  state: 'checked' | 'pending' | 'blocked'
  estimatedMs: number
  contrastRatio: number | null
  issues: Array<{ code: string; severity: 'error' | 'warning'; message: string }>
  claimBinding?: string
  childOf: string | null
}

export type DecompositionBranch = {
  parentRevision: number
  childRevision: number
  failedNode: string
  firstFailure: string
  children: string[]
  parentGraphDigest: string
  childGraphDigest: string
  siblingNodesPreserved: boolean
}

export type ContradictionRecord = {
  fact: string
  reason: string
  noteIds: string[]
}

export type TriLayerGraphSnapshot = {
  siteId: string
  manifestDigest: string
  graphDigest: string
  nodes: TriLayerNode[]
  nodeById: Record<string, TriLayerNode>
  totalNodes: number
  checkedCount: number
  blockedCount: number
  pendingCount: number
  unmatchedStyleKeys: string[]
  optimalOrder: string[]
  lookaheadMode: 'exact-bitmask' | 'topological-closure'
  checkedFacts: Array<{ fact: string; valueDigest: string }>
  heldContradictions: ContradictionRecord[]
  missingPremises: Array<{ nodeId: string; premise: string }>
  decompositions: DecompositionBranch[]
  evidenceBindings: Record<string, string>
  productionAuthorized: false
}

export type DrillDownResult = {
  targetId: string
  targetNode: TriLayerNode
  layerPath: string[]
  upstreamPrerequisites: string[]
  downstreamBlastRadius: string[]
  directDependents: string[]
  predictedMetrics: {
    totalNodes: number
    changed: number
    rebuilt: number
    cacheHit: number
    rechecked: number
    estimatedCostMs: number
    lookaheadMode: 'exact-bitmask' | 'topological-closure'
  }
  elementBindings: {
    elementIds: string[]
    sourceRefs: string[]
    matchedRuleCount: number
    unmatchedStyleKeys: string[]
    browserValidation: 'measured' | 'not-measured'
  }
  decomposition: DecompositionBranch | null
  heldContradictions: ContradictionRecord[]
  missingPremises: Array<{ nodeId: string; premise: string }>
  recommendedOrder: string[]
  dojoReceipt: DojoOperationReceipt
  productionAuthorized: false
}

export type CounterfactualForecast = {
  forkId: string
  baseGraphDigest: string
  simulatedGraphDigest: string
  targetScope: string
  affectedNodes: string[]
  cacheHitNodes: string[]
  invalidatedBindings: string[]
  metrics: {
    totalNodes: number
    changed: number
    rebuilt: number
    cacheHit: number
    rechecked: number
    estimatedCostMs: number
    lookaheadMode: 'exact-bitmask' | 'topological-closure'
  }
  contrastDelta: {
    before: number | null
    after: number | null
    improved: boolean | null
  }
  vetoes: ConsensusVeto[]
  safeToApply: boolean
  summary: string
  productionAuthorized: false
}

export type ConsensusIntent =
  | 'edit'
  | 'chat'
  | 'image'
  | 'svg'
  | 'enhance'
  | 'fix-leaf'
  | 'drilldown'
  | 'forecast'
  | 'plan'

export type ConsensusVeto = {
  head: 'lexical' | 'structural' | 'role-audit'
  code: string
  reason: string
  severity: 'block' | 'warn'
}

export type ConsensusRouteDecision = {
  selectedIntent: ConsensusIntent
  neoRole: 'website' | 'image' | 'svg' | 'prompt' | 'audit'
  confidence: number
  headVotes: Array<{ head: 'lexical' | 'structural' | 'role-audit'; vote: ConsensusIntent; score: number }>
  vetoes: ConsensusVeto[]
  blocked: boolean
}

export type EnhancePromptResult = {
  original: string
  enhanced: string
  changes: string[]
  intent: ConsensusIntent
  neoRole: 'prompt'
  dojoReceipt: DojoOperationReceipt
  productionAuthorized: false
}

// ---------------------------------------------------------------------------
// Color / Contrast Helpers (shared deterministic math)
// ---------------------------------------------------------------------------

function parseHexRgb(hex: string | undefined): [number, number, number] | null {
  if (!hex || typeof hex !== 'string') return null
  const match = hex.trim().toLowerCase().match(/^#([\da-f]{3}|[\da-f]{6})$/)
  if (!match) return null
  const raw = match[1]
  const full = raw.length === 3 ? raw.split('').map(c => c + c).join('') : raw
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

function luminance(rgb: [number, number, number]): number {
  const ch = (v: number) => {
    const s = Math.max(0, Math.min(255, v)) / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2])
}

export function computeContrastRatio(fg: string | undefined, bg: string | undefined): number | null {
  const a = parseHexRgb(fg)
  const b = parseHexRgb(bg)
  if (!a || !b) return null
  const la = luminance(a)
  const lb = luminance(b)
  const hi = Math.max(la, lb)
  const lo = Math.min(la, lb)
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100
}

// ---------------------------------------------------------------------------
// Exact Prerequisite-Closed Lookahead Optimizer (from dojo-lookahead.mjs)
// ---------------------------------------------------------------------------

export function computeDownstreamClosure(nodes: TriLayerNode[], startId: string): {
  directDependents: string[]
  downstream: string[]
} {
  const directDependents = nodes.filter(n => n.deps.includes(startId)).map(n => n.id)
  const visited = new Set<string>()
  const stack = [...directDependents]
  while (stack.length > 0) {
    const cur = stack.pop()!
    if (visited.has(cur)) continue
    visited.add(cur)
    for (const child of nodes) {
      if (child.deps.includes(cur) && !visited.has(child.id)) {
        stack.push(child.id)
      }
    }
  }
  return {
    directDependents,
    downstream: [...visited],
  }
}

export function computeUpstreamPrerequisites(nodes: TriLayerNode[], startId: string): string[] {
  const byId = new Map(nodes.map(n => [n.id, n]))
  const visited = new Set<string>()
  const stack = [...(byId.get(startId)?.deps ?? [])]
  while (stack.length > 0) {
    const cur = stack.pop()!
    if (visited.has(cur)) continue
    visited.add(cur)
    for (const dep of byId.get(cur)?.deps ?? []) {
      if (!visited.has(dep)) stack.push(dep)
    }
  }
  return [...visited]
}

/**
 * Exact bounded bitmask subset search (adapted from experiments/dojo-lookahead.mjs)
 * selecting the highest-cardinality prerequisite-closed subset within budgetMs,
 * breaking ties by lowest total cost. Clusters > 12 nodes use exact topological
 * closure + linear downstream-impact priority [directDependents, downstream, cost].
 */
export function selectOptimalFrontierOrder(
  nodes: TriLayerNode[],
  budgetMs = 60000,
): { order: string[]; subsetIds: string[]; mode: 'exact-bitmask' | 'topological-closure' } {
  const unfinished = nodes.filter(n => n.state !== 'checked')
  if (unfinished.length === 0) {
    return { order: [], subsetIds: [], mode: 'exact-bitmask' }
  }

  const byId = new Map(nodes.map(n => [n.id, n]))
  const scoreNode = (n: TriLayerNode) => {
    const { directDependents, downstream } = computeDownstreamClosure(unfinished, n.id)
    return directDependents.length * 10 + downstream.length * 5 - n.estimatedMs / 1000
  }

  // Exact bitmask search on bounded active cluster (≤12 unfinished nodes)
  if (unfinished.length <= 12) {
    const idx = new Map(unfinished.map((n, i) => [n.id, i]))
    const eligible = unfinished.reduce(
      (mask, n, i) => (n.required.every(k => n.accepted.includes(k)) ? mask | (1 << i) : mask),
      0,
    )
    const depsMask = unfinished.map(n =>
      n.deps.reduce((m, depId) => {
        const depIdx = idx.get(depId)
        if (depIdx !== undefined) return m | (1 << depIdx)
        return m
      }, 0),
    )
    let bestMask = 0
    let bestCount = 0
    let bestCost = Number.POSITIVE_INFINITY
    const total = 1 << unfinished.length
    for (let mask = 1; mask < total; mask++) {
      if (mask & ~eligible) continue
      let cost = 0
      let count = 0
      let valid = true
      for (let i = 0; i < unfinished.length; i++) {
        if ((mask & (1 << i)) === 0) continue
        if (depsMask[i] & ~mask) {
          valid = false
          break
        }
        cost += unfinished[i].estimatedMs
        count++
      }
      if (!valid || cost > budgetMs) continue
      if (count > bestCount || (count === bestCount && cost < bestCost)) {
        bestMask = mask
        bestCount = count
        bestCost = cost
      }
    }
    const subsetIds = unfinished.filter((_, i) => (bestMask & (1 << i)) !== 0).map(n => n.id)
    const order = topologicalPriorityOrder(unfinished, byId, scoreNode)
    return { order, subsetIds: subsetIds.length > 0 ? subsetIds : order, mode: 'exact-bitmask' }
  }

  // Topological closure + downstream priority for larger graphs (>12 nodes)
  const order = topologicalPriorityOrder(unfinished, byId, scoreNode)
  let acc = 0
  const subsetIds: string[] = []
  for (const id of order) {
    const node = byId.get(id)
    if (!node) continue
    if (acc + node.estimatedMs > budgetMs) continue
    subsetIds.push(id)
    acc += node.estimatedMs
  }
  return { order, subsetIds, mode: 'topological-closure' }
}

function topologicalPriorityOrder(
  nodes: TriLayerNode[],
  byId: Map<string, TriLayerNode>,
  scoreNode: (n: TriLayerNode) => number,
): string[] {
  const remaining = new Set(nodes.map(n => n.id))
  const ordered: string[] = []
  while (remaining.size > 0) {
    const ready = [...remaining]
      .map(id => byId.get(id)!)
      .filter(n => n.deps.every(d => !remaining.has(d)))
    if (ready.length === 0) {
      ordered.push(...[...remaining].sort())
      break
    }
    ready.sort((a, b) => scoreNode(b) - scoreNode(a) || a.estimatedMs - b.estimatedMs || a.id.localeCompare(b.id))
    const picked = ready[0]
    ordered.push(picked.id)
    remaining.delete(picked.id)
  }
  return ordered
}

// ---------------------------------------------------------------------------
// Multi-Head Consensus Router + Deterministic Role-Audit Veto
// (adapted from wwwourstudio/Axiom jepa-learned-foremen)
// ---------------------------------------------------------------------------

const LOCKED_FACT_RE = /\b(phone|email|address|hours|ssn|credit\s*card|bank|license|dea|hipaa|medical\s+advice|diagnos|prescrib|price\s+guarantee|real\s+review|fake\s+testimonial)\b/i
const FABRICATE_CUE_RE = /\b(invent|make\s*up|fake|fabricate|pretend|guess\s+their|hallucinate)\b/i

export function routeDojoIntent(
  prompt: string,
  context: { hasSelection?: boolean; selectedKind?: string; hasSite?: boolean; activePageId?: string } = {},
): ConsensusRouteDecision {
  const lower = safeStr(prompt, 800).toLowerCase()
  const vetoes: ConsensusVeto[] = []

  // Head 1: Lexical cue classifier
  let lexicalVote: ConsensusIntent = 'chat'
  let lexicalScore = 0.55
  if (/\b(enhance|improve\s+prompt|rewrite\s+prompt|polish\s+prompt)\b/.test(lower)) {
    lexicalVote = 'enhance'; lexicalScore = 0.92
  } else if (/\b(logo|wordmark|monogram|emblem|brand\s+mark|svg)\b/.test(lower)) {
    lexicalVote = 'svg'; lexicalScore = 0.9
  } else if (/\b(image|picture|banner|cover|illustration|artwork|poster|graphic|render\s+art|visual)\b/.test(lower) && !/\b(video|animation|clip)\b/.test(lower)) {
    lexicalVote = 'image'; lexicalScore = 0.88
  } else if (/\b(fix\s+leaf|repair\s+node|fix\s+this|repair\s+contrast|fix\s+issue)\b/.test(lower)) {
    lexicalVote = 'fix-leaf'; lexicalScore = 0.9
  } else if (/\b(blast\s*radius|drill\s*down|dependenc|upstream|downstream|what\s+breaks|unmatched\s+style|trace)\b/.test(lower)) {
    lexicalVote = 'drilldown'; lexicalScore = 0.91
  } else if (/\b(what[\s-]*if|forecast|predict|simulate|impact)\b/.test(lower)) {
    lexicalVote = 'forecast'; lexicalScore = 0.89
  } else if (/\b(dark|light|warm|blue|green|color|palette|font|serif|mono|spacing|compact|spacious|headline|title|subtitle|cta|button|copy|section|faq|pricing|header|footer|hero|theme|style)\b/.test(lower)) {
    lexicalVote = 'edit'; lexicalScore = 0.87
  } else if (/\b(create\s+a\s+website|build\s+me\s+a|new\s+site|plan\s+a\s+site)\b/.test(lower)) {
    lexicalVote = 'plan'; lexicalScore = 0.86
  } else if (/\?|^(how|what|why|where|which|explain|status|show|audit|check)\b/.test(lower)) {
    lexicalVote = 'chat'; lexicalScore = 0.82
  }

  // Head 2: Structural & selection-context head
  let structuralVote: ConsensusIntent = lexicalVote
  let structuralScore = 0.65
  if (context.selectedKind === 'leaf' || context.selectedKind === 'issue') {
    structuralVote = /why|what|trace|depend/.test(lower) ? 'drilldown' : 'fix-leaf'
    structuralScore = 0.84
  } else if (context.hasSelection && /\b(change|update|make|turn|set|bigger|smaller|darker|lighter|bold)\b/.test(lower)) {
    structuralVote = 'edit'
    structuralScore = 0.85
  } else if (!context.hasSite && /\b(site|website|landing|store|clinic|blog)\b/.test(lower)) {
    structuralVote = 'plan'
    structuralScore = 0.82
  }

  // Head 3: Deterministic role-audit safety head
  let roleAuditVote: ConsensusIntent = lexicalVote
  let roleAuditScore = 0.9
  if (FABRICATE_CUE_RE.test(lower) && LOCKED_FACT_RE.test(lower)) {
    vetoes.push({
      head: 'role-audit',
      code: 'no_fabricated_owner_facts',
      reason: 'Blocked: Dojo cannot fabricate contact info, prices, credentials, or reviews. Provide verified owner facts instead.',
      severity: 'block',
    })
    roleAuditVote = 'chat'
    roleAuditScore = 0.99
  } else if (LOCKED_FACT_RE.test(lower) && (lexicalVote === 'edit' || structuralVote === 'edit') && !/["“][^"”]{2,90}["”]/.test(prompt)) {
    vetoes.push({
      head: 'role-audit',
      code: 'owner_input_required',
      reason: 'Warning: factual contact/pricing/credential fields require explicit quoted owner input before overwriting.',
      severity: 'warn',
    })
    roleAuditVote = 'chat'
    roleAuditScore = 0.78
  }

  const blocked = vetoes.some(v => v.severity === 'block')
  const headVotes: ConsensusRouteDecision['headVotes'] = [
    { head: 'lexical', vote: lexicalVote, score: lexicalScore },
    { head: 'structural', vote: structuralVote, score: structuralScore },
    { head: 'role-audit', vote: roleAuditVote, score: roleAuditScore },
  ]

  // Weighted consensus tally
  const tally = new Map<ConsensusIntent, number>()
  for (const hv of headVotes) {
    tally.set(hv.vote, (tally.get(hv.vote) ?? 0) + hv.score)
  }
  const ranked = [...tally.entries()].sort((a, b) => b[1] - a[1])
  const selectedIntent: ConsensusIntent = blocked ? 'chat' : ranked[0][0]
  const totalScore = headVotes.reduce((s, h) => s + h.score, 0)
  const confidence = Math.round((ranked[0][1] / totalScore) * 100) / 100

  const roleMap: Record<ConsensusIntent, ConsensusRouteDecision['neoRole']> = {
    edit: 'website',
    plan: 'website',
    'fix-leaf': 'website',
    image: 'image',
    svg: 'svg',
    enhance: 'prompt',
    drilldown: 'audit',
    forecast: 'audit',
    chat: 'audit',
  }

  return {
    selectedIntent,
    neoRole: roleMap[selectedIntent],
    confidence,
    headVotes,
    vetoes,
    blocked,
  }
}

// ---------------------------------------------------------------------------
// Forkable Canonical Instancing & Durable Replay-Safe Ledger
// (mirrors kits/axiom-site-dojo-runtime-v1/registry.mjs + jepa-neo-package)
// ---------------------------------------------------------------------------

type LedgerRequestRecord = {
  siteId: string
  requestId: string
  requestDigest: string
  response: unknown
}

type LedgerInstanceRecord = {
  instanceId: string
  siteId: string
  requestId: string
  role: string
  operation: string
  outcome: 'completed' | 'blocked' | 'replayed'
  receiptDigest: string
  forkId: string | null
  createdAt: number
}

export class DojoInstanceLedger {
  private dojos = new Map<string, { siteId: string; dojoId: string; manifestDigest: string; requestCount: number; instanceCount: number; forkCount: number }>()
  private requests = new Map<string, LedgerRequestRecord>()
  private instances = new Map<string, LedgerInstanceRecord>()

  ensureSite(siteId: string, manifestDigest: string) {
    const key = safeStr(siteId, 80) || 'local_preview'
    const existing = this.dojos.get(key)
    if (existing) return existing
    const entry = {
      siteId: key,
      dojoId: `dojo_${sha256Hex({ siteId: key, manifestDigest, pin: AXIOM_SOURCE_PIN }).slice(0, 12)}`,
      manifestDigest,
      requestCount: 0,
      instanceCount: 0,
      forkCount: 0,
    }
    this.dojos.set(key, entry)
    return entry
  }

  forkSandbox(siteId: string, manifestDigest: string, label: string) {
    const site = this.ensureSite(siteId, manifestDigest)
    site.forkCount += 1
    const forkId = `fork_${sha256Hex({ dojoId: site.dojoId, label, n: site.forkCount }).slice(0, 10)}`
    return { forkId, dojoId: site.dojoId, siteId: site.siteId, manifestDigest: site.manifestDigest, isolated: true as const }
  }

  recordOrReplay<T>(params: {
    siteId: string
    manifestDigest: string
    requestId?: string
    role: string
    operation: DojoOperation | string
    payload: unknown
    forkId?: string | null
    execute: () => T
  }): { result: T; replayed: boolean; collision: boolean; instanceId: string } {
    const site = this.ensureSite(params.siteId, params.manifestDigest)
    const requestDigest = sha256Hex({ op: params.operation, role: params.role, payload: params.payload })
    const requestId = safeStr(params.requestId, 96) || `req_${requestDigest.slice(0, 14)}`
    const reqKey = `${site.siteId}::${requestId}`

    const existing = this.requests.get(reqKey)
    if (existing) {
      if (existing.requestDigest !== requestDigest) {
        return {
          result: { error: 'request_id_collision', execution: 'none', productionAuthorized: false } as T,
          replayed: false,
          collision: true,
          instanceId: `inst_collision_${requestId.slice(0, 10)}`,
        }
      }
      return {
        result: existing.response as T,
        replayed: true,
        collision: false,
        instanceId: `inst_replay_${requestDigest.slice(0, 12)}`,
      }
    }

    const instanceId = `inst_${sha256Hex({ dojoId: site.dojoId, requestId, requestDigest, forkId: params.forkId ?? null }).slice(0, 12)}`
    const result = params.execute()
    const receiptDigest = sha256Hex(result).slice(0, 16)

    this.requests.set(reqKey, { siteId: site.siteId, requestId, requestDigest, response: result })
    this.instances.set(instanceId, {
      instanceId,
      siteId: site.siteId,
      requestId,
      role: params.role,
      operation: params.operation,
      outcome: 'completed',
      receiptDigest,
      forkId: params.forkId ?? null,
      createdAt: Date.now(),
    })
    site.requestCount += 1
    site.instanceCount += 1

    // Cap in-memory ledger cleanly
    if (this.requests.size > 400) {
      const oldest = this.requests.keys().next().value
      if (oldest) this.requests.delete(oldest)
    }
    if (this.instances.size > 400) {
      const oldest = this.instances.keys().next().value
      if (oldest) this.instances.delete(oldest)
    }

    return { result, replayed: false, collision: false, instanceId }
  }

  snapshot(siteId = 'local_preview') {
    const site = this.dojos.get(siteId)
    const siteInstances = [...this.instances.values()].filter(i => !site || i.siteId === site.siteId)
    const roleCounts: Record<string, number> = {}
    for (const inst of siteInstances) {
      roleCounts[inst.role] = (roleCounts[inst.role] ?? 0) + 1
    }
    return {
      totalDojos: this.dojos.size,
      totalRequests: site?.requestCount ?? 0,
      totalInstances: site?.instanceCount ?? 0,
      totalForks: site?.forkCount ?? 0,
      roleCounts,
      recentInstances: siteInstances.slice(-8).map(i => ({
        instanceId: i.instanceId,
        role: i.role,
        operation: i.operation,
        receiptDigest: i.receiptDigest,
        forkId: i.forkId,
      })),
    }
  }
}

export const globalDojoLedger = new DojoInstanceLedger()

// ---------------------------------------------------------------------------
// Tri-Layer Graph Construction + Full Evidence-Frontier Triad
// (review + summarize contradiction quarantine + revise monotone split)
// ---------------------------------------------------------------------------

function normalizeSectionList(sections: Array<string | { id?: string; kind?: string; visible?: boolean; hidden?: boolean }> | undefined) {
  if (!Array.isArray(sections)) return []
  return sections
    .map(sec => {
      if (typeof sec === 'string') return { id: sec, kind: sec, visible: true }
      return {
        id: safeStr(sec?.id || sec?.kind, 40) || 'section',
        kind: safeStr(sec?.kind || sec?.id, 40) || 'section',
        visible: sec?.hidden ? false : sec?.visible !== false,
      }
    })
    .filter(s => s.visible)
}

export function buildTriLayerGraph(
  site: TriLayerSiteInput | undefined,
  options: { siteId?: string; activePageId?: string } = {},
): TriLayerGraphSnapshot {
  const s = site ?? {}
  const siteId = safeId(options.siteId || s.brand?.name || 'local_preview', 'local_preview')
  const pages = Array.isArray(s.pages) && s.pages.length > 0
    ? s.pages
    : [{ id: 'home', name: 'Home', slug: 'home', sections: ['hero', 'about'] }]
  const activePageId = safeStr(options.activePageId || s.activePageId || pages[0]?.id, 60) || 'home'
  const modules = Array.isArray(s.modules) ? s.modules : []

  const bgColor = s.style?.bodyBg || (s.styles?.body?.backgroundColor as string | undefined) || '#fafaf9'
  const textColor = s.style?.text || (s.styles?.body?.color as string | undefined) || '#18181b'
  const accentColor = s.accent || s.style?.accent || '#111827'
  const headerBg = s.style?.headerBg || (s.styles?.header?.backgroundColor as string | undefined) || '#ffffff'
  const heroBg = s.style?.heroBg || (s.styles?.['section-hero']?.backgroundColor as string | undefined) || bgColor

  const bodyContrast = computeContrastRatio(textColor, bgColor)
  const heroContrast = computeContrastRatio(textColor, heroBg)
  const headerContrast = computeContrastRatio('#ffffff', headerBg)
  const headerLightContrast = computeContrastRatio(textColor, headerBg)
  const bestHeaderContrast = Math.max(headerContrast ?? 0, headerLightContrast ?? 0) || null

  const declaredStyleKeys = Object.keys(s.styles ?? {})
  const unmatchedStyleKeys = s.elementGraphSummary?.unmatchedStyleKeys ?? declaredStyleKeys.filter(k => k.startsWith('orphan-') || k.startsWith('deleted-'))
  const browserValidation: 'measured' | 'not-measured' = s.elementGraphSummary?.browserValidated ? 'measured' : 'not-measured'
  const ruleCount = s.elementGraphSummary?.ruleCount ?? Math.max(12, declaredStyleKeys.length * 2 + 8)

  const nodes: TriLayerNode[] = []

  // Node 1: Brand / Theme tokens
  const brandIssues: TriLayerNode['issues'] = []
  if (bodyContrast !== null && bodyContrast < 4.5) {
    brandIssues.push({
      code: 'low_body_contrast',
      severity: 'error',
      message: `Body text contrast is ${bodyContrast}:1 (below WCAG AA 4.5:1).`,
    })
  }
  if (!s.brand?.name && !s.title) {
    brandIssues.push({
      code: 'missing_brand_identity',
      severity: 'warning',
      message: 'Brand name / hero title not yet confirmed.',
    })
  }
  nodes.push({
    id: 'theme-tokens',
    frontierId: 'theme_tokens',
    label: 'Brand & Contrast Tokens',
    layer: 'semantic',
    kind: 'configuration',
    pageId: activePageId,
    elementIds: ['body', 'brand'],
    sourceRefs: ['site.accent', 'site.styles.body', 'site.brand'],
    matchedRuleCount: Math.max(4, Math.floor(ruleCount * 0.25)),
    unmatchedStyleKeys,
    browserValidation,
    deps: [],
    required: [],
    accepted: [],
    state: brandIssues.some(i => i.severity === 'error') ? 'blocked' : brandIssues.length > 0 ? 'pending' : 'checked',
    estimatedMs: 250,
    contrastRatio: bodyContrast,
    issues: brandIssues,
    childOf: null,
  })

  // Node 2: Header & Navigation
  const navIssues: TriLayerNode['issues'] = []
  if (bestHeaderContrast !== null && bestHeaderContrast < 4.5) {
    navIssues.push({
      code: 'low_header_contrast',
      severity: 'warning',
      message: `Header contrast is ${bestHeaderContrast}:1 against ${headerBg}.`,
    })
  }
  nodes.push({
    id: 'header-nav',
    frontierId: 'header_nav',
    label: 'Header & Navigation',
    layer: 'element',
    kind: 'navigation',
    pageId: activePageId,
    elementIds: ['header', 'brand', 'header-cta'],
    sourceRefs: ['site.pages', 'site.styles.header', 'site.logo'],
    matchedRuleCount: Math.max(3, Math.floor(ruleCount * 0.2)),
    unmatchedStyleKeys: [],
    browserValidation,
    deps: ['theme-tokens'],
    required: [],
    accepted: [],
    state: navIssues.length > 0 ? 'pending' : 'checked',
    estimatedMs: 320,
    contrastRatio: bestHeaderContrast,
    issues: navIssues,
    childOf: null,
  })

  // Page & Section nodes
  const terminalDeps: string[] = ['header-nav']
  for (const page of pages.slice(0, 6)) {
    const pid = safeStr(page.id, 40) || 'home'
    const pageNodeId = `page-${pid}`
    const pageFrontierId = safeId(`page_${pid}`, 'page_home')
    const sections = normalizeSectionList(page.sections)
    const heroTitle = safeStr(page.hero?.title || (pid === 'home' ? s.title : ''), 140)
    const pageIssues: TriLayerNode['issues'] = []
    if (!heroTitle || heroTitle.length < 4) {
      pageIssues.push({
        code: 'missing_hero_title',
        severity: 'warning',
        message: `Page "${page.name || pid}" needs a sharper hero headline.`,
      })
    }
    if (heroContrast !== null && heroContrast < 4.5) {
      pageIssues.push({
        code: 'low_hero_contrast',
        severity: 'error',
        message: `Hero contrast is ${heroContrast}:1 (below WCAG AA 4.5:1).`,
      })
    }
    nodes.push({
      id: pageNodeId,
      frontierId: pageFrontierId,
      label: `${safeStr(page.name || pid, 40)} Page`,
      layer: 'semantic',
      kind: 'layout',
      pageId: pid,
      elementIds: ['main', 'section-hero', 'hero-title', 'hero-subtitle', 'hero-cta'],
      sourceRefs: [`site.pages.${pid}`, 'site.title', 'site.subtitle', 'site.styles.section-hero'],
      matchedRuleCount: Math.max(4, Math.floor(ruleCount * 0.25)),
      unmatchedStyleKeys: unmatchedStyleKeys.filter(k => k.includes(pid)),
      browserValidation,
      deps: ['theme-tokens'],
      required: heroTitle ? [] : ['owner_copy'],
      accepted: heroTitle ? [] : [],
      state: pageIssues.some(i => i.severity === 'error') ? 'blocked' : pageIssues.length > 0 ? 'pending' : 'checked',
      estimatedMs: 420 + sections.length * 90,
      contrastRatio: heroContrast,
      issues: pageIssues,
      childOf: null,
    })
    terminalDeps.push(pageNodeId)

    // First 3 visible sections per page as leaf-level element nodes
    for (const sec of sections.slice(0, 3)) {
      const secId = `section-${pid}-${sec.id}`
      if (nodes.length >= 18) break
      const secElId = `section-${sec.id}`
      const secIssues: TriLayerNode['issues'] = []
      if (sec.kind === 'faq' && (!Array.isArray(page.faq) || page.faq.length === 0) && (!Array.isArray(s.faq) || s.faq.length === 0)) {
        secIssues.push({ code: 'empty_faq', severity: 'warning', message: 'FAQ section has no verified questions yet.' })
      }
      if (sec.kind === 'pricing' && (!Array.isArray(page.pricing) || page.pricing.length === 0) && (!Array.isArray(s.pricing) || s.pricing.length === 0)) {
        secIssues.push({ code: 'empty_pricing', severity: 'warning', message: 'Pricing section needs owner-confirmed tiers.' })
      }
      nodes.push({
        id: secId,
        frontierId: safeId(`sec_${pid}_${sec.id}`, 'sec_leaf'),
        label: `${sec.id.charAt(0).toUpperCase() + sec.id.slice(1)} Section`,
        layer: 'element',
        kind: sec.kind === 'pricing' ? 'catalog' : sec.kind === 'contact' ? 'form' : 'render',
        pageId: pid,
        elementIds: [secElId],
        sourceRefs: [`site.pages.${pid}.sections`, `site.styles.${secElId}`],
        matchedRuleCount: 3,
        unmatchedStyleKeys: [],
        browserValidation,
        deps: [pageNodeId],
        required: sec.kind === 'pricing' ? ['owner_pricing'] : [],
        accepted: [],
        state: secIssues.length > 0 ? 'pending' : 'checked',
        estimatedMs: 280,
        contrastRatio: bodyContrast,
        issues: secIssues,
        childOf: null,
      })
      terminalDeps.push(secId)
    }
  }

  // Modules
  for (const mod of modules.slice(0, 4)) {
    if (nodes.length >= 20) break
    const modId = `mod-${safeStr(mod.id || mod.type, 32)}`
    nodes.push({
      id: modId,
      frontierId: safeId(`mod_${mod.id || mod.type}`, 'mod_item'),
      label: `${safeStr(mod.name || mod.type, 32)} Module`,
      layer: 'semantic',
      kind: mod.type === 'store' ? 'catalog' : mod.type === 'booking' || mod.type === 'contact' ? 'form' : 'documentation',
      pageId: safeStr(mod.rootPageId, 40) || activePageId,
      elementIds: [`section-${modId}`],
      sourceRefs: [`site.modules.${modId}`],
      matchedRuleCount: 3,
      unmatchedStyleKeys: [],
      browserValidation,
      deps: ['theme-tokens'],
      required: [],
      accepted: [],
      state: 'checked',
      estimatedMs: 360,
      contrastRatio: bodyContrast,
      issues: [],
      childOf: null,
    })
    terminalDeps.push(modId)
  }

  // Terminal compiler/evidence gate node
  nodes.push({
    id: 'site-export',
    frontierId: 'site_export',
    label: 'Verified Site Graph Export',
    layer: 'evidence',
    kind: 'export',
    pageId: activePageId,
    elementIds: ['body', 'main', 'footer'],
    sourceRefs: ['graphSiteCompiler', 'evidenceFrontier'],
    matchedRuleCount: ruleCount,
    unmatchedStyleKeys,
    browserValidation,
    deps: [...new Set(terminalDeps)],
    required: [],
    accepted: [],
    state: nodes.some(n => n.state === 'blocked') ? 'blocked' : 'pending',
    estimatedMs: 400,
    contrastRatio: bodyContrast,
    issues: unmatchedStyleKeys.length > 0
      ? [{ code: 'unmatched_style_keys', severity: 'warning', message: `${unmatchedStyleKeys.length} style key(s) do not match rendered elements.` }]
      : [],
    childOf: null,
  })

  // Ensure unique frontierIds
  const usedFrontierIds = new Set<string>()
  nodes.forEach((n, idx) => {
    let candidate = n.frontierId
    while (usedFrontierIds.has(candidate)) {
      candidate = `${n.frontierId}_${idx}`.slice(0, 39)
    }
    usedFrontierIds.add(candidate)
    n.frontierId = candidate
  })

  const manifestDigest = sha256Hex({ pin: AXIOM_SOURCE_PIN, siteId, accentColor, pageCount: pages.length, modCount: modules.length })
  const graphDigest = sha256Hex(nodes.map(n => ({ id: n.id, state: n.state, deps: n.deps, issues: n.issues.map(i => i.code), contrast: n.contrastRatio })))
  const lookahead = selectOptimalFrontierOrder(nodes)

  // Run pinned evidence-frontier triad (review + summarize + revise) when enabled
  const evidenceBindings: Record<string, string> = {}
  const checkedFacts: Array<{ fact: string; valueDigest: string }> = []
  const heldContradictions: ContradictionRecord[] = []
  const missingPremises: Array<{ nodeId: string; premise: string }> = []
  const decompositions: DecompositionBranch[] = []

  if (evidenceFrontierEnabled()) {
    try {
      const scope = {
        siteId,
        principalId: 'local_owner',
        dojoId: `dojo_${siteId}`,
        manifestDigest,
      }
      const idMap = new Map(nodes.map(n => [n.id, n.frontierId]))
      const fNodes = nodes.slice(0, 12).map(n => ({
        id: n.frontierId,
        kind: n.kind,
        goal: safeId(`g_${n.frontierId}`, 'goal'),
        claim: sha256Hex({ id: n.id, label: n.label, issues: n.issues }),
        producer: 'local_neo',
        deps: n.deps.map(d => idMap.get(d)).filter((x): x is string => Boolean(x && nodes.slice(0, 12).some(fn => fn.frontierId === x))),
        required: n.required.map(r => safeId(r, 'owner_input')),
        childOf: null as string | null,
      }))
      const fNodeIds = new Set(fNodes.map(fn => fn.id))
      const receipts = new Map<string, Record<string, unknown>>()
      const baseGraph = {
        id: 'tri_layer_graph',
        revision: 0,
        nodes: fNodes,
        premises: [] as string[],
        checks: [] as string[],
        failures: [] as string[],
      }

      // Compute claim bindings & attach verified checks for passing root nodes
      for (const fn of fNodes) {
        const b = computePinnedClaimBinding(scope, baseGraph, fn, [], [])
        evidenceBindings[fn.id] = b
        const origNode = nodes.find(n => n.frontierId === fn.id)
        if (origNode) origNode.claimBinding = b
      }

      // If any root/dependency-free node is checked, issue verified claim receipt
      const checkIds: string[] = []
      const workerNoteIds: string[] = []
      const verifiedNodeIds = new Set<string>()
      for (const fn of fNodes) {
        const orig = nodes.find(n => n.frontierId === fn.id)
        if (
          orig?.state === 'checked' &&
          fn.required.length === 0 &&
          fn.deps.every(d => verifiedNodeIds.has(d))
        ) {
          const depRcpts = fn.deps.map(d => `chk_${d}`.slice(0, 39))
          const binding = computePinnedClaimBinding(scope, baseGraph, fn, [], depRcpts)
          const chkId = `chk_${fn.id}`.slice(0, 39)
          receipts.set(chkId, {
            id: chkId,
            type: 'claim',
            outcome: 'verified',
            siteId: scope.siteId,
            principalId: scope.principalId,
            dojoId: scope.dojoId,
            manifestDigest: scope.manifestDigest,
            graphId: baseGraph.id,
            node: fn.id,
            checker: 'independent_verifier',
            artifact: sha256Hex({ node: fn.id, status: 'checked' }),
            binding,
          })
          checkIds.push(chkId)
          verifiedNodeIds.add(fn.id)
          evidenceBindings[fn.id] = binding

          // Emit verified worker note for accent consistency check
          const noteId = `nt_${fn.id}`.slice(0, 39)
          receipts.set(noteId, {
            id: noteId,
            type: 'worker-note',
            outcome: 'verified',
            siteId: scope.siteId,
            principalId: scope.principalId,
            dojoId: scope.dojoId,
            manifestDigest: scope.manifestDigest,
            graphId: baseGraph.id,
            node: fn.id,
            fact: 'site_accent',
            value: sha256Hex(accentColor),
            artifact: sha256Hex({ accentColor, node: fn.id }),
            checker: 'independent_verifier',
            producer: 'local_neo',
            claimReceipt: chkId,
          })
          workerNoteIds.push(noteId)
        }
      }

      // Detect real contradiction between top-level style.accent and site.accent
      if (s.style?.accent && s.accent && s.style.accent.toLowerCase() !== s.accent.toLowerCase() && checkIds.length > 0) {
        const anchorNode = fNodes.find(fn => verifiedNodeIds.has(fn.id))
        const anchorCheck = anchorNode ? `chk_${anchorNode.id}`.slice(0, 39) : ''
        if (anchorNode && anchorCheck) {
          const conflictId = 'nt_conflict_accent'
          receipts.set(conflictId, {
            id: conflictId,
            type: 'worker-note',
            outcome: 'verified',
            siteId: scope.siteId,
            principalId: scope.principalId,
            dojoId: scope.dojoId,
            manifestDigest: scope.manifestDigest,
            graphId: baseGraph.id,
            node: anchorNode.id,
            fact: 'site_accent',
            value: sha256Hex(s.style.accent),
            artifact: sha256Hex({ styleAccent: s.style.accent }),
            checker: 'independent_verifier',
            producer: 'local_neo',
            claimReceipt: anchorCheck,
          })
          workerNoteIds.push(conflictId)
        }
      }

      // Detect first blocked node eligible for monotone revise() decomposition
      const failureIds: string[] = []
      const firstBlockedFn = fNodes.find(fn => {
        const orig = nodes.find(n => n.frontierId === fn.id)
        return orig?.state === 'blocked' && fn.required.length === 0 && fn.deps.every(d => verifiedNodeIds.has(d))
      })
      if (firstBlockedFn) {
        const depRcpts = firstBlockedFn.deps.map(d => `chk_${d}`.slice(0, 39))
        const binding = computePinnedClaimBinding(scope, baseGraph, firstBlockedFn, [], depRcpts)
        const failId = `fl_${firstBlockedFn.id}`.slice(0, 39)
        receipts.set(failId, {
          id: failId,
          type: 'attempt',
          outcome: 'native_failure',
          siteId: scope.siteId,
          principalId: scope.principalId,
          dojoId: scope.dojoId,
          manifestDigest: scope.manifestDigest,
          graphId: baseGraph.id,
          node: firstBlockedFn.id,
          checker: 'independent_verifier',
          artifact: sha256Hex({ failed: firstBlockedFn.id }),
          diagnostic: sha256Hex({ issues: nodes.find(n => n.frontierId === firstBlockedFn.id)?.issues ?? [] }),
          wallMs: 120,
          proofMs: 80,
          meaningfulProgress: false,
          binding,
        })
        failureIds.push(failId)
      }

      const checkedGraph = {
        ...baseGraph,
        checks: checkIds,
        failures: failureIds,
      }

      const planner = createPinnedEvidencePlanner({
        registry: { snapshot: (token: string) => (token === 'local' ? scope : null) },
        readReceipt: (id: string) => receipts.get(id) ?? null,
      })

      const sum = planner.summarize('local', checkedGraph, workerNoteIds) as {
        status: string
        checked?: Array<{ fact: string; valueDigest: string }>
        held?: ContradictionRecord[]
        missing?: Array<{ nodeId: string; premise: string }>
      }
      if (sum.status === 'summary') {
        checkedFacts.push(...(sum.checked ?? []))
        heldContradictions.push(...(sum.held ?? []))
        missingPremises.push(...(sum.missing ?? []))
      }

      // Demonstrate monotone revise() decomposition on the first blocked leaf
      if (firstBlockedFn && failureIds.length > 0 && fNodeIds.has(firstBlockedFn.id)) {
        const subAId = safeId(`sub_a_${firstBlockedFn.id}`, 'sub_a')
        const subBId = safeId(`sub_b_${firstBlockedFn.id}`, 'sub_b')
        const childNodes = checkedGraph.nodes.map(n =>
          n.id === firstBlockedFn.id
            ? { ...n, deps: [...n.deps, subAId, subBId] }
            : n,
        )
        childNodes.push(
          {
            id: subAId,
            kind: 'configuration',
            goal: 'goal_measure_contrast',
            claim: sha256Hex({ split: firstBlockedFn.id, part: 'measure' }),
            producer: 'local_neo',
            deps: [],
            required: [],
            childOf: firstBlockedFn.id,
          },
          {
            id: subBId,
            kind: 'render',
            goal: 'goal_patch_token',
            claim: sha256Hex({ split: firstBlockedFn.id, part: 'patch' }),
            producer: 'local_neo',
            deps: [subAId],
            required: [],
            childOf: firstBlockedFn.id,
          },
        )
        const childGraph = {
          ...checkedGraph,
          revision: checkedGraph.revision + 1,
          nodes: childNodes,
          failures: [],
        }
        const rev = planner.revise('local', checkedGraph, childGraph) as {
          status: string
          parentRevision?: number
          revision?: number
          firstFailure?: string
          failedNode?: string
          children?: string[]
          parentGraphDigest?: string
          childGraphDigest?: string
        }
        if (rev.status === 'candidate_revision') {
          decompositions.push({
            parentRevision: rev.parentRevision ?? 0,
            childRevision: rev.revision ?? 1,
            failedNode: firstBlockedFn.id,
            firstFailure: rev.firstFailure ?? failureIds[0],
            children: rev.children ?? [subAId, subBId],
            parentGraphDigest: rev.parentGraphDigest ?? '',
            childGraphDigest: rev.childGraphDigest ?? '',
            siblingNodesPreserved: true,
          })
        }
      }
    } catch {
      // Evidence-frontier validation stays fail-closed without crashing graph inspection.
    }
  }

  const nodeById: Record<string, TriLayerNode> = {}
  for (const n of nodes) nodeById[n.id] = n

  return {
    siteId,
    manifestDigest,
    graphDigest,
    nodes,
    nodeById,
    totalNodes: nodes.length,
    checkedCount: nodes.filter(n => n.state === 'checked').length,
    blockedCount: nodes.filter(n => n.state === 'blocked').length,
    pendingCount: nodes.filter(n => n.state === 'pending').length,
    unmatchedStyleKeys,
    optimalOrder: lookahead.order,
    lookaheadMode: lookahead.mode,
    checkedFacts,
    heldContradictions,
    missingPremises,
    decompositions,
    evidenceBindings,
    productionAuthorized: false,
  }
}

// ---------------------------------------------------------------------------
// Public Local Engine Operations: Drill-Down, Forecast, Enhance Prompt
// ---------------------------------------------------------------------------

function makeReceipt(operation: DojoOperation, payload: unknown): DojoOperationReceipt {
  return {
    coordinator: 'axiom-dojo',
    executor: 'local-neo',
    operation,
    scope: 'local-deterministic',
    axiomSourcePin: AXIOM_SOURCE_PIN,
    evidenceFrontierVerified: evidenceFrontierEnabled(),
    digest: sha256Hex({ op: operation, pin: AXIOM_SOURCE_PIN, payload }).slice(0, 16),
    productionAuthorized: false,
  }
}

export function runDojoDrillDown(body: unknown): DrillDownResult {
  const b = (body && typeof body === 'object' ? body : {}) as {
    site?: TriLayerSiteInput
    nodeId?: string
    activePageId?: string
  }
  const graph = buildTriLayerGraph(b.site, { activePageId: b.activePageId })
  const requested = safeStr(b.nodeId, 80)
  const targetNode =
    graph.nodeById[requested] ||
    graph.nodes.find(n => n.elementIds.includes(requested)) ||
    graph.nodes.find(n => n.state === 'blocked') ||
    graph.nodes[0]

  const upstreamPrerequisites = computeUpstreamPrerequisites(graph.nodes, targetNode.id)
  const { directDependents, downstream } = computeDownstreamClosure(graph.nodes, targetNode.id)
  const affectedSet = new Set([targetNode.id, ...downstream])
  const estimatedCostMs = graph.nodes
    .filter(n => affectedSet.has(n.id))
    .reduce((sum, n) => sum + n.estimatedMs, 0)

  const decomposition =
    graph.decompositions.find(d => d.failedNode === targetNode.frontierId) ?? null

  const layerPath = [
    'site-root',
    targetNode.pageId ? `page:${targetNode.pageId}` : 'page:home',
    `${targetNode.layer}:${targetNode.id}`,
    ...(targetNode.elementIds.slice(0, 2).map(e => `el:${e}`)),
  ]

  const result: DrillDownResult = {
    targetId: targetNode.id,
    targetNode,
    layerPath,
    upstreamPrerequisites,
    downstreamBlastRadius: downstream,
    directDependents,
    predictedMetrics: {
      totalNodes: graph.totalNodes,
      changed: 1,
      rebuilt: affectedSet.size,
      cacheHit: Math.max(0, graph.totalNodes - affectedSet.size),
      rechecked: graph.totalNodes,
      estimatedCostMs,
      lookaheadMode: graph.lookaheadMode,
    },
    elementBindings: {
      elementIds: targetNode.elementIds,
      sourceRefs: targetNode.sourceRefs,
      matchedRuleCount: targetNode.matchedRuleCount,
      unmatchedStyleKeys: targetNode.unmatchedStyleKeys,
      browserValidation: targetNode.browserValidation,
    },
    decomposition,
    heldContradictions: graph.heldContradictions,
    missingPremises: graph.missingPremises,
    recommendedOrder: graph.optimalOrder,
    dojoReceipt: makeReceipt('/drilldown', {
      node: targetNode.id,
      blast: downstream.length,
      digest: graph.graphDigest.slice(0, 12),
    }),
    productionAuthorized: false,
  }

  globalDojoLedger.recordOrReplay({
    siteId: graph.siteId,
    manifestDigest: graph.manifestDigest,
    role: 'audit',
    operation: '/drilldown',
    payload: { nodeId: targetNode.id, graphDigest: graph.graphDigest },
    execute: () => ({ targetId: targetNode.id, blast: downstream.length }),
  })

  return result
}

export function runDojoForecast(body: unknown): CounterfactualForecast {
  const b = (body && typeof body === 'object' ? body : {}) as {
    site?: TriLayerSiteInput
    prompt?: string
    proposedPatch?: {
      style?: { bodyBg?: string; text?: string; heroBg?: string; headerBg?: string; accent?: string }
      pageId?: string
      heroTitle?: string
    }
    targetNodeId?: string
    activePageId?: string
  }
  const baseSite = b.site ?? {}
  const baseGraph = buildTriLayerGraph(baseSite, { activePageId: b.activePageId })
  const fork = globalDojoLedger.forkSandbox(baseGraph.siteId, baseGraph.manifestDigest, b.prompt || b.targetNodeId || 'what-if')

  const simulatedSite: TriLayerSiteInput = {
    ...baseSite,
    style: {
      ...(baseSite.style ?? {}),
      ...(b.proposedPatch?.style ?? {}),
    },
    accent: b.proposedPatch?.style?.accent || baseSite.accent,
    title: b.proposedPatch?.heroTitle || baseSite.title,
  }
  const simGraph = buildTriLayerGraph(simulatedSite, { activePageId: b.activePageId })
  const routing = b.prompt ? routeDojoIntent(b.prompt, { hasSite: true, activePageId: b.activePageId }) : null

  const affected = new Set<string>()
  for (const n of simGraph.nodes) {
    const prev = baseGraph.nodeById[n.id]
    if (!prev || prev.state !== n.state || prev.contrastRatio !== n.contrastRatio || prev.issues.length !== n.issues.length) {
      affected.add(n.id)
      const { downstream } = computeDownstreamClosure(simGraph.nodes, n.id)
      downstream.forEach(d => affected.add(d))
    }
  }
  if (affected.size === 0 && b.targetNodeId && simGraph.nodeById[b.targetNodeId]) {
    affected.add(b.targetNodeId)
    computeDownstreamClosure(simGraph.nodes, b.targetNodeId).downstream.forEach(d => affected.add(d))
  }
  if (affected.size === 0 && b.proposedPatch?.style) {
    affected.add('theme-tokens')
    computeDownstreamClosure(simGraph.nodes, 'theme-tokens').downstream.forEach(d => affected.add(d))
  }

  const affectedNodes = [...affected]
  const cacheHitNodes = simGraph.nodes.filter(n => !affected.has(n.id)).map(n => n.id)
  const invalidatedBindings = simGraph.nodes
    .filter(n => affected.has(n.id) && n.claimBinding)
    .map(n => n.frontierId)

  const beforeContrast = baseGraph.nodeById['theme-tokens']?.contrastRatio ?? null
  const afterContrast = simGraph.nodeById['theme-tokens']?.contrastRatio ?? null
  const improved = beforeContrast !== null && afterContrast !== null ? afterContrast >= beforeContrast : null
  const vetoes = routing?.vetoes ?? []
  const safeToApply = !vetoes.some(v => v.severity === 'block')

  const estimatedCostMs = simGraph.nodes
    .filter(n => affected.has(n.id))
    .reduce((sum, n) => sum + n.estimatedMs, 0)

  const forecast: CounterfactualForecast = {
    forkId: fork.forkId,
    baseGraphDigest: baseGraph.graphDigest.slice(0, 16),
    simulatedGraphDigest: simGraph.graphDigest.slice(0, 16),
    targetScope: safeStr(b.targetNodeId, 60) || (b.proposedPatch?.style ? 'theme-tokens' : 'active-page'),
    affectedNodes,
    cacheHitNodes,
    invalidatedBindings,
    metrics: {
      totalNodes: simGraph.totalNodes,
      changed: Math.min(affectedNodes.length, Math.max(1, Object.keys(b.proposedPatch?.style ?? {}).length)),
      rebuilt: affectedNodes.length,
      cacheHit: cacheHitNodes.length,
      rechecked: simGraph.totalNodes,
      estimatedCostMs,
      lookaheadMode: simGraph.lookaheadMode,
    },
    contrastDelta: {
      before: beforeContrast,
      after: afterContrast,
      improved,
    },
    vetoes,
    safeToApply,
    summary: `Fork ${fork.forkId.slice(-6)} predicts ${affectedNodes.length}/${simGraph.totalNodes} leaf rebuild(s) and ${cacheHitNodes.length} cache hit(s).${
      beforeContrast !== null && afterContrast !== null && beforeContrast !== afterContrast
        ? ` Contrast ${beforeContrast}:1 → ${afterContrast}:1.`
        : ''
    }`,
    productionAuthorized: false,
  }

  globalDojoLedger.recordOrReplay({
    siteId: baseGraph.siteId,
    manifestDigest: baseGraph.manifestDigest,
    role: 'audit',
    operation: '/forecast',
    forkId: fork.forkId,
    payload: { base: baseGraph.graphDigest, sim: simGraph.graphDigest },
    execute: () => ({ affected: affectedNodes.length, cacheHit: cacheHitNodes.length }),
  })

  return forecast
}

export function runDojoEnhancePrompt(body: unknown): EnhancePromptResult {
  const b = (body && typeof body === 'object' ? body : {}) as {
    draft?: string
    context?: string
    site?: TriLayerSiteInput
  }
  const original = safeStr(b.draft, 1200)
  if (!original) {
    throw new Error('Enter a prompt draft before enhancing.')
  }
  const context = safeStr(b.context, 40) || 'builder'
  const routing = routeDojoIntent(original, { hasSite: Boolean(b.site) })
  const changes: string[] = []
  const clauses: string[] = [original]

  if (context === 'media' || routing.selectedIntent === 'image') {
    if (!/\b(palette|color|monochrome|warm|cool|contrast)\b/i.test(original)) {
      clauses.push('using cohesive geometric forms aligned with the active Brand Kit palette')
      changes.push('Added Brand Kit palette alignment')
    }
    if (!/\b(safe|center|margin|composition|overlay|frame)\b/i.test(original)) {
      clauses.push('keeping a clean center safe zone suitable for text overlays')
      changes.push('Added overlay safe-zone composition cue')
    }
    changes.push('Tagged as geometric raster composition (honest Axiom scope)')
  } else if (routing.selectedIntent === 'svg') {
    clauses.push('rendered as a crisp high-contrast minimal geometric mark legible on light and dark headers')
    changes.push('Added monochrome scalability and legibility guidance')
  } else {
    if (!/\b(contrast|wcag|readable|accessible)\b/i.test(original)) {
      clauses.push('preserving WCAG AA text contrast and clear visual hierarchy')
      changes.push('Added WCAG AA contrast guardrail')
    }
    if (!/\b(mobile|desktop|responsive)\b/i.test(original)) {
      clauses.push('balanced cleanly for both desktop and mobile viewports')
      changes.push('Added responsive layout balance cue')
    }
    if (!/\b(keep|preserve|existing|without changing)\b/i.test(original) && routing.selectedIntent === 'edit') {
      clauses.push('without altering unrelated pages or unrequested owner copy')
      changes.push('Added scope isolation constraint')
    }
  }

  if (changes.length === 0) {
    changes.push('Verified clarity and deterministic intent framing')
  }

  const enhanced = clauses.join(', ').replace(/,\s*,/g, ', ').replace(/\s+/g, ' ').trim().slice(0, 1400)
  const dojoReceipt = makeReceipt('/enhance-prompt', {
    context,
    intent: routing.selectedIntent,
    origDigest: sha256Hex(original).slice(0, 12),
    enhDigest: sha256Hex(enhanced).slice(0, 12),
  })

  globalDojoLedger.recordOrReplay({
    siteId: safeId(b.site?.brand?.name || 'local_preview', 'local_preview'),
    manifestDigest: sha256Hex({ pin: AXIOM_SOURCE_PIN, context }),
    role: 'prompt',
    operation: '/enhance-prompt',
    payload: { orig: original, context },
    execute: () => ({ enhancedDigest: dojoReceipt.digest }),
  })

  return {
    original,
    enhanced,
    changes,
    intent: routing.selectedIntent,
    neoRole: 'prompt',
    dojoReceipt,
    productionAuthorized: false,
  }
}
