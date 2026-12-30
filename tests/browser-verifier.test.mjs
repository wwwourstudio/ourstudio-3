import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {browserVerifier} from '../scripts/browser-verifier.mjs'
import {verifyWebsiteAction} from '../src/browserVerifier.mjs'
import {encodePlanInputWithBinding,questionsFor} from '../src/plannerContract.ts'
import {runAdvisoryPlan} from '../src/server/advisoryPlanner.ts'
import {createLocalBuildPlan,compileLocalMultiPageGraph as compileApprovedGraph,repairLocalMultiPageGraphLeaf as repairApprovedGraphLeaf} from '../src/graphSiteCompiler.ts'

test('browser verification follows the independent staging verifier',()=>{
  assert.equal(browserVerifier,readFileSync('src/browserVerifier.mjs','utf8'))
})
for(const [category,prompt] of Object.entries({catalog:'catalog website',service:'service website',clinic:'doctor website'})){
  test(category+' approval, build, scoped repair, unrelated changes and refusal',async()=>{
    const answers=['Synthetic site','Example offering','Example contact','Warm neutral']
    const binding=await encodePlanInputWithBinding({intent:'new-site',phase:'review',prompt,
      answeredAssumptions:questionsFor(category).map(({question},i)=>({question,answer:answers[i]}))})
    const plan=await createLocalBuildPlan('proj-local',0,runAdvisoryPlan(binding.input).evidence,binding)
    const approval={projectId:plan.projectId,baseVersion:0,planSeal:plan.seal,explicit:true}
    const action={op:'build',plan,approval,site:null,leaf:null,previous:null}
    const result=await compileApprovedGraph(plan,approval)
    assert.ok(await verifyWebsiteAction(action,result))
    const legacy=structuredClone(result.site)
    legacy.sections=['hero','about'];legacy.heroOrder=['title','cta'];legacy.pages=[{id:'home',name:'Home',slug:'home',sections:['hero','about']}]
    delete legacy.textOverrides['hero-subtitle'];delete legacy.textOverrides['contact-title'];delete legacy.textOverrides['contact-body'];delete legacy.styles['section-contact']
    legacy.linkOverrides={'hero-cta':'#about','header-cta':'#contact'}
    const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
    const previous={...result.receipt,siteDigest:createHash('sha256').update(canonical(legacy)).digest('hex')}
    const legacyDamaged={...legacy,textOverrides:{...legacy.textOverrides,'about-body':''}}
    const repairedLegacy=await repairApprovedGraphLeaf(legacyDamaged,plan,approval,'about-body',previous)
    assert.deepEqual(repairedLegacy.site,legacy);assert.deepEqual(repairedLegacy.receipt,previous)
    assert.ok(await verifyWebsiteAction({...action,op:'repair',site:legacyDamaged,leaf:'about-body',previous},repairedLegacy))
    assert.equal(await verifyWebsiteAction({...action,approval:{...approval,explicit:false}},result),false)
    assert.equal(await verifyWebsiteAction({...action,approval:{...approval,projectId:'proj-other'}},result),false)
    for(const leaf of ['about-body','footer-tagline']){
      const site=structuredClone(result.site)
      site.textOverrides[leaf]=''
      site.textOverrides['footer-top']='Keep'
      const repair={...action,op:'repair',site,leaf,previous:result.receipt}
      const fixed=await repairApprovedGraphLeaf(site,plan,approval,leaf,result.receipt)
      assert.ok(await verifyWebsiteAction(repair,fixed))
      fixed.site.textOverrides['footer-top']='Wrong'
      assert.equal(await verifyWebsiteAction(repair,fixed),false)
    }
  })
}
