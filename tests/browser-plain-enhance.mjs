// Real Hosting builder composer; a synthetic guest draft and no remote requests.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve,sep} from 'node:path'
import {normalizeSite,original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=resolve(process.argv[2]||'dist'),{origin}=JSON.parse(readFileSync(resolve(dir,'ourstudio-stage-build.json'),'utf8'))
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{for(const width of [1440,390]){
 const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),posts=[],errors=[]
 await ctx.route('**/*',route=>{const req=route.request(),url=new URL(req.url());if(req.method()!=='GET')posts.push(url.href);if(url.origin!==origin||url.pathname.startsWith('/api/')||req.method()!=='GET')return route.abort();const file=resolve(dir,'.'+(['/','/builder'].includes(url.pathname)?'/index.html':url.pathname));assert(file.startsWith(dir+sep));return route.fulfill({path:file})})
 const site=normalizeSite({...structuredClone(original),journeys:[],textOverrides:{...original.textOverrides,'hero-title':''}})
 await ctx.addInitScript(site=>{if(self!==top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'proj-enhance-fixture',name:'Enhancement fixture',versions:[{site,label:'Fixture'}],current:0,messages:[]}]));localStorage.setItem('ourstudio.guest.activeProject.v2','proj-enhance-fixture')},site)
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(25000)
 await p.goto(origin+'/builder?project=proj-enhance-fixture');await p.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor();const skip=p.getByRole('button',{name:'Skip',exact:true});if(await skip.isVisible())await skip.click();const chat=p.getByRole('complementary',{name:'Studio chat'});if(width<1024&&!await chat.isVisible())await p.getByRole('button',{name:'Open chat'}).click()
 const input=chat.locator('[data-builder-composer] textarea'),saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-enhance-fixture'))
 const before=await saved();await input.fill('Review this site for incomplete content and layout issues');await chat.getByRole('button',{name:'Enhance prompt locally'}).click();const expanded=await input.inputValue();assert.match(expanded,/starting with the homepage/i);assert.match(expanded,/missing copy/);assert.match(expanded,/empty cards/);assert.doesNotMatch(expanded,/Edit requirements|EMPTY_COPY|EMPTY_CARDS|TEXT_CONTRAST_UNVERIFIED|\(home\)|dependency graph/);assert.deepEqual(await saved(),before);assert(await input.evaluate(e=>e===document.activeElement));await input.fill(expanded+' Change all pages.');await input.press('Enter');await p.waitForTimeout(100);assert.deepEqual(await saved(),before);assert.equal(await input.inputValue(),expanded+' Change all pages.');assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);console.log(JSON.stringify({width,expanded,editable:true,autoSend:false,editedBriefDenied:true}));await ctx.close()
}}finally{await browser.close()}
