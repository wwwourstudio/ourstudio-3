import test from 'node:test'
import assert from 'node:assert/strict'
import type {Message,Site} from '../src/builderData'
import {createBlankProject} from '../src/projectStorage'
import {mobilePlanningPanel} from '../src/mobilePlanningPanel'
const blank=createBlankProject()
const site:Site={...blank.versions[0].site,buildPhase:'local-preview',sourceKind:'axiom.local-preview.v2'}
const question:Message={prompt:'Build a doctor website',reply:'Required details',clarifyAction:{kind:'new-site',originalPrompt:'Build a doctor website'},clarifyingQuestions:[{question:'Business name?',options:[]}]}
const review:Message={prompt:'Answers submitted',reply:'Review exact plan',localBuildPlan:{projectId:blank.id,baseVersion:1} as Message['localBuildPlan']}
const panel=(messages:Message[],s=site,id=blank.id,revision=1)=>mobilePlanningPanel(s,messages,id,revision)
test('new provisional website with required questions or exact pending approval opens the mobile chat dock',()=>{
 assert.equal(panel([],blank.versions[0].site),'chat')
 assert.equal(panel([question]),'chat')
 assert.equal(panel([{...question,clarifyingQuestions:[{...question.clarifyingQuestions![0],answered:'Synthetic Clinic'}]}]),'chat')
 assert.equal(panel([review]),'chat')
})
test('generic drafts stay preview-first; stale, unrelated, submitted or completed plans do not reopen the dock',()=>{
 assert.equal(panel([]),'preview')
 assert.equal(panel([{prompt:'Generic prompt',reply:'Local preview ready'}]),'preview')
 assert.equal(panel([{...question,clarifySubmitted:true}]),'preview')
 assert.equal(panel([{...question,versionIndex:0}]),'preview')
 assert.equal(panel([{...question,clarifyAction:{kind:'add-module',originalPrompt:'Add store'}}]),'preview')
 assert.equal(panel([review],site,'proj-other'),'preview')
 assert.equal(panel([review],site,blank.id,2),'preview')
 const compiled:Site={...site,buildPhase:'compiled',sourceKind:'axiom.local-text-site.v1'}
 assert.equal(panel([review],compiled),'preview')
})
