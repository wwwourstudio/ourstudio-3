import assert from 'node:assert/strict'
import {test} from 'node:test'
import {original,documentFor} from '../src/builderData'
import {deriveBrandKit,brandKitRevision} from '../src/brandKit'
import {applyPaletteToSite,BRAND_PALETTES,BRAND_KIT_RECIPE} from '../src/branding'
import {buildDependencyMap,fixDependencyNode} from '../src/dependencyMap'
import {responsiveKey,validResponsiveEvidence,RESPONSIVE_WIDTHS} from '../src/responsiveVerification'
import {encodePlanInputWithBinding,questionsFor} from '../src/plannerContract'
import {runAdvisoryPlan} from '../src/server/advisoryPlanner'
import {createLocalBuildPlan,compileLocalMultiPageGraph} from '../src/graphSiteCompiler'
async function clinic(){
 const binding=await encodePlanInputWithBinding({intent:'new-site',phase:'review',prompt:'doctor website',answeredAssumptions:questionsFor('clinic').map((q,i)=>({question:q.question,answer:['Example Clinic','Owner-approved services','Public contact example.invalid','Clean blue and white'][i]}))});assert(binding)
 const plan=runAdvisoryPlan(binding.input);assert(plan.stage==='planning-complete')
 const p=await createLocalBuildPlan('proj-brandkit-test',0,plan.evidence,binding)
 return (await compileLocalMultiPageGraph(p,{projectId:p.projectId,baseVersion:0,planSeal:p.seal,explicit:true})).site
}
test('actual legacy example identifies demo logo; approved clinic reuses recipe and exact owner wordmark, no invented logo',async()=>{
 const old=deriveBrandKit(original),site=await clinic(),kit=deriveBrandKit(site)
 assert.equal(old.recipe,BRAND_KIT_RECIPE);assert.equal(kit.recipe,old.recipe)
 assert.equal(old.logo.kind,'legacy-demo')
 assert.equal(kit.logo.kind,'wordmark');assert.equal(kit.logo.label,'Example Clinic');assert.equal(kit.state,'declared-only')
 assert.equal(kit.tokens.colors.accent,site.accent);assert.equal(kit.tokens.displayWeight,'800');assert.equal(kit.tokens.btnRadius,'8px')
 assert(documentFor(site,[]).includes('--brand-btn-radius:8px'))
 assert(buildDependencyMap(original).nodeMap['leaf-brand-kit'].issues.some(x=>x.code==='BRAND_KIT_INPUT'))
 assert.equal(buildDependencyMap(site).nodeMap['leaf-brand-kit'].issues.length,0)
 assert.notEqual(await brandKitRevision(site),await brandKitRevision(original))
})
test('global approved palette changes shared tokens only and invalidates exact responsive evidence; explicitly differing element styles and copy remain unchanged',async()=>{
 const site=await clinic();site.styles['about-body']={color:'#aabbcc',padding:'24px'}
 const oldKey=responsiveKey(site),evidence={key:oldKey,state:'verified' as const,screens:site.pages!.flatMap(page=>RESPONSIVE_WIDTHS.map(width=>({width,page:page.id,issues:[]})))}
 assert(validResponsiveEvidence(site,evidence))
 const newSite=applyPaletteToSite(site,BRAND_PALETTES.find(p=>p.id==='warm-stone')!)
 assert.notEqual(await brandKitRevision(newSite),await brandKitRevision(site))
 assert.equal(newSite.styles.main.backgroundColor,newSite.styles.body.backgroundColor)
 assert.equal(newSite.styles['section-about'].color,newSite.styles.body.color);assert.equal(newSite.styles['section-contact'].color,newSite.styles.body.color)
 assert.deepEqual(newSite.styles['about-body'],site.styles['about-body']);assert.deepEqual(newSite.textOverrides,site.textOverrides)
 assert(!validResponsiveEvidence(newSite,evidence));assert.equal(deriveBrandKit(newSite).recipe,BRAND_KIT_RECIPE)
 // New color pair is not automatically green if the inherited hero foreground no longer contrasts.
 assert(!deriveBrandKit(newSite).contrast.some(x=>x.status==='low'))
 const badContrast={...newSite,styles:{...newSite.styles,'section-hero':{...newSite.styles['section-hero'],color:newSite.styles['section-hero'].backgroundColor}}};assert(deriveBrandKit(badContrast).contrast.some(x=>x.status==='low'))
 const broken={...site,accent:'not-a-color',logo:null,textOverrides:{...site.textOverrides,brand:''}}
 const leaf=buildDependencyMap(broken).nodeMap['leaf-brand-kit'];assert.equal(leaf.status,'error');assert.deepEqual(fixDependencyNode(broken,leaf).site,broken)
})
