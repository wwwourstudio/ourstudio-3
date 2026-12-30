import assert from 'node:assert/strict'
import {test} from 'node:test'
import {encodePlanInputWithBinding,questionsFor} from '../src/plannerContract.ts'
import {runAdvisoryPlan} from '../src/server/advisoryPlanner.ts'
import {createLocalBuildPlan,compileLocalMultiPageGraph as compileApprovedGraph,repairLocalMultiPageGraphLeaf as repairApprovedGraphLeaf,describePlannedGraph} from '../src/graphSiteCompiler.ts'
import {buildDependencyMap,autoCompileSite} from '../src/dependencyMap.ts'
import {documentFor,normalizeSite} from '../src/builderData.ts'
const prompts={clinic:'doctor website',service:'service business website',catalog:'product catalog website'}
const brands=['Clean blue and white','Minimal black and white','Warm neutral','You decide the creative direction']
const values=(i,b)=>['Example business '+i,'Owner supplied offering '+i,'Public contact '+i,b]
async function planFor(project,category,vals,version=0){
 const q=questionsFor(category),binding=await encodePlanInputWithBinding({intent:'new-site',phase:'review',prompt:prompts[category],answeredAssumptions:q.map((x,i)=>({question:x.question,answer:vals[i]}))})
 assert(binding);const r=runAdvisoryPlan(binding.input);assert.equal(r.stage,'planning-complete')
 return createLocalBuildPlan(project,version,r.evidence,binding)
}
const approval=p=>({projectId:p.projectId,baseVersion:p.baseVersion,planSeal:p.seal,explicit:true})
test('fresh actual clinic/service/catalog plans compile exact owner facts and checked visible leaf graph, with no fake media or functional endpoints',async()=>{
 for(let i=0;i<48;i++){
   const category=['clinic','service','catalog'][i%3],v=values(i,brands[i%4]),p=await planFor('proj-fresh-'+i,category,v)
   const result=await compileApprovedGraph(p,approval(p))
   assert.deepEqual(result.site.pages.map(p=>p.id),['home',category==='catalog'?'products':'services','contact']);assert.deepEqual(result.site.pages.map(p=>p.sections),[['hero'],['about'],['contact']]);assert.equal(result.site.textOverrides['contact-body'],v[2]);assert.equal(result.site.linkOverrides['header-cta'],'page:contact');
   assert.equal(result.metrics.recipes,8);assert.equal(result.site.title,v[0]);assert.equal(result.site.textOverrides['about-body'],v[1]);assert.equal(result.site.textOverrides['footer-tagline'],v[2])
   assert.equal(result.site.modules.length,0);assert.equal(normalizeSite(result.site).pricing.length,0);assert.equal(normalizeSite(result.site).faq.length,0);assert.equal(normalizeSite(result.site).testimonials.length,0)
   const m=buildDependencyMap(result.site);assert.equal(m.errorCount,1);assert.equal(m.warningCount,0);assert(m.nodeMap["leaf-responsive-layout"].issues.length);assert(!Object.values(m.nodeMap).some(n=>n.elementId==='hero-img'))
   const html=documentFor(result.site,['DEMO-ALPINE-IMAGE'],{exportMultiPage:true});assert(html.includes(v[0]));assert(html.includes(v[1]));assert(html.includes(v[2]));assert.match(html,/data-page-link="contact"[^>]*>Contact<\/a>/);assert.match(html,/data-page-link="(?:products|services)"[^>]*>(?:Products|Services)<\/a>/)
   for(const unsafe of ['DEMO-ALPINE-IMAGE','Northline','Go where you','Find a trip','Mountain peaks','Small groups. Wild places.','<form','data-el="hero-img"'])assert(!html.includes(unsafe),unsafe)
 }
})
test('same graph replay and exact changed owner leaf invalidation; corrupted receipt rejected; project scope isolated',async()=>{
 const v=values(7,brands[0]),p=await planFor('proj-cache-example','clinic',v),a=await compileApprovedGraph(p,approval(p))
 const again=await compileApprovedGraph(p,approval(p),a.receipt);assert.equal(again.metrics.recipes,0);assert.equal(again.metrics.reused,8);assert.deepEqual(again.site,a.site)
 const changed=[...v];changed[1]='Explicit new offering'
 const n=await planFor(p.projectId,'clinic',changed,1),edit=await compileApprovedGraph(n,approval(n),a.receipt),cold=await compileApprovedGraph(n,approval(n))
 assert.deepEqual(edit.site,cold.site);assert.equal(edit.metrics.recipes,3);assert.equal(edit.metrics.reused,5)
 const tampered=structuredClone(a.receipt);tampered.rows.find(x=>x.id==='offer').output.value='invented data'
 const recovered=await compileApprovedGraph(p,approval(p),tampered);assert.equal(recovered.metrics.recipes,1);assert.equal(recovered.metrics.invalidated,1);assert.equal(recovered.metrics.reused,7);assert.deepEqual(recovered.site,a.site)
 const foreign=await planFor('proj-foreign-example','clinic',v);assert.equal((await compileApprovedGraph(foreign,approval(foreign),a.receipt)).metrics.recipes,8)
})
test('stale revision, wrong project, no approval, edited plan, mismatched raw/reference, unsupported style and required unknown fail closed',async()=>{
 const p=await planFor('proj-stale-example','clinic',values(5,brands[0]))
 for(const bad of [{...approval(p),baseVersion:2},{...approval(p),projectId:'proj-other-example'},{...approval(p),explicit:false},{...approval(p),planSeal:'a'.repeat(64)}])await assert.rejects(()=>compileApprovedGraph(p,bad))
 const forged=structuredClone(p);forged.binding.answers[0].value='unapproved';await assert.rejects(()=>compileApprovedGraph(forged,approval(forged)))
 const q=questionsFor('clinic'),v=values(5,'Ambiguous custom style')
 const binding=await encodePlanInputWithBinding({intent:'new-site',phase:'review',prompt:'doctor website',answeredAssumptions:q.map((x,i)=>({question:x.question,answer:v[i]}))})
 assert.equal(binding.input.answers.length,3);assert.equal(runAdvisoryPlan(binding.input).stage,'clarify')
 const malformed=structuredClone(p.binding);malformed.answers[0].salt='a'.repeat(32)
 await assert.rejects(()=>createLocalBuildPlan(p.projectId,0,{method:'ourstudio.axiom.advisory-plan.v1',receiptDigest:p.evidenceDigest,stages:[{id:'scope',status:'complete'},{id:'required-inputs',status:'complete'},{id:'advisory-frontier',status:'complete'},{id:'generation',status:'unavailable'}]},malformed))
})
test('only exact missing approved leaf repaired, unaffected editable site preserved; default autofix never invents missing factual copy',async()=>{
 const p=await planFor('proj-repair-example','clinic',values(3,brands[0])),a=await compileApprovedGraph(p,approval(p))
 const damaged={...a.site,textOverrides:{...a.site.textOverrides,'about-body':'','footer-top':'User-edited up link'}}
 assert.equal(buildDependencyMap(damaged).errorCount,2)
 assert.equal(autoCompileSite(damaged).site.textOverrides['about-body'],'')
 const repaired=await repairApprovedGraphLeaf(damaged,p,approval(p),'about-body',a.receipt)
 assert.equal(repaired.site.textOverrides['about-body'],a.site.textOverrides['about-body'])
 assert.equal(repaired.site.textOverrides['footer-top'],'User-edited up link')
 assert.deepEqual(repaired.site,{...damaged,textOverrides:{...damaged.textOverrides,'about-body':a.site.textOverrides['about-body']}})
 assert.equal(repaired.metrics.recipes,0);assert.equal(buildDependencyMap(repaired.site).errorCount,1);assert(buildDependencyMap(repaired.site).nodeMap["leaf-responsive-layout"].issues.length)
 await assert.rejects(()=>repairApprovedGraphLeaf(repaired.site,p,approval(p),'about-body',a.receipt))
})

test('planning map projects exact scope and verified topology only; real progress follows actual leaf checks',async()=>{
 const p=await planFor('proj-display-example','clinic',values(9,brands[0]))
 const nodes=await describePlannedGraph(p,p.projectId,0);assert.equal(nodes.length,8);assert.equal(nodes.reduce((n,x)=>n+x.deps.length,0),9)
 assert(!JSON.stringify(nodes).includes('Example business'));await assert.rejects(()=>describePlannedGraph(p,p.projectId,1))
 const forged=structuredClone(p);forged.binding.answers[0].value='forged';await assert.rejects(()=>describePlannedGraph(forged,p.projectId,0))
 const progress=[];const a=await compileApprovedGraph(p,approval(p),undefined,event=>progress.push(event))
 assert.equal(progress.length,16);for(let i=0;i<8;i++){assert.deepEqual(progress.slice(i*2,i*2+2),[{id:nodes[i].id,phase:'checking'},{id:nodes[i].id,phase:'checked'}]);assert.equal(a.receipt.rows[i].id,nodes[i].id)}
})
