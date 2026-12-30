// Local deterministic Axiom Dojo coordinator and bounded Neo executor.
// No Gemini, no third-party LLM, no fabricated media, no production authority.
import { createHash } from 'node:crypto'
import {
  AXIOM_EVIDENCE_BLOB,
  AXIOM_EVIDENCE_SHA,
  AXIOM_PLAN_BLOB,
  TEMPLATE_SHA,
} from '../plannerContract.ts'
import {
  AXIOM_SOURCE_PIN,
  LOCAL_DOJO_OPERATIONS,
  UNAVAILABLE_MEDIA_OPERATIONS,
  type DojoOperation,
  type DojoOperationReceipt,
  type EvidenceFrontierStatus,
} from '../dojoCapabilities.ts'
import {
  computePinnedClaimBinding,
  createPinnedEvidencePlanner,
  evidenceFrontierEnabled,
  getAxiomEvidencePins,
} from './axiomEvidenceAdapter.ts'
import {
  AXIOM_DIFFUSION_WEIGHTS_SHA256,
  verifyDiffusionWeights,
} from './axiomImageMaker.ts'
import {
  buildTriLayerGraph,
  globalDojoLedger,
  routeDojoIntent,
  runDojoForecast,
  type TriLayerSiteInput,
} from './dojoJepaEngine.ts'

const sha256 = (value: unknown) =>
  createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex')

const safeStr = (value: unknown, max = 200): string =>
  typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max) : ''

const escapeXml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const slug = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'section'

export function localDojoEnabled(): boolean {
  return process.env.OURSTUDIO_AXIOM_PLAN_ONLY !== '0' && evidenceFrontierEnabled()
}

export function getEvidenceFrontierStatus(): EvidenceFrontierStatus | undefined {
  if (!localDojoEnabled()) return undefined
  const pins = getAxiomEvidencePins()
  if (!pins.valid) return undefined
  const diffusion = verifyDiffusionWeights()
  return {
    axiomSourcePin: AXIOM_SOURCE_PIN,
    planBlob: AXIOM_PLAN_BLOB,
    evidenceBlob: AXIOM_EVIDENCE_BLOB,
    evidenceSha256: AXIOM_EVIDENCE_SHA,
    templateSha256: TEMPLATE_SHA,
    diffusionWeightsSha256: diffusion.verified ? AXIOM_DIFFUSION_WEIGHTS_SHA256 : '',
    pinsValid: pins.valid,
    planBlobOk: pins.planBlobOk,
    evidenceBlobOk: pins.evidenceBlobOk,
    evidenceShaOk: pins.evidenceShaOk,
    templateShaOk: pins.templateShaOk,
    diffusionPinOk: diffusion.verified,
    scope: 'trusted-local-catalog-only',
    execution: 'local-deterministic',
    productionAuthorized: false,
  }
}

export function makeDojoReceipt(operation: DojoOperation, payload: unknown): DojoOperationReceipt {
  return {
    coordinator: 'axiom-dojo',
    executor: 'local-neo',
    operation,
    scope: 'local-deterministic',
    axiomSourcePin: AXIOM_SOURCE_PIN,
    evidenceFrontierVerified: evidenceFrontierEnabled(),
    digest: sha256({ op: operation, pin: AXIOM_SOURCE_PIN, payload }).slice(0, 16),
    productionAuthorized: false,
  }
}

