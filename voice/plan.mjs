// The transcript stays in the local adapter. Only opaque references and
// public field identifiers enter the existing Axiom advisory planner.
import {detectCategory,questionsFor,encodePlanInputWithBinding,BRAND_CHOICES} from '../src/plannerContract.ts'
import {runAdvisoryPlan} from '../src/server/advisoryPlanner.ts'

async function respond(turns){
  const ask='I can plan a clinic, service business, or product catalog website. Which kind would you like?'
  const aliases=new Map([['clinic','doctor website'],['doctor','doctor website'],['service business','service website'],['catalog','catalog website'],['product catalog','catalog website']])
  let prompt='', answeredAssumptions=[], reply=ask
  for(const text of turns){
    const words=text.trim().replace(/[.!?]+$/,'').toLowerCase()
    if(['cancel','reset','start over'].includes(words)){prompt='';answeredAssumptions=[];reply=ask;continue}
    if(!prompt){
      const candidate=aliases.get(words)??text
      if(detectCategory(candidate)==='unspecified')continue
      prompt=candidate
    }else{
      const question=questionsFor(detectCategory(prompt))[answeredAssumptions.length].question
      const answer=answeredAssumptions.length===3?BRAND_CHOICES.find(x=>x.toLowerCase()===words)??'':text
      answeredAssumptions.push({question,answer})
    }
    const binding=await encodePlanInputWithBinding({intent:'new-site',phase:'review',prompt,answeredAssumptions})
    if(!binding)throw Error()
    if(binding.answers.length!==answeredAssumptions.length)answeredAssumptions.pop()
    const result=runAdvisoryPlan(binding.input)
    if(result.stage==='planning-complete'){
      reply='The draft plan is ready for review. Nothing was built or published. Review your public details in the editor before building.'
      prompt='';answeredAssumptions=[]
    }else{
      const q=result.questions[0]
      reply=q.question.split(': ').at(-1)+(q.options.length?' Choose '+q.options.join(', or ')+'.':'')
    }
  }
  return reply
}
let input=''
process.stdin.setEncoding('utf8')
for await (const part of process.stdin){
  input+=part
  if(input.length>32768)process.exit(1)
}
try{
  const turns=JSON.parse(input)
  if(!Array.isArray(turns)||turns.length>24||turns.some(t=>typeof t!=='string'||t.length>1000))throw Error()
  process.stdout.write(await respond(turns))
}catch{process.exitCode=1}
