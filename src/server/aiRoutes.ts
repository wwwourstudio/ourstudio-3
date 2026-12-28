// Compatibility boundary used by the existing /api/ai routes. No third-party provider fallback.
import express from 'express'
import { dojoStatus, isDojoOperation, unavailableOperation } from '../dojoCapabilities.ts'

export const aiRouter = express.Router()
aiRouter.get('/status', (_req, res) => {
  res.set('Cache-Control', 'no-store').json(dojoStatus())
})
aiRouter.post('*', (req, res) => {
  res.set('Cache-Control', 'no-store')
  if (!isDojoOperation(req.path)) {
    res.status(404).json({ error: 'Unknown Dojo operation.' })
    return
  }
  // Mount before JSON body parsing. No prompts, images, site history or user data are parsed or forwarded.
  res.status(503).json(unavailableOperation(req.path))
})