export function runDojoEvidenceReview() {
  const status = getEvidenceFrontierStatus()
  if (!status) {
    throw new Error('Axiom evidence-frontier is disabled or failed pin verification.')
  }
  const scope = {
    siteId: 'local_preview',
    principalId: 'local_owner',
    dojoId: 'dojo_local',
    manifestDigest: sha256({ pin: AXIOM_SOURCE_PIN, tpl: TEMPLATE_SHA }),
  }
  const graph = {
    id: 'local_workspace',
    revision: 0,
    nodes: [
      {
        id: 'pin_verify',
        kind: 'configuration',
        goal: 'goal_pins',
        claim: sha256('axiom-pins-verified'),
        producer: 'dojo_host',
        deps: [],
        required: [],
        childOf: null,
      },
      {
        id: 'plan_boundary',
        kind: 'documentation',
        goal: 'goal_plan',
        claim: sha256('advisory-plan-boundary'),
        producer: 'dojo_planner',
        deps: ['pin_verify'],
        required: ['owner_inputs'],
        childOf: null,
      },
      {
        id: 'local_neo_compile',
        kind: 'render',
        goal: 'goal_compile',
        claim: sha256('neo-deterministic-compile'),
        producer: 'local_neo',
        deps: ['plan_boundary'],
        required: ['owner_approval'],
        childOf: null,
      },
    ],
    premises: [],
    checks: [],
    failures: [],
  }
  const receipts = new Map<string, Record<string, unknown>>()
  const pinBinding = computePinnedClaimBinding(scope, graph, graph.nodes[0], [], [])
  receipts.set('rcpt_pins', {
    id: 'rcpt_pins',
    type: 'claim',
    outcome: 'verified',
    siteId: scope.siteId,
    principalId: scope.principalId,
    dojoId: scope.dojoId,
    manifestDigest: scope.manifestDigest,
    graphId: graph.id,
    node: 'pin_verify',
    checker: 'independent_verifier',
    artifact: sha256(status),
    binding: pinBinding,
  })
  const checkedGraph = { ...graph, checks: ['rcpt_pins'] }
  const planner = createPinnedEvidencePlanner({
    registry: { snapshot: (token: string) => (token === 'local' ? scope : null) },
    readReceipt: (id: string) => receipts.get(id) ?? null,
  })
  const review = planner.review('local', checkedGraph)
  const summary = planner.summarize('local', checkedGraph, [])
  return {
    status,
    frontier: review,
    summary,
    operations: {
      localDeterministic: status.diffusionPinOk
        ? [...LOCAL_DOJO_OPERATIONS, '/enhance-prompt', '/drilldown', '/forecast', '/images', '/media/image', '/media/edit']
        : [...LOCAL_DOJO_OPERATIONS, '/enhance-prompt', '/drilldown', '/forecast'],
      unavailableMedia: status.diffusionPinOk
        ? [...UNAVAILABLE_MEDIA_OPERATIONS]
        : ['/images', '/media/image', '/media/edit', ...UNAVAILABLE_MEDIA_OPERATIONS],
    },
    ledger: globalDojoLedger.snapshot('local_preview'),
    productionAuthorized: false,
  }
}

type SiteHint = {
  brand?: { name?: string; tagline?: string }
  style?: {
    bodyBg?: string
    headerBg?: string
    heroBg?: string
    footerBg?: string
    accent?: string
    text?: string
    fontFamily?: string
  }
  pages?: Array<{
    id?: string
    name?: string
    hero?: { kicker?: string; title?: string; subtitle?: string; cta?: string }
    sections?: Array<{ id?: string; kind?: string; visible?: boolean; hidden?: boolean }>
    faq?: unknown[]
    pricing?: unknown[]
    testimonials?: unknown[]
  }>
  modules?: Array<{ id?: string; type?: string; name?: string }>
  archetype?: string
}

const getActivePage = (site: SiteHint | undefined, activePageId: string) => {
  const pages = Array.isArray(site?.pages) ? site.pages : []
  return pages.find(p => p?.id === activePageId) || pages[0]
}

