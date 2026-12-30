import assert from 'node:assert/strict'
import test from 'node:test'
import {original,normalizeSite,documentFor,assets} from '../src/builderData'
import {demoSkillRequest,retainSkillReceipt,SOURCE_PINS} from '../src/neoSkillRegistry'
import {executeSkill} from '../src/neoSkillKernels'
import {composeNeoTechnique,renderNeoTechnique,validNeoTechnique} from '../src/neoTechnique'
import {normalizeTutorialReference,verifyTutorialReference} from '../src/neoTutorialReference'
import {createSkillStudyQueue,retainTutorialReference,tutorialStudyGraph,saveSkillStudyQueue,loadSkillStudyQueue} from '../src/neoSkillStudyQueue'
import {requestedHeroTraceInBrief} from '../src/neoTechniqueClient'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
test('pinned original kernels exactly match source files',()=>{
 const files={'ghost-trails':'ghost-engine','pixel-transition':'pixel-mechanics','cursor-trail':'cursor-field','square-lens':'square-mechanics'} as const
 for(const [id,file] of Object.entries(files))assert.equal(createHash('sha256').update(readFileSync('kits/axiom-site-dojo-scoped-companion-v1/study-fixture/'+file+'.mjs')).digest('hex'),SOURCE_PINS[id as keyof typeof SOURCE_PINS])
})
test('reference identity retained once, rights pending and no executable tutorial claim',async()=>{
 const scope='a'.repeat(64),raw='https://tympanus.net/codrops/example/'
 const note=await normalizeTutorialReference(raw);assert(await verifyTutorialReference(raw,note));assert(!await verifyTutorialReference(raw,{...note,rights:'verified'}))
 let q=await createSkillStudyQueue(scope);q=await retainTutorialReference(q,note);q=await retainTutorialReference(q,note)
 const job=q.jobs.find(j=>j.reference===raw)!;assert.equal(q.jobs.filter(j=>j.reference===raw).length,1);assert.equal(job.state,'reference-only');assert.equal(tutorialStudyGraph(job).at(-1)?.state,'pending')
 const storage={value:'',getItem(){return this.value},setItem(_k:string,v:string){this.value=v}};saveSkillStudyQueue(q,storage);assert.equal((await loadSkillStudyQueue(scope,storage)).jobs.find(j=>j.reference===raw)?.referenceReceipt?.rights,'unverified')
})
test('actual numeric output renders only scoped page, tampered receipt or geometry rejected',async()=>{
 const r=demoSkillRequest('ghost-trails'),result=executeSkill(r),receipt=await retainSkillReceipt('a'.repeat(64),'example',r,result),site=normalizeSite(original)
 const candidate=await composeNeoTechnique(site,'home',receipt,result);assert(validNeoTechnique(candidate.neoTechnique));assert.equal(renderNeoTechnique(candidate,'home').match(/<circle /g)?.length,120);assert.equal(renderNeoTechnique(candidate,'story'),'')
 assert(!validNeoTechnique({...candidate.neoTechnique,result:{}}))
 await assert.rejects(composeNeoTechnique(site,'home',{...receipt,sourcePin:'a'.repeat(64)},result))
 const before=documentFor(site,assets),after=documentFor(candidate,assets);assert.equal(after.replace(renderNeoTechnique(candidate,'home'),''),before)
 assert(requestedHeroTraceInBrief('Build a site with ghost trails'));assert(!requestedHeroTraceInBrief('Build with ghost trails but no ghost trails'))
})
