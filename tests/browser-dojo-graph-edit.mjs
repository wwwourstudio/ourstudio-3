// Compiled Hosting UI with disposable Neo graph workers and zero API calls.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve,sep} from 'node:path'
import {normalizeSite,original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=resolve(process.argv[2]||'dist'),{origin}=JSON.parse(readFileSync(resolve(dir,'ourstudio-stage-build.json'),'utf8'))
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
const base=normalizeSite(structuredClone(original))
try{for(const width of [1440,390,320]){
 const ctx=await browser.newContext({viewport:{width,height:width===1440?900:844},reducedMotion:'reduce'}),workers=[],posts=[],api=[],errors=[]
 let block=false
 await ctx.route('**/*',route=>{const req=route.request(),url=new URL(req.url());if(req.method()!=='GET')posts.push(url.href);if(url.pathname.startsWith('/api/'))api.push(url.pathname);if(url.origin!==origin||url.pathname.startsWith('/api/')||req.method()!=='GET')return route.abort();if(url.pathname.includes('dojoGraphEdit.worker-')){workers.push(url.pathname);if(block)return route.abort()}const file=resolve(dir,'.'+(['/','/builder'].includes(url.pathname)?'/index.html':url.pathname));assert(file.startsWith(dir+sep));return route.fulfill({path:file})})
 await ctx.addInitScript(site=>{if(window!==top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'proj-graph-edit-fixture',name:'Dojo fixture',versions:[{site,label:'Fixture'}],current:0,messages:[]}]));localStorage.setItem('ourstudio.guest.activeProject.v2','proj-graph-edit-fixture')},base)
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(25000)
 const frame=p.frameLocator('iframe[title$="website preview"]'),chat=p.getByRole('complementary',{name:'Studio chat'}),input=chat.locator('[data-builder-composer] textarea'),skip=p.getByRole('button',{name:'Skip',exact:true})
 const ready=async()=>{await p.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor();if(await skip.isVisible())await skip.click();if(width<1024&&!await chat.isVisible())await p.getByRole('button',{name:'Open chat'}).click()}
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-graph-edit-fixture'))
 const edit=async(prompt,check)=>{await ready();const before=await saved();await input.fill(prompt);await input.press('Enter')
 await p.waitForFunction(v=>{const x=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-graph-edit-fixture');return x.current>v&&x.messages.at(-1)?.graphEditExecution?.rendererChecked===true},before.current)
 const after=await saved();assert.equal(after.current,before.current+1);assert.equal(after.messages.at(-1).graphEditExecution.scope.baseVersion,before.current);assert.equal(after.messages.at(-1).graphEditExecution.learnedModel,false);check(before.versions[before.current].site,after.versions[after.current].site);return after}
 await p.goto(origin+'/builder?project=proj-graph-edit-fixture');await ready()
 await edit('Make the headline blue',(before,after)=>{const expected=structuredClone(before);expected.styles['hero-title']={...expected.styles['hero-title'],color:'#0000ff'};assert.deepEqual(after,expected)})
 await frame.locator('[data-el="hero-title"]').waitFor();assert.equal(await frame.locator('[data-el="hero-title"]').evaluate(el=>el.style.color),'rgb(0, 0, 255)')
 await edit('Set the headline font size to 48px',(before,after)=>{const expected=structuredClone(before);expected.styles['hero-title']={...expected.styles['hero-title'],fontSize:'48px'};assert.deepEqual(after,expected)})
 assert.equal(await frame.locator('[data-el="hero-title"]').evaluate(el=>el.style.fontSize),'48px')
 if(width<1024&&await p.getByRole('button',{name:'Collapse chat',exact:true}).isVisible())await p.getByRole('button',{name:'Collapse chat',exact:true}).click()
 await p.getByRole('button',{name:'Edit',exact:true}).last().click()
 await frame.locator('[data-el="hero-title"]').click();await ready()
 await chat.getByRole('textbox',{name:/Describe a change to/}).waitFor()
 await edit('Make it bold',(before,after)=>{const expected=structuredClone(before);expected.styles['hero-title']={...expected.styles['hero-title'],fontWeight:'bold'};assert.deepEqual(after,expected)})
 assert.equal(await frame.locator('[data-el="hero-title"]').evaluate(el=>el.style.fontWeight),'bold')

 await edit('Make the hero button say "Plan a trip"',(before,after)=>{const expected=structuredClone(before);expected.textOverrides['hero-cta']='Plan a trip';assert.deepEqual(after,expected)})
 await frame.locator('[data-el="hero-cta"]').getByText('Plan a trip').waitFor()
 await edit('Change the accent to coral',(before,after)=>{const expected=structuredClone(before);expected.accent='#ff7f50';assert.deepEqual(after,expected)})
 await edit('Make the website background black',(before,after)=>{const expected=structuredClone(before);expected.styles.body={...expected.styles.body,backgroundColor:'#000000',contrastMode:'auto'};assert.deepEqual(after,expected)})
 await edit('Add a contact page with "Email hello@example.test"',(before,after)=>{assert.equal(after.activePageId,'contact');assert.deepEqual(after.pages.slice(0,-1),before.pages);assert.equal(after.textOverrides['contact-body'],'Email hello@example.test')})
 await frame.locator('[data-el="contact-body"]').getByText('Email hello@example.test').waitFor()
 await ready();const before=await saved();await input.fill('Make it spectacular and generate a whole new custom design');await input.press('Enter');await chat.getByText(/Your draft is unchanged/).last().waitFor();assert.equal((await saved()).current,before.current);assert.deepEqual((await saved()).versions,before.versions)
 await ready();await input.fill('Set the contact heading color to url(https://example.invalid)');await input.press('Enter');await chat.getByText(/won’t apply arbitrary CSS/).waitFor();assert.equal((await saved()).current,before.current)
 await p.reload();await ready();await frame.locator('[data-el="contact-body"]').waitFor();assert.equal(await frame.locator('[data-el="contact-body"]').innerText(),'Email hello@example.test')
 assert.deepEqual(posts,[]);assert.deepEqual(api,[]);assert.deepEqual(errors,[]);assert.equal(workers.length>=7,true)
 console.log(JSON.stringify({width,workers:workers.length,edits:7,unchangedUnsupported:true,receiptReload:true,api:api.length,posts:posts.length,errors:errors.length}))
 await ctx.close()
}}finally{await browser.close()}