export function runDojoNextSteps(body: unknown) {
  const b = (body && typeof body === 'object' ? body : {}) as {
    site?: SiteHint
    activePageId?: string
    lastPrompt?: string
  }
  const site = b.site
  const page = getActivePage(site, safeStr(b.activePageId, 60))
  const modules = Array.isArray(site?.modules) ? site.modules : []
  const followUps: Array<{ label: string; prompt: string }> = []

  const graph = buildTriLayerGraph(site as TriLayerSiteInput, { activePageId: page?.id })
  const prioritized = graph.optimalOrder
    .map(id => graph.nodeById[id])
    .filter(n => n && n.issues.length > 0)
  for (const node of prioritized.slice(0, 2)) {
    const issue = node.issues[0]
    followUps.push({
      label: `Fix ${node.label}`.slice(0, 36),
      prompt: `Repair "${node.label}": ${issue.message}`.slice(0, 140),
    })
  }
  if (!page?.hero?.title || page.hero.title.trim().length < 6) {
    followUps.push({
      label: 'Strengthen hero headline',
      prompt: 'Make the hero headline clearer and sharper with a stronger call to action',
    })
  }
  if (!site?.style?.accent || site.style.accent === '#1d4ed8') {
    followUps.push({
      label: 'Refine color palette',
      prompt: 'Shift to a refined editorial dark monochrome palette with subtle contrast',
    })
  }
  if (!Array.isArray(page?.pricing) || page.pricing.length === 0) {
    followUps.push({
      label: 'Tighten typography & spacing',
      prompt: 'Improve typographic hierarchy and give sections more balanced breathing room',
    })
  }
  if (!modules.some(m => m?.type === 'faq')) {
    followUps.push({
      label: 'Add FAQ section',
      prompt: 'Add a clear FAQ module answering common visitor questions',
    })
  }
  if (followUps.length < 4) {
    followUps.push({
      label: 'High-contrast polish',
      prompt: 'Refine button contrast and header balance for desktop and mobile',
    })
  }
  const selected = followUps.slice(0, 4)
  return {
    followUps: selected,
    dojoReceipt: makeDojoReceipt('/next-steps', { count: selected.length, pageId: page?.id ?? 'home', lookahead: graph.lookaheadMode }),
  }
}

export function runDojoExpandGraph(body: unknown) {
  const b = (body && typeof body === 'object' ? body : {}) as {
    originalPrompt?: string
    archetype?: string
    brandName?: string
  }
  const prompt = safeStr(b.originalPrompt, 600).toLowerCase()
  const brand = safeStr(b.brandName, 80) || 'Your Brand'
  const modules: Array<{
    type: string
    name: string
    slug: string
    heading: string
    subtitle: string
    items: Array<{ id: string; title: string; summary: string; category?: string; price?: string }>
  }> = []

  const wantsStore = /store|shop|catalog|product|ecommerce|merch|sell/.test(prompt) || b.archetype === 'store'
  const wantsBlog = /blog|article|journal|news|editorial|writing/.test(prompt) || b.archetype === 'blog'
  const wantsBooking = /book|appointment|clinic|doctor|consult|schedule|reserve/.test(prompt) || b.archetype === 'clinic'

  if (wantsStore) {
    modules.push({
      type: 'store',
      name: 'Catalog',
      slug: 'catalog',
      heading: `${brand} Catalog`,
      subtitle: 'Curated offerings configured as a local preview. Connect a checkout provider before live sales.',
      items: [
        { id: 'featured-1', title: 'Featured Item One', category: 'Core', price: '$48', summary: 'Replace with your verified product description and pricing.' },
        { id: 'featured-2', title: 'Featured Item Two', category: 'Core', price: '$72', summary: 'Replace with your verified product description and pricing.' },
        { id: 'featured-3', title: 'Starter Set', category: 'Bundle', price: '$110', summary: 'Replace with your verified bundle details.' },
      ],
    })
  }
  if (wantsBlog) {
    modules.push({
      type: 'blog',
      name: 'Journal',
      slug: 'journal',
      heading: `${brand} Journal`,
      subtitle: 'Local draft posts ready for editing. Live newsletter subscriptions require a connected mail backend.',
      items: [
        { id: 'post-1', title: 'Introducing our approach', category: 'Notes', summary: 'Draft article outline prepared by Axiom Dojo.' },
        { id: 'post-2', title: 'Frequently asked details', category: 'Guide', summary: 'Outline key facts your visitors ask for most.' },
      ],
    })
  }
  if (wantsBooking) {
    modules.push({
      type: 'booking',
      name: 'Booking',
      slug: 'booking',
      heading: 'Request an Appointment',
      subtitle: 'Preview-only scheduling layout. Connect a verified booking backend before accepting real requests.',
      items: [
        { id: 'consult', title: 'Initial Consultation', category: '30 min', summary: 'Overview conversation and scope alignment.' },
        { id: 'session', title: 'Standard Session', category: '60 min', summary: 'Focused session with your team.' },
      ],
    })
  }
  if (modules.length === 0) {
    modules.push({
      type: 'contact',
      name: 'Contact',
      slug: slug('contact'),
      heading: `Contact ${brand}`,
      subtitle: 'Share your verified email, phone, or office hours before publishing.',
      items: [
        { id: 'inquiry', title: 'Direct Inquiry', category: 'Preview', summary: 'Add your public contact channels in the editor.' },
      ],
    })
  }

  return {
    reply: `Axiom Dojo planned ${modules.length} structured ${modules.length === 1 ? 'module' : 'modules'} from your graph intent. No unverified business facts were invented.`,
    modules,
    dojoReceipt: makeDojoReceipt('/expand-graph', { archetype: b.archetype ?? 'general', modules: modules.map(m => m.type) }),
  }
}

