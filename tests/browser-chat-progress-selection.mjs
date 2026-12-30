import assert from 'node:assert/strict'
import express from 'express'
import {original} from '../src/builderData.ts'
import {createBlankProject} from '../src/projectStorage.ts'
import {encodePlanInputWithBinding,questionsFor} from '../src/plannerContract.ts'
import {runAdvisoryPlan} from '../src/server/advisoryPlanner.ts'
import {createLocalBuildPlan} from '../src/graphSiteCompiler.ts'
import {artifactFromAdvisoryResponse} from '../src/implementationPlanArtifact.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolveReady;const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const complete={prompt:'Previous approved work',reply:'Verified local draft completed.',versionIndex:0,siteSnapshot:structuredClone(original),dependencyTimeline:{state:'draft-ready',steps:['complete','complete','complete','complete']},todo:{steps:['Old visual step'],thoughts:['Saved detail'],durationMs:25}}
const oldFailure={prompt:'Old failed request',reply:'Earlier request failed.',todo:{steps:['Old failed step'],thoughts:[],durationMs:4,failed:true,retryAction:{kind:'edit',prompt:'Old edit'}}}
const lastFailure={prompt:'Current failed request',reply:'Current request failed; no site change.',dependencyTimeline:{state:'blocked',steps:['unavailable','pending','pending','pending']},todo:{steps:['Failed step'],thoughts:[],durationMs:4,failed:true,retryAction:{kind:'edit',prompt:'Review the website copy'}}}
const source={id:'progress-fixture',name:'History fixture',updatedAt:'fixture',current:0,versions:[{site:structuredClone(original),label:'Initial'}],messages:[complete,oldFailure,lastFailure]}
const bound={...source,id:'progress-bound',name:'Retry scope fixture',messages:[{prompt:'Plan',reply:'Bound planning failed.',retryBaseVersion:0,dependencyTimeline:{state:'blocked',steps:['unavailable','pending','pending','pending']},todo:{steps:['Failed'],thoughts:[],durationMs:1,failed:true,retryAction:{kind:'plan',phase:'auto',intent:'new-site',originalPrompt:'Build a doctor website'}}}]}
const blank={...createBlankProject('Pending plan fixture'),id:'proj-progress-plan'}
const prompt='Build a doctor website'
const submitted=questionsFor('clinic').map((q,i)=>({question:q.question,answer:['Synthetic Clinic','Public wellness services','Public contact page','Clean blue and white'][i]}))
const binding=await encodePlanInputWithBinding({intent:'new-site',phase:'review',prompt,answeredAssumptions:submitted})
const advisory=runAdvisoryPlan(binding.input)
assert.equal(advisory.stage,'planning-complete')
const plan=await createLocalBuildPlan(blank.id,0,advisory.evidence,binding)
const artifact=artifactFromAdvisoryResponse(advisory,prompt,submitted)
assert(artifact)
blank.messages=[{prompt:'Review a plan',reply:advisory.reply,dependencyTimeline:{state:'plan-ready',steps:['complete','complete','complete','unavailable']},implementationPlan:artifact,localBuildPlan:plan}]
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox']})
 for(const width of [1440,390,320]){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'})
 await context.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify(p));localStorage.setItem('ourstudio.guest.activeProject.v2',p[0].id)},[source,bound,blank])
 const page=await context.newPage(),posts=[],errors=[];page.setDefaultTimeout(20000)
 page.on('pageerror',e=>errors.push(e.message))
 await context.route('**/*',async route=>{const req=route.request(),url=new URL(req.url());if(url.origin!==base)return route.abort();if(req.method()==='POST')posts.push(url.pathname);if(url.pathname==='/api/ai/status')await new Promise(r=>setTimeout(r,1200));return route.continue()})
 const chat=page.getByRole('complementary',{name:'Studio chat'})
 const composer=chat.getByRole('textbox',{name:'Describe a website change'})
 const openChat=async()=>{
   if(width>=1024)return
   const open=page.getByRole('button',{name:'Open chat',exact:true})
   // The editor can open chat automatically after selecting an element, so the
   // Open control may disappear between visibility check and click.
   for(let attempt=0;attempt<15;attempt++){
     if(await chat.isVisible())return
     if(await open.isVisible())await open.click({timeout:750}).catch(()=>{})
     await page.waitForTimeout(100)
   }
   await chat.waitFor()
 }
 const settle=async()=>{await page.locator('[data-studio-route-scene="settled"][data-studio-route-view="builder"]').waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'})}
 await page.goto(base+'/builder?project='+source.id);await settle();await page.frameLocator('iframe[title$="website preview"]').locator('body').waitFor();await openChat()
 const old=chat.locator('#studio-chat-message-0')
 await old.getByText(complete.reply,{exact:true}).waitFor();assert.equal(await old.locator('[data-dependency-state=draft-ready] svg').count(),0)
 assert.equal(await chat.getByRole('list',{name:'Task progress'}).count(),0)
 assert.equal(await chat.locator('[data-progress-kind=historical-reply]').count(),3)
 assert.equal(await chat.getByRole('button',{name:'Review retry draft',exact:true}).count(),1)
 assert.equal(await old.getByRole('button',{name:'Copy response'}).count(),1)
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id==='progress-fixture'))
 assert.deepEqual((await saved()).messages[0].todo,complete.todo);assert.deepEqual((await saved()).messages[0].dependencyTimeline,complete.dependencyTimeline)
 await chat.getByRole('button',{name:'Review retry draft',exact:true}).click();assert.equal(await composer.inputValue(),'Review the website copy');assert.deepEqual(posts,[])
 await composer.fill('Redesign the entire current website');await composer.press('Enter')
 await chat.getByRole('list',{name:'Task progress'}).waitFor()
 await chat.getByRole('list',{name:'Task progress'}).waitFor({state:'detached',timeout:30000})
 assert.equal(await chat.locator('[data-progress-kind=historical-reply]').count(),4)
 assert.equal(await chat.getByRole('button',{name:'Review retry draft',exact:true}).count(),1)
 const frame=page.frameLocator('iframe[title$="website preview"]')
 if(width<1024&&await page.getByRole('button',{name:'Collapse chat',exact:true}).isVisible())await page.getByRole('button',{name:'Collapse chat',exact:true}).click()
 await page.getByRole('button',{name:'Edit',exact:true}).last().click()
 const group=chat.getByRole('group',{name:/Suggestions for/})
 const select=async(id,pos)=>{if(width<1024&&await page.getByRole('button',{name:'Collapse chat',exact:true}).isVisible())await page.getByRole('button',{name:'Collapse chat',exact:true}).click();await frame.locator('[data-el="'+id+'"]').click(pos?{position:pos}:{});await openChat();await group.waitFor()}
 await select('hero-title');await group.getByRole('button',{name:'Change font',exact:true}).waitFor();assert.equal(await group.getByRole('button',{name:'Pill shape',exact:true}).count(),0)
 await select('hero-cta');await group.getByRole('button',{name:'Larger text',exact:true}).waitFor();await group.getByRole('button',{name:'Draft: Button icon',exact:true}).waitFor()
 await select('hero-img',{x:10,y:10});await group.getByRole('button',{name:'Fit whole',exact:true}).waitFor()
 // Actual element inspector parent control selects the exact rendered hero section.
 const tools=page.getByRole('button',{name:'Show element tools'});if(await tools.isVisible())await tools.click()
 await page.getByRole('button',{name:/^Select parent /}).first().click();await openChat();await group.getByRole('button',{name:'Draft: Card split',exact:true}).waitFor()
 const before=posts.length;await group.getByRole('button',{name:'Draft: Card split',exact:true}).click();const selectedComposer=chat.getByRole('textbox',{name:/Describe a change to/});assert.match(await selectedComposer.inputValue(),/\[section-hero\]/);assert.equal(posts.length,before)
 await selectedComposer.fill('')
 await page.goto(base+'/builder?project='+bound.id);await settle();await openChat()
 const boundRetry=chat.getByRole('button',{name:'Retry',exact:true});await boundRetry.waitFor()
 await composer.fill('Do not overwrite my unrelated draft');const beforeRetry=posts.length;await boundRetry.click();assert.equal(await composer.inputValue(),'Do not overwrite my unrelated draft');assert.equal(posts.length,beforeRetry)
 await composer.fill('')
 await page.goto(base+'/builder?project='+blank.id);await settle();await openChat()
 await chat.getByRole('button',{name:'Approve & Build',exact:true}).waitFor()
 await chat.getByRole('button',{name:/Implementation plan/}).waitFor()
 assert.equal(await chat.locator('[data-dependency-state=plan-ready] svg').count(),0)
 assert.equal(await chat.getByRole('list',{name:'Task progress'}).count(),0)
 // Approval remains accessible, but no owner mutation is implied by rendering it.
 assert.deepEqual(errors,[]);console.log('PASS compact history, active visual only, typed selection, explicit approval preserved',width)
 await context.close()
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
