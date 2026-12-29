import assert from 'node:assert/strict'
import express from 'express'
import {original} from '../src/builderData.ts'
import {buildDependencyMap} from '../src/dependencyMap.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const packaged=process.env.CHROMIUM_MODULE?(await import(process.env.CHROMIUM_MODULE)).default:null
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen;let server,readyResolve;const ready=new Promise(r=>readyResolve=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();readyResolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const site={...structuredClone(original),textOverrides:{'hero-title':''},styles:{'hero-subtitle':{color:'#888888',backgroundColor:'#888888',padding:'14px'},brand:{fontSize:'200px'},'header-cta':{color:'not-a-color'},'section-hero':{padding:'22px'}}}
const p={id:'repair-fixture',name:'Repair fixture',updatedAt:'fixture',versions:[{site,label:'Initial'}],current:0,messages:[]}
let browser
try{
 browser=await chromium.launch({executablePath:packaged?await packaged.executablePath():process.env.CHROMIUM_EXECUTABLE,args:packaged?packaged.args:['--no-sandbox'],headless:true})
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 await context.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)},p)
 const page=await context.newPage(),posts=[],errors=[],blocked=new Set();let hold=false,release;const pending=new Promise(r=>release=r)
 page.on('pageerror',e=>errors.push(e.message))
 await context.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==base){blocked.add(u.hostname);return route.abort()}if(route.request().method()==='POST')posts.push(u.pathname);if(hold&&u.pathname==='/api/ai/status')await pending;return route.continue().catch(()=>{})})
 await page.goto(base+'/builder?project='+p.id);await page.locator('[data-portal-phase]').waitFor({state:'detached'})
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0])
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0].versions.length===2)
 let stored=await saved(),repaired=stored.versions[stored.current].site
 assert.equal(repaired.styles.brand.fontSize,'180px');assert.equal(repaired.styles['hero-subtitle'].padding,'14px')
 assert.notEqual(repaired.styles['hero-subtitle'].color,'#888888');assert.equal(repaired.textOverrides['hero-title'],'')
 assert.deepEqual(repaired.styles['header-cta'],site.styles['header-cta']);assert.deepEqual(repaired.journeys,site.journeys)
 assert(buildDependencyMap(repaired).errorCount>0)
 await page.waitForTimeout(500);assert.equal((await saved()).versions.length,2,'no repeated repair loop')
 const queuedChat=page.getByRole('complementary',{name:'Studio chat'}),queuedComposer=queuedChat.getByRole('textbox',{name:'Describe a website change'})
 hold=true;await queuedComposer.fill('Redesign the whole website');await queuedComposer.press('Enter');await queuedChat.getByRole('button',{name:'Stop generation'}).waitFor();await queuedComposer.fill('Add contact');await queuedChat.getByRole('button',{name:'Queue message'}).click();await queuedChat.getByRole('button',{name:'Stop generation'}).click();hold=false;release()
 const queue=queuedChat.getByRole('region',{name:'Queued messages'});await queue.getByRole('button',{name:/Queue · 1/}).click();await queue.getByRole('button',{name:'Resume'}).click()
 assert(!await queue.getByRole('button',{name:'Send next'}).isDisabled())
 const errorsButton=page.getByRole('button',{name:/\d+ errors/});await errorsButton.click()
 const diagnostics=page.getByRole('log',{name:'Diagnostics messages'})
 const row=diagnostics.getByText('Hero headline is empty and cannot render.',{exact:true}).locator('xpath=../..')
 await row.waitFor();await row.getByRole('button',{name:'Show map'}).click()
 const map=page.getByRole('region',{name:'Compiler dependency map'});await map.waitFor()
 await map.getByRole('button',{name:'Answer in chat',exact:true}).click()
 const chat=page.getByRole('complementary',{name:'Studio chat'}),composer=chat.getByRole('textbox',{name:'Describe a website change'})
 await composer.waitFor();assert.equal(await composer.inputValue(),'')
 let answer=chat.getByRole('textbox',{name:'Your answer'});await answer.waitFor()
 assert.equal((await saved()).versions.length,2)
 assert.equal(await chat.getByRole('button',{name:'Queue draft'}).count(),0);assert.equal(await chat.getByRole('button',{name:'Queue message'}).count(),0)
 assert(await queue.getByRole('button',{name:'Send next'}).isDisabled())
 await chat.getByRole('button',{name:'Cancel scoped repair'}).click()
 await answer.waitFor({state:'hidden'})
 assert.equal(await composer.inputValue(),'');assert(!await queue.getByRole('button',{name:'Send next'}).isDisabled())
 assert.equal((await saved()).versions.length,2)
 await composer.fill('Unsent unrelated draft')
 await errorsButton.click();await row.waitFor();await row.getByRole('button',{name:'Show map'}).click()
 await map.waitFor();await map.getByRole('button',{name:'Answer in chat',exact:true}).click()
 answer=chat.getByRole('textbox',{name:'Your answer'});await answer.waitFor()
 assert.equal(await composer.inputValue(),'Unsent unrelated draft')
 // Reopening the same exact question must focus the existing card, not duplicate it.
 await errorsButton.click();await row.waitFor();await row.getByRole('button',{name:'Show map'}).click()
 await map.waitFor();await map.getByRole('button',{name:'Answer in chat',exact:true}).click()
 await answer.waitFor();assert.equal(await answer.count(),1);assert.equal(await composer.inputValue(),'Unsent unrelated draft')
 assert(await queue.getByRole('button',{name:'Send next'}).isDisabled());assert((await queue.innerText()).includes('Add contact'))
 assert.equal((await saved()).versions.length,2);await answer.fill('Exact owner-approved headline');await chat.getByRole('button',{name:'Save',exact:true}).last().click()
 await chat.getByRole('button',{name:'Submit answer'}).click()
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0].versions.length===3)
 stored=await saved();repaired=stored.versions[stored.current].site
 assert.equal(repaired.textOverrides['hero-title'],'Exact owner-approved headline')
 assert.deepEqual(repaired.styles['header-cta'],site.styles['header-cta']);assert.equal(buildDependencyMap(repaired).nodeMap[Object.values(buildDependencyMap(repaired).nodeMap).find(n=>n.elementId==='hero-title')?.id].issues.length,0)
 await page.reload();await page.locator('[data-portal-phase]').waitFor({state:'detached'});assert.equal((await saved()).versions.length,3)
 assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
 console.log('PASS real browser: two deterministic static repairs auto-saved/read back once; unrelated and unknown leaves retained; map action opens one exact direct questionnaire, preserves unsent draft, no synthetic prompt, owner text applies exact leaf and persists/reloads; no provider POSTs/errors; external origins blocked:',blocked.size)
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