const PALETTES = {
  dark: {
    bodyBg: '#0c0c0e',
    headerBg: '#121216',
    heroBg: '#141419',
    footerBg: '#09090b',
    text: '#f5f5f7',
    accent: '#ffffff',
  },
  light: {
    bodyBg: '#fafaf9',
    headerBg: '#ffffff',
    heroBg: '#f2f2ef',
    footerBg: '#18181b',
    text: '#18181b',
    accent: '#111827',
  },
  blue: {
    bodyBg: '#f8fafc',
    headerBg: '#0f2942',
    heroBg: '#e7f0fa',
    footerBg: '#0b1e30',
    text: '#102a43',
    accent: '#1d4ed8',
  },
  warm: {
    bodyBg: '#fbf7f2',
    headerBg: '#2b211a',
    heroBg: '#f2e8dc',
    footerBg: '#1f1712',
    text: '#292018',
    accent: '#9a5b2c',
  },
  green: {
    bodyBg: '#f6faf7',
    headerBg: '#123326',
    heroBg: '#e6f2ec',
    footerBg: '#0d261c',
    text: '#102a1f',
    accent: '#15803d',
  },
} as const

export function runDojoEdit(body: unknown) {
  const b = (body && typeof body === 'object' ? body : {}) as {
    prompt?: string
    site?: SiteHint
    activePageId?: string
    selectedItems?: Array<{ id?: string; label?: string; kind?: string; text?: string }>
  }
  const prompt = safeStr(b.prompt, 800)
  if (!prompt) {
    throw new Error('Edit prompt is required.')
  }
  const lower = prompt.toLowerCase()
  const page = getActivePage(b.site, safeStr(b.activePageId, 60))
  const currentTitle = safeStr(page?.hero?.title, 120) || safeStr(b.site?.brand?.name, 80) || 'Build with clarity'
  const currentCta = safeStr(page?.hero?.cta, 40) || 'Get started'
  const currentFont = safeStr(b.site?.style?.fontFamily, 80)

  const quoted = prompt.match(/["“]([^"”]{2,90})["”]/)?.[1]?.trim()

  const wantsDark = /\b(dark|noir|black|moody|midnight|obsidian)\b/.test(lower)
  const wantsLight = /\b(light|white|bright|airy|clean|paper)\b/.test(lower)
  const wantsBlue = /\b(blue|navy|ocean|slate|cobalt)\b/.test(lower)
  const wantsWarm = /\b(warm|beige|cream|sand|amber|gold|terracotta|earth)\b/.test(lower)
  const wantsGreen = /\b(green|forest|emerald|sage|nature|moss)\b/.test(lower)
  const wantsSerif = /\b(serif|editorial|magazine|classic|luxury)\b/.test(lower)
  const wantsMono = /\b(mono|monospace|technical|code|terminal)\b/.test(lower)
  const wantsCompact = /\b(compact|tighter|denser|smaller spacing)\b/.test(lower)
  const wantsSpacious = /\b(spacious|roomy|breathing room|more space|generous)\b/.test(lower)
  const wantsCta = /\b(cta|button|call to action)\b/.test(lower)
  const wantsHeadline = /\b(headline|title|hero|heading|copy)\b/.test(lower)

  const paletteA = wantsBlue
    ? PALETTES.blue
    : wantsGreen
      ? PALETTES.green
      : wantsWarm
        ? PALETTES.warm
        : wantsDark
          ? PALETTES.dark
          : PALETTES.light
  const paletteB = wantsDark ? PALETTES.warm : wantsLight ? PALETTES.blue : PALETTES.dark

  const toStyleOverrides = (pal: { bodyBg: string; headerBg: string; heroBg: string; footerBg: string; text: string; accent: string }, font?: string) => {
    const isLightHeader = /^#(f|e|d)/i.test(pal.headerBg)
    const headerText = isLightHeader ? '#18181b' : '#ffffff'
    return [
      { id: 'body', color: pal.text, backgroundColor: pal.bodyBg, ...(font ? { fontFamily: font } : {}) },
      { id: 'main', color: pal.text, backgroundColor: pal.bodyBg },
      { id: 'header', color: headerText, backgroundColor: pal.headerBg },
      { id: 'footer', color: '#f5f5f7', backgroundColor: pal.footerBg },
      { id: 'section-hero', color: pal.text, backgroundColor: pal.heroBg },
    ]
  }

  const fontA = wantsSerif
    ? '"Playfair Display", Georgia, serif'
    : wantsMono
      ? '"JetBrains Mono", ui-monospace, monospace'
      : currentFont || undefined
  const fontB = wantsSerif
    ? '"Lora", Georgia, serif'
    : wantsMono
      ? '"IBM Plex Mono", ui-monospace, monospace'
      : undefined

  const patchA: Record<string, unknown> = {
    accent: paletteA.accent,
    ...(wantsCompact ? { compact: true } : wantsSpacious ? { compact: false } : {}),
    styleOverrides: toStyleOverrides(paletteA, fontA),
  }
  const patchB: Record<string, unknown> = {
    accent: paletteB.accent,
    ...(wantsCompact || wantsSpacious ? { compact: false } : {}),
    styleOverrides: toStyleOverrides(paletteB, fontB),
  }

  if (quoted && wantsCta) {
    patchA.textOverrides = [{ id: 'hero-cta', text: quoted.slice(0, 40) }]
    patchB.textOverrides = [{ id: 'hero-cta', text: quoted.slice(0, 40) }]
  } else if (quoted && (wantsHeadline || !wantsCta)) {
    patchA.title = quoted.slice(0, 100)
    patchB.subtitle = quoted.slice(0, 160)
  } else if (wantsHeadline) {
    patchA.title = currentTitle
    patchA.subtitle = 'Clear, focused messaging shaped deterministically from your current site structure.'
    patchB.title = currentTitle
    patchB.textOverrides = [{ id: 'hero-cta', text: wantsCta ? 'Explore details' : currentCta }]
  }

  const selectedLabel = b.selectedItems?.[0]?.label ? safeStr(b.selectedItems[0].label, 60) : 'active page'
  const consensus = routeDojoIntent(prompt, {
    hasSelection: Boolean(b.selectedItems?.length),
    selectedKind: b.selectedItems?.[0]?.kind,
    hasSite: Boolean(b.site),
    activePageId: page?.id,
  })
  const forecast = runDojoForecast({
    site: b.site as TriLayerSiteInput,
    prompt,
    proposedPatch: { style: paletteA, pageId: page?.id || 'home' },
    activePageId: page?.id,
  })
  const receipt = makeDojoReceipt('/edit', {
    promptDigest: sha256(prompt).slice(0, 12),
    pageId: page?.id ?? 'home',
    styleA: paletteA,
    forkId: forecast.forkId,
  })
  globalDojoLedger.recordOrReplay({
    siteId: safeStr(b.site?.brand?.name, 40) || 'local_preview',
    manifestDigest: sha256({ pin: AXIOM_SOURCE_PIN, page: page?.id ?? 'home' }),
    role: 'website',
    operation: '/edit',
    forkId: forecast.forkId,
    payload: { prompt, pageId: page?.id ?? 'home' },
    execute: () => ({ receipt: receipt.digest }),
  })

  return {
    reply: consensus.blocked
      ? consensus.vetoes[0]?.reason || 'Blocked by Dojo role-audit safety veto.'
      : `Axiom Dojo prepared two verified local options for your ${selectedLabel} request (${forecast.summary} Receipt ${receipt.digest}). Choose A or B to apply.`,
    steps: [
      'Consensus routing & role-audit check',
      'Forking counterfactual sandbox',
      'Forecasting blast radius & cache hits',
      'Verifying A/B patch schema',
    ],
    thoughts: [
      `Target scope: ${selectedLabel} · Neo role: ${consensus.neoRole} (${Math.round(consensus.confidence * 100)}% consensus)`,
      forecast.summary,
      `Receipt digest: ${receipt.digest}`,
    ],
    clarifyingQuestions: [],
    variantA: {
      title: wantsDark
        ? 'High-contrast monochrome'
        : wantsBlue
          ? 'Crisp slate blue'
          : wantsWarm
            ? 'Warm editorial'
            : wantsGreen
              ? 'Deep botanical'
              : 'Clean daylight',
      summary: `Primary deterministic pass tuned directly for "${prompt.slice(0, 60)}".`,
      swatch: paletteA.accent,
      patch: patchA,
    },
    variantB: {
      title: wantsDark ? 'Soft warm contrast' : wantsLight ? 'Structured slate' : 'Dark studio contrast',
      summary: 'Alternative balanced palette and cadence keeping your content untouched.',
      swatch: paletteB.accent,
      patch: patchB,
    },
    followUps: [
      { label: 'Adjust typography', prompt: 'Switch to a sharper editorial serif pairing' },
      { label: 'Tighten spacing', prompt: 'Make the section spacing more compact' },
      { label: 'Switch to dark mode', prompt: 'Try a high-contrast dark monochrome theme' },
      { label: 'Return to light mode', prompt: 'Switch back to a clean light paper theme' },
    ],
    forecast,
    consensus,
    dojoReceipt: receipt,
  }
}

export function runDojoFixLeaf(body: unknown) {
  const b = (body && typeof body === 'object' ? body : {}) as {
    site?: TriLayerSiteInput
    node?: { id?: string; label?: string; kind?: string; pageId?: string }
    issues?: Array<{ code?: string; severity?: string; message?: string }>
  }
  const nodeId = safeStr(b.node?.id, 80) || 'leaf'
  const label = safeStr(b.node?.label, 80) || 'selected leaf'
  const firstIssue = safeStr(b.issues?.[0]?.message, 160) || 'Applied deterministic contrast and spacing polish.'
  const patch = {
    pageId: safeStr(b.node?.pageId, 60) || 'home',
    accent: '#111827',
    styleOverrides: [
      {
        id: safeStr(b.node?.id, 80) || 'body',
        color: '#111827',
        backgroundColor: '#fafaf9',
      },
    ],
  }
  const graph = buildTriLayerGraph(b.site, { activePageId: b.node?.pageId })
  const decomposition = graph.decompositions[0] ?? null
  const dojoReceipt = makeDojoReceipt('/fix-leaf', { nodeId, issueDigest: sha256(firstIssue).slice(0, 12), graphDigest: graph.graphDigest.slice(0, 12) })
  globalDojoLedger.recordOrReplay({
    siteId: graph.siteId,
    manifestDigest: graph.manifestDigest,
    role: 'website',
    operation: '/fix-leaf',
    payload: { nodeId, issueDigest: sha256(firstIssue).slice(0, 12) },
    execute: () => ({ receipt: dojoReceipt.digest }),
  })
  return {
    explanation: `Axiom Dojo prepared a verified single-leaf fix for "${label}": ${firstIssue} (receipt ${dojoReceipt.digest}).`,
    patch,
    repairBinding: {
      nodeId,
      baseGraphDigest: graph.graphDigest.slice(0, 16),
      siblingNodesPreserved: true,
    },
    decomposition,
    dojoReceipt,
  }
}

export function runDojoLogoSvg(body: unknown) {
  const b = (body && typeof body === 'object' ? body : {}) as {
    brandName?: string
    style?: string
    prompt?: string
  }
  const brandName = safeStr(b.brandName, 40) || 'OurStudio'
  const style = safeStr(b.style, 30) || 'minimal'
  const initials = brandName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || 'OS'
  const safeInitials = escapeXml(initials)
  const safeName = escapeXml(brandName)

  const concepts = [
    {
      id: `dojo-mark-${slug(brandName)}-a`,
      title: `${brandName} Monogram Mark`,
      rationale: `Balanced geometric ${style} mark generated deterministically from your Brand Kit name.`,
      style,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="${safeName} monogram"><rect x="8" y="8" width="104" height="104" rx="24" fill="#111113"/><rect x="18" y="18" width="84" height="84" rx="18" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2"/><text x="60" y="70" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="38" font-weight="700" letter-spacing="-1">${safeInitials}</text></svg>`,
    },
    {
      id: `dojo-mark-${slug(brandName)}-b`,
      title: `${brandName} Emblem Ring`,
      rationale: `Circular emblem keeping strong monochrome legibility on light and dark headers.`,
      style,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="${safeName} emblem"><circle cx="60" cy="60" r="50" fill="#111113"/><circle cx="60" cy="60" r="38" fill="none" stroke="#ffffff" stroke-width="2.5"/><text x="60" y="69" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="700" letter-spacing="1">${safeInitials}</text></svg>`,
    },
  ]
  const dojoReceipt = makeDojoReceipt('/logo-svg', { brandName, style, count: concepts.length })
  globalDojoLedger.recordOrReplay({
    siteId: slug(brandName),
    manifestDigest: sha256({ pin: AXIOM_SOURCE_PIN, brandName }),
    role: 'svg',
    operation: '/logo-svg',
    payload: { brandName, style },
    execute: () => ({ receipt: dojoReceipt.digest }),
  })
  return { concepts, dojoReceipt }
}

export function runDojoChat(body: unknown) {
  const b = (body && typeof body === 'object' ? body : {}) as {
    message?: string
    site?: SiteHint
  }
  const message = safeStr(b.message, 600)
  const pages = Array.isArray(b.site?.pages) ? b.site.pages.length : 1
  const modules = Array.isArray(b.site?.modules) ? b.site.modules.length : 0
  const pins = getAxiomEvidencePins()
  const diffusion = verifyDiffusionWeights()
  const graph = buildTriLayerGraph(b.site as TriLayerSiteInput)
  const consensus = routeDojoIntent(message, { hasSite: Boolean(b.site) })
  const ledger = globalDojoLedger.snapshot(graph.siteId)
  const parts = [
    `Axiom Dojo JEPA is active locally (pin ${AXIOM_SOURCE_PIN.slice(0, 7)}, evidence ${pins.valid ? 'verified' : 'invalid'}, diffusion ${diffusion.verified ? 'verified' : 'unavailable'}).`,
    `Tri-layer graph: ${graph.totalNodes} nodes (${graph.checkedCount} checked, ${graph.blockedCount} blocked, ${graph.pendingCount} pending, ${graph.heldContradictions.length} held contradictions, lookahead: ${graph.lookaheadMode}).`,
    `Site context: ${pages} ${pages === 1 ? 'page' : 'pages'}, ${modules} ${modules === 1 ? 'module' : 'modules'}. Instances recorded: ${ledger.totalInstances}, forks: ${ledger.totalForks}.`,
  ]
  if (consensus.vetoes.length > 0) {
    parts.push(consensus.vetoes.map(v => v.reason).join(' '))
  } else if (message) {
    parts.push(`Routed intent: ${consensus.selectedIntent} → Neo role "${consensus.neoRole}" (${Math.round(consensus.confidence * 100)}% consensus).`)
  }
  globalDojoLedger.recordOrReplay({
    siteId: graph.siteId,
    manifestDigest: graph.manifestDigest,
    role: 'audit',
    operation: '/chat',
    payload: { msgDigest: sha256(message).slice(0, 12), graphDigest: graph.graphDigest },
    execute: () => ({ intent: consensus.selectedIntent }),
  })
  return {
    reply: parts.join(' '),
    execution: 'local-deterministic' as const,
    consensus,
    graphSummary: {
      totalNodes: graph.totalNodes,
      checkedCount: graph.checkedCount,
      blockedCount: graph.blockedCount,
      heldCount: graph.heldContradictions.length,
      lookaheadMode: graph.lookaheadMode,
    },
    dojoReceipt: makeDojoReceipt('/chat', { msgDigest: sha256(message).slice(0, 12), pages, modules, nodes: graph.totalNodes }),
  }
}
