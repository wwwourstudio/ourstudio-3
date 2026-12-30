// Additive, fail-closed Axiom foundation status and pure planning routes.
// Completely separate from the pinned /api/ai compatibility boundary.
// No prompts, site content, model execution, credentials, or production authority.
import express from 'express'
import { AXIOM_SOURCE_PIN } from '../dojoCapabilities.ts'
import {
  SITE_DOJO_INSTANCE_SCHEMA,
  createSiteDojoInstanceDescriptor,
} from '../siteDojoInstance.ts'
import { evidenceFrontierEnabled, getAxiomEvidencePins } from './axiomEvidenceAdapter.ts'
import {
  AXIOM_DIFFUSION_WEIGHTS_SHA256,
  IMAGE_EXPERIMENT_SCOPE,
  diffusionImageMakerEnabled,
  verifyDiffusionWeights,
} from './axiomImageMaker.ts'
import {
  DOJO_FRONTIER_SCHEMA,
  FRONTIER_LIMITS,
  selectOptimalFrontierOrder,
  type FrontierNode,
} from './dojoFrontierOptimizer.ts'

export const AXIOM_FOUNDATION_PROTOCOL = 'ourstudio.axiom-foundation.v1' as const

export function axiomFoundationStatus() {
  const pins = getAxiomEvidencePins()
  const weightsVerified = verifyDiffusionWeights().verified
  return {
    protocol: AXIOM_FOUNDATION_PROTOCOL,
    axiomSourcePin: AXIOM_SOURCE_PIN,
    runtime: 'deterministic-foundation-only' as const,
    execution: 'none' as const,
    productionAuthorized: false as const,
    learnedChatToGraph: false as const,
    wasmWebGpuBundle: false as const,
    evidenceFrontier: {
      enabled: evidenceFrontierEnabled(),
      pins,
    },
    frontierOptimizer: {
      schema: DOJO_FRONTIER_SCHEMA,
      limits: FRONTIER_LIMITS,
      execution: 'none' as const,
    },
    instanceDescriptor: {
      schema: SITE_DOJO_INSTANCE_SCHEMA,
      instanceState: 'descriptor-only' as const,
      runtime: 'unqualified' as const,
      isolation: 'unverified' as const,
      execution: 'none' as const,
    },
    imageExperiment: {
      enabled: diffusionImageMakerEnabled(),
      weightsVerified,
      weightsSha256: AXIOM_DIFFUSION_WEIGHTS_SHA256,
      scope: IMAGE_EXPERIMENT_SCOPE,
      photorealistic: false as const,
    },
    ownerLocalLedger: {
      available: false as const,
      scope: 'offline-cli-qualification-only' as const,
    },
  }
}

export type AxiomFoundationStatus = ReturnType<typeof axiomFoundationStatus>

const frontierAllowedKeys = new Set(['nodes', 'budgetMs', 'acceptedCheckedIds'])

export function createAxiomFoundationRouter() {
  const router = express.Router()

  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  router.get('/status', (_req, res) => {
    res.json(axiomFoundationStatus())
  })

  router.post('/frontier', (req, res) => {
    if (!req.is('application/json')) {
      res.status(415).json({ error: 'JSON request required.', execution: 'none', productionAuthorized: false })
      return
    }
    express.json({ limit: '32kb', strict: true })(req, res, (err?: unknown) => {
      if (err || !req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        res.status(400).json({ error: 'Invalid frontier request body.', execution: 'none', productionAuthorized: false })
        return
      }
      const body = req.body as Record<string, unknown>
      if (Object.keys(body).some(k => !frontierAllowedKeys.has(k))) {
        res.status(400).json({ error: 'Unexpected frontier field.', execution: 'none', productionAuthorized: false })
        return
      }
      try {
        const plan = selectOptimalFrontierOrder(
          body.nodes as FrontierNode[],
          body.budgetMs === undefined ? 60000 : (body.budgetMs as number),
          body.acceptedCheckedIds === undefined ? [] : (body.acceptedCheckedIds as string[]),
        )
        res.json(plan)
      } catch (e) {
        res.status(400).json({
          error: e instanceof Error ? e.message : 'Invalid dependency graph.',
          execution: 'none',
          productionAuthorized: false,
        })
      }
    })
  })

  router.post('/instance-descriptor', (req, res) => {
    if (!req.is('application/json')) {
      res.status(415).json({ error: 'JSON request required.', execution: 'none', productionAuthorized: false })
      return
    }
    express.json({ limit: '4kb', strict: true })(req, res, async (err?: unknown) => {
      if (err || !req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        res.status(400).json({ error: 'Invalid instance descriptor request.', execution: 'none', productionAuthorized: false })
        return
      }
      try {
        const descriptor = await createSiteDojoInstanceDescriptor(req.body)
        res.json(descriptor)
      } catch (e) {
        res.status(400).json({
          error: e instanceof Error ? e.message : 'Exact immutable scoped references required.',
          execution: 'none',
          productionAuthorized: false,
        })
      }
    })
  })

  router.use((_req, res) => {
    res.status(404).json({ error: 'Unknown Axiom foundation route.', productionAuthorized: false })
  })

  return router
}
