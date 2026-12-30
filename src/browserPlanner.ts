import { plan } from './server/axiom/plan.mjs?browser'
import templates from './server/axiom/saved-templates.json' with { type: 'json' }
import { PLAN_PROTOCOL, questionsFor, validatePlanInput, type AdvisoryResponse, type Field, type PlanInput } from './plannerContract'

async function digest(value: unknown) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(value)))
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,'0')).join('')
}

// Static Firebase Hosting has no /api/ai/plan. Use the pinned Axiom planner
// on the device with the same minimal input and evidence as the Node adapter.
export async function browserPlan(input: PlanInput): Promise<AdvisoryResponse> {
  if (!validatePlanInput(input)) throw Error('Invalid planning input')
  const method = PLAN_PROTOCOL
  if (input.category === 'unspecified') return {
    stage: 'clarify', reply: 'What kind of website do you want to build?',
    questions: questionsFor(input.category),
    evidence: { method, receiptDigest: await digest(['category-question',method]), stages: [
      {id:'scope',status:'waiting'}, {id:'required-inputs',status:'pending'},
      {id:'advisory-frontier',status:'pending'}, {id:'generation',status:'unavailable'},
    ] },
  }
  const template = input.category === 'catalog' ? templates.catalog : templates.service
  const accepted = new Set<string>(input.answers.map(a => a.field))
  const nodes = template.nodes.map(({id,kind,goal,deps,required}) => ({
    id,kind,goal,deps,required,accepted:required.filter(field => accepted.has(field)),
    facts:[],state:'pending',estimatedMs:1000,kernel:null,
  }))
  const result = plan({kind:'website_plan',scope:'offline-synthetic',invited:true,
    remainingMs:8000,remainingInstances:8,nodes,notes:[],kernels:[]})
  if (result.status !== 'proposed' || result.execution !== 'none' || !result.frontier) throw Error('No valid plan')
  const proposals = result.frontier.proposals
  const expected: Field[] = ['identity','offer','contact','brand']
  const missing = expected.filter(field => !accepted.has(field))
  const requested = proposals.flatMap(p => p.action === 'clarify' ? p.missing : [])
  if (requested.length !== missing.length || missing.some(f => !requested.includes(f)) ||
      (!missing.length && proposals.some(p => p.action !== 'assign'))) throw Error('Plan requirements changed')
  const receiptDigest = await digest({method,templateDigest:template.templateDigest,category:input.category,answers:input.answers,result})
  const evidence: AdvisoryResponse['evidence'] = {method,receiptDigest,stages:[
    {id:'scope',status:'complete'}, {id:'required-inputs',status:missing.length?'waiting':'complete'},
    {id:'advisory-frontier',status:missing.length?'pending':'complete'}, {id:'generation',status:'unavailable'},
  ]}
  return missing.length
    ? {stage:'clarify',reply:'Add the public details you want on your site. Leave out private information.',questions:questionsFor(input.category,missing),evidence}
    : {stage:'planning-complete',reply:'Your plan is ready. Review your answers, then approve the draft to build it on this device.',evidence}
}
