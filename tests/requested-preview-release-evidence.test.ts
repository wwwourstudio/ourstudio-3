import assert from 'node:assert/strict'
import {test} from 'node:test'
import {composeInitialPreviewPair} from '../src/initialPreviewGraph'
import {verifyInitialPreviewPair,verifySavedPreviewPair} from '../src/initialPreviewVerifier'
import {buildDependencyMap,fixDependencyNode} from '../src/dependencyMap'
import {generalPlanForSiteWithResponsiveEvidence as generalPlanForSite} from '../src/generalDojoSiteEvidence'
import {compileGeneralDojo,GENERAL_CAPABILITIES,type GeneralDojoEvidence} from '../src/generalDojoGraph'
import {responsiveKey,RESPONSIVE_WIDTHS,type ResponsiveEvidence} from '../src/responsiveVerification'
const prompt='Build a contemporary architectural photography studio called Lumen & Form. Create Home, Gallery, Portfolio, Services, About page and Contact page.'
test('distinct requested pages render, legacy choices remain replayable, and exact missing route repairs preserve owner warnings',()=>{
 const pair=composeInitialPreviewPair(prompt)!
 assert(verifyInitialPreviewPair(prompt,pair))
 assert.deepEqual(pair.a.site.pages?.map(p=>p.id),['home','gallery','about','contact','portfolio','services'])
 const old=composeInitialPreviewPair(prompt,false,false)!
 assert(verifySavedPreviewPair(prompt,old.a.site,old.b.site))
 let site=old.a.site
 for(const id of ['leaf-dojo-feature--portfolio--page--portfolio','leaf-dojo-feature--services--page--services']){
   assert(buildDependencyMap(site).nodeMap[id].issues.some(i=>i.code==='DOJO_PAGE_MISSING'))
   const candidate=fixDependencyNode(site,buildDependencyMap(site).nodeMap[id])
   assert(candidate)
   site=candidate.site
   assert.deepEqual(buildDependencyMap(site).nodeMap[id].issues.map(i=>i.code),['DOJO_DECLARED'])
 }
 assert.deepEqual(site.pages?.map(p=>p.id),pair.a.site.pages?.map(p=>p.id))
 assert(Object.values(buildDependencyMap(site).nodeMap).some(n=>n.issues.some(i=>i.code==='OWNER_SERVICE_PENDING')))
})
test('exact all-page geometry receipt resolves responsive requirement but never authorizes release',()=>{
 const site=composeInitialPreviewPair(prompt)!.a.site
 // Deliberately synthetic unit fixture; browser integration measures actual geometry.
 const evidence:ResponsiveEvidence={key:responsiveKey(site),state:'verified',screens:site.pages!.flatMap(p=>RESPONSIVE_WIDTHS.map(width=>({page:p.id,width,issues:[]})))}
 assert.equal(generalPlanForSite(site,evidence)?.nodes.find(n=>n.id==='responsive')?.state,'verified')
 assert.deepEqual(buildDependencyMap(site,undefined,evidence).nodeMap['leaf-dojo-responsive'].issues,[])
 assert.equal(generalPlanForSite(site,{...evidence,key:'stale'})?.nodes.find(n=>n.id==='responsive')?.state,'unqualified')
 assert.equal(generalPlanForSite(site,{...evidence,screens:evidence.screens.slice(1)})?.nodes.find(n=>n.id==='responsive')?.state,'unqualified')
 assert.equal(generalPlanForSite(site,evidence)?.releaseReady,false)
 assert(buildDependencyMap(site,undefined,evidence).nodeMap['leaf-dojo-release'].issues.some(i=>i.code==='DOJO_RELEASE_BLOCKED'))
})
test('pure release planner requires all independent receipts, owner approval and matching compiled revision',()=>{
 const scope={kind:'website' as const,requested:['services'],installed:[],reviewIntent:false}
 const nodes=compileGeneralDojo(scope).nodes
 const receipts=nodes.filter(n=>n.id!=='release').map(n=>n.id)
 const proof:GeneralDojoEvidence['release']={authority:'server',phase:'compiled',ownerApproved:true,revisionDigest:'a'.repeat(64),expectedRevisionDigest:'a'.repeat(64),artifactDigest:'b'.repeat(64),provenanceDigest:'c'.repeat(64)}
 assert.equal(compileGeneralDojo(scope,GENERAL_CAPABILITIES,{verifiedRequirements:receipts}).releaseReady,false)
 assert.equal(compileGeneralDojo(scope,GENERAL_CAPABILITIES,{verifiedRequirements:receipts.slice(1),release:proof}).releaseReady,false)
 assert.equal(compileGeneralDojo(scope,GENERAL_CAPABILITIES,{verifiedRequirements:receipts,release:{...proof,expectedRevisionDigest:'d'.repeat(64)}}).releaseReady,false)
 assert.equal(compileGeneralDojo(scope,GENERAL_CAPABILITIES,{verifiedRequirements:receipts,release:proof}).releaseReady,true)
 assert.equal(compileGeneralDojo({...scope,reviewIntent:true},GENERAL_CAPABILITIES,{verifiedRequirements:receipts,release:proof}).releaseReady,false)
})
