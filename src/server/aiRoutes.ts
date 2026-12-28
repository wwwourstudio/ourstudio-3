// Compatibility boundary used by the existing /api/ai routes. No third-party provider fallback.
import express from 'express'
import { advisoryPlannerEnabled, runAdvisoryPlan } from './advisoryPlanner.ts'
import { validatePlanInput } from '../plannerContract.ts'
import { dojoStatus, isDojoOperation, unavailableOperation } from '../dojoCapabilities.ts'

export const aiRouter = express.Router()
aiRouter.get('/status', (_req, res) => {
  res.set('Cache-Control', 'no-store').json(dojoStatus(advisoryPlannerEnabled()))
})

aiRouter.post('/plan', (req, res, next) => {
  if (!advisoryPlannerEnabled()) return next()
  res.set('Cache-Control', 'no-store')
  if (!req.is('application/json')) { res.status(415).json({status:'blocked',execution:'none'}); return }
  express.json({limit:'4kb',strict:true})(req,res,(err?:unknown)=>{
    if(err||!validatePlanInput(req.body)){res.status(400).json({status:'blocked',execution:'none',productionAuthorized:false});return}
    try{res.json(runAdvisoryPlan(req.body))}catch{res.status(503).json(unavailableOperation('/plan'))}
  })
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
