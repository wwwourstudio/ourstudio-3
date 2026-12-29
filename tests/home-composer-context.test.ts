import test from 'node:test'
import assert from 'node:assert/strict'
import { createBlankProject,createDefaultProject } from '../src/projectStorage'
import { original } from '../src/builderData'
import { attachModuleToSite,createDefaultModule } from '../src/modules'
import { homeSuggestions, validateHomeAttachment, HOME_MEDIA_LIMIT, answerHomeContext, homePlaceholderPhrases, homeRevisionKey } from '../src/homeComposerContext'

test('local attachment admission only permits bounded supported image/video types',()=>{
  assert.equal(validateHomeAttachment({name:'photo.png',type:'image/png',size:10}),null)
  assert.equal(validateHomeAttachment({name:'clip.mp4',type:'video/mp4',size:20}),null)
  for(const x of [{name:'r.svg',type:'image/svg+xml',size:20},{name:'r.pdf',type:'application/pdf',size:20},{name:'r.png',type:'image/png',size:0},{name:'r.png',type:'image/png',size:HOME_MEDIA_LIMIT+1}])assert(validateHomeAttachment(x))
})
test('suggestions are selected-revision-specific and respect required inputs and blocked actions',()=>{
  assert.deepEqual(homeSuggestions().map(s=>s.label),['Business site','Online store','Photography site','App','Booking site','Editorial site'])
  assert(homeSuggestions().every(s=>s.kind==='prompt'&&s.prompt.length>0))
  const pending=createBlankProject('Synthetic')
  assert.equal(homeSuggestions(pending)[0].kind,'resume')
  pending.messages=[{prompt:'start',reply:'ask',clarifyingQuestions:[{question:'name?',options:[]}]}]
  assert.equal(homeSuggestions(pending)[0].label,'Answer required details')
  assert(homeSuggestions(pending).length>=4);assert.equal(homeSuggestions(pending).at(-1)?.label,'Capabilities')
  const store=createDefaultProject('Shop',attachModuleToSite(structuredClone(original),createDefaultModule('store')))
  const booking=createDefaultProject('Booking',attachModuleToSite(structuredClone(original),createDefaultModule('booking')))
  assert(homeSuggestions(store).some(s=>s.label==='Review store preview'))
  assert(!homeSuggestions(booking).some(s=>s.label==='Review store preview'))
  assert(homeSuggestions(booking).some(s=>s.label==='Review booking preview'))
  booking.messages=[{prompt:'edit',reply:'stopped',todo:{steps:[],thoughts:[],durationMs:0,failed:true}}]
  assert.equal(homeSuggestions(booking)[0].label,'Review the last blocked change')
  for(const project of [store,booking]){const options=homeSuggestions(project);assert(options.length>=4&&options.length<=6);assert.equal(options.at(-1)?.label,'Capabilities');assert.equal(new Set(options.map(item=>item.label)).size,options.length)}
})

test('bounded context answers use exact selected history, distinguish unknown release evidence and refuse free-form interpretation',()=>{
 const p=createDefaultProject('Store',attachModuleToSite(structuredClone(original),createDefaultModule('store')))
 p.messages=[{prompt:'Alpha request',reply:'Alpha result'}]
 assert.match(answerHomeContext(p,'Show recent changes')??'',/Alpha request — Alpha result/)
 assert.match(answerHomeContext(p,'What needs verification?')??'',/Store preview is not connected/)
 assert.equal(answerHomeContext(p,'Build a whole new site'),null)
 assert.match(answerHomeContext(p,'Review current capabilities')??'',/Recorded capability modules:/)
 assert.match(answerHomeContext(p,'Review current capabilities')??'',/Unresolved requirements:/)
 const pending=createBlankProject()
 pending.messages=[{prompt:'start',reply:'ask',clarifyingQuestions:[{question:'Exact name?',options:[]}]}]
 assert.match(answerHomeContext(pending,'What needs verification?')??'',/Exact name/)
 assert.match(answerHomeContext(pending,'Review current capabilities')??'',/still in planning/)
})

test('idle prompt phrases derive only from current structured site types, not private labels or history',()=>{
 const p=createDefaultProject('Private client ABC',attachModuleToSite(structuredClone(original),createDefaultModule('booking')))
 p.messages=[{prompt:'Private name',reply:'Private note'}]
 assert.deepEqual(homePlaceholderPhrases(homeSuggestions()),['Build a business website','Build an online store','Create a photography site','Make a new app','Build a booking site','Build an editorial site'])
 assert.equal(homePlaceholderPhrases(homeSuggestions(p))[0],'Review booking preview')
 assert(!JSON.stringify(homePlaceholderPhrases(homeSuggestions(p))).includes('Private'))
 const key=homeRevisionKey(p);p.versions[0]={...p.versions[0],site:{...p.versions[0].site,title:'New revision'}};assert.notEqual(homeRevisionKey(p),key)
 const normal=createDefaultProject('Normal',structuredClone(original));assert(homeSuggestions(normal).length>=4);assert(!homeSuggestions(normal).some(s=>s.label==='Open the current draft'));assert(!homeSuggestions(normal).some(s=>s.label==='Review booking preview'))
})
