// Axiom source-pinned, typed, advisory-only local website plan. No external inference or real site mutation.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {AXIOM_PLAN_BLOB,TEMPLATE_SHA,PLAN_PROTOCOL,questionsFor,type PlanInput,type AdvisoryResponse,type Field,type PlannerStage} from '../plannerContract.ts'
const expected=['identity','offer','contact','brand'] as Field[]
const sha=(x:string|Buffer)=>createHash('sha256').update(x).digest('hex')
let templates: any=null, pinnedPlan: typeof import('./axiom/plan.mjs').plan | null=null
try {
 const planBytes=readFileSync(new URL('./axiom/plan.mjs',import.meta.url))
 const templateBytes=readFileSync(new URL('./axiom/saved-templates.json',import.meta.url))
 const validPins=createHash('sha1').update('blob '+planBytes.length+'\0').update(planBytes).digest('hex')===AXIOM_PLAN_BLOB&&sha(templateBytes)===TEMPLATE_SHA
 if(validPins){templates=JSON.parse(templateBytes.toString('utf8'));pinnedPlan=(await import('./axiom/plan.mjs')).plan}
}catch{templates=null;pinnedPlan=null}
export function advisoryPlannerEnabled(){return process.env.OURSTUDIO_AXIOM_PLAN_ONLY!=='0'&&pinnedPlan!==null&&templates!==null}
const stage=(id:PlannerStage['id'],status:PlannerStage['status']):PlannerStage=>({id,status})
const digest=(x:unknown)=>sha(JSON.stringify(x))
export function runAdvisoryPlan(q:PlanInput):AdvisoryResponse {
 if(!advisoryPlannerEnabled()||!pinnedPlan)throw Error('advisory planner disabled')
 if(q.category==='unspecified')return {stage:'clarify',reply:'Choose the kind of public website you want to plan. I will not infer missing facts.',questions:questionsFor(q.category),evidence:{method:PLAN_PROTOCOL,receiptDigest:digest(['category-question',PLAN_PROTOCOL]),stages:[stage('scope','waiting'),stage('required-inputs','pending'),stage('advisory-frontier','pending'),stage('generation','unavailable')]}}
 const template=q.category==='catalog'?templates.catalog:templates.service
 const admitted=new Set(q.answers.map(a=>a.field))
 const graph=template.nodes.map((n:{id:string,kind:string,goal:string,deps:string[],required:Field[]})=>({id:n.id,kind:n.kind,goal:n.goal,deps:n.deps,required:n.required,accepted:n.required.filter(f=>admitted.has(f)),facts:[],state:'pending',estimatedMs:1000,kernel:null}))
 const result=pinnedPlan({kind:'website_plan',scope:'offline-synthetic',invited:true,remainingMs:8000,remainingInstances:8,nodes:graph,notes:[],kernels:[]})
 if(result.status!=='proposed'||result.execution!=='none'||!result.frontier)throw Error('pinned planner did not return typed frontier')
 const missing=expected.filter(f=>!admitted.has(f))
 const advisedMissing=result.frontier.proposals.flatMap((p:any)=>p.action==='clarify'?p.missing:[])
 if(missing.length!==advisedMissing.length||missing.some(f=>!advisedMissing.includes(f)))throw Error('assumption gate mismatch')
 const receiptDigest=digest({method:PLAN_PROTOCOL,templateDigest:template.templateDigest,category:q.category,answers:q.answers,result})
 if(missing.length)return {stage:'clarify',reply:'Before I prepare a proposal, please provide these required public business details. No patient records or private data.',questions:questionsFor(q.category,missing),evidence:{method:PLAN_PROTOCOL,receiptDigest,stages:[stage('scope','complete'),stage('required-inputs','waiting'),stage('advisory-frontier','pending'),stage('generation','unavailable')]}}
 if(result.frontier.proposals.some((p:any)=>p.action!=='assign'))throw Error('unexpected frontier disposition')
 const type=q.category==='clinic'?'doctor/clinic':q.category==='catalog'?'product catalog':'service-business'
 return {stage:'planning-complete',reply:'Advisory '+type+' website plan is ready. Your explicit answers cover the required public identity, offering, contact and brand inputs. Proposed scope: shared brand styling, a header, public '+(q.category==='catalog'?'product catalog':'service information')+', and contact/footer. No website has been generated yet. Review and explicitly approve the bounded local text-only draft compiler if available; all general AI generation, transactions and publication remain unqualified. This planner does not verify the truth of business facts or collect patient data.',evidence:{method:PLAN_PROTOCOL,receiptDigest,stages:[stage('scope','complete'),stage('required-inputs','complete'),stage('advisory-frontier','complete'),stage('generation','unavailable')]}}
}
