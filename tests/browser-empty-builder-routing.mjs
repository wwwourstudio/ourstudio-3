import assert from 'node:assert/strict'
import fs from 'node:fs'
import {resolve,sep} from 'node:path'
import {createBlankProject,createDefaultProject} from '../src/projectStorage.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=resolve('dist'),{origin}=JSON.parse(fs.readFileSync(resolve(dir,'ourstudio-stage-build.json'),'utf8'))
const blank={...createBlankProject(),id:'fixture-blank'},draft={...createBlankProject('Untitled project','Preserve exact unfinished brief'),id:'fixture-draft'},existing={...createDefaultProject('Existing draft'),id:'fixture-existing'}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
for(const width of [1440,390,320]){
 for(const test of [
  {name:'empty inventory',path:'/builder?project=not-found',raw:'[]',expect:'home'},
  {name:'unused placeholder',path:'/builder?project=fixture-blank',raw:JSON.stringify([blank]),id:blank.id,expect:'home'},
  {name:'bare builder',path:'/builder',raw:JSON.stringify([blank]),id:blank.id,expect:'home'},
  {name:'saved unfinished prompt',path:'/builder?project=fixture-draft',raw:JSON.stringify([draft]),id:draft.id,expect:'builder'},
  {name:'valid saved site',path:'/builder?project=fixture-existing',raw:JSON.stringify([existing]),id:existing.id,expect:'builder'},
  {name:'failed inventory',path:'/builder?project=unknown',raw:'{incomplete',expect:'failure'},
 ]){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),posts=[],errors=[]
 await context.route('**/*',route=>{const req=route.request(),url=new URL(req.url());if(req.method()!=='GET')posts.push(url.pathname);if(url.origin!==origin||url.pathname.startsWith('/api/')||req.method()!=='GET')return route.abort();const file=resolve(dir,'.'+(['/','/builder'].includes(url.pathname)?'/index.html':url.pathname));assert(file.startsWith(dir+sep));return route.fulfill({path:file})})
 await context.addInitScript(({raw,id})=>{if(self!==top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',raw);if(id)localStorage.setItem('ourstudio.guest.activeProject.v2',id)},test)
 const p=await context.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));await p.goto(origin+test.path)
 if(test.expect==='failure'){
  await p.getByRole('alert').getByText('Your local website inventory could not be loaded. Existing drafts have not been changed.').waitFor()
  assert.equal(p.url(),origin+test.path);assert.equal(await p.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2')),test.raw)
 }else{
  await p.locator('[data-studio-route-scene=settled][data-studio-route-view='+test.expect+']').waitFor()
  if(test.expect==='home'){
   assert.equal(p.url(),origin+'/');const home=p.getByRole('textbox',{name:'What would you like to build?'});await home.waitFor()
   if(test.name==='unused placeholder'){
    // stale browser navigation is replaced again, not an empty editor
    await p.evaluate(()=>{history.pushState(null,'','/builder?project=fixture-blank');dispatchEvent(new PopStateEvent('popstate'))})
    await p.waitForURL(origin+'/')
    // Intentionally creating a new site from the main input remains admitted.
    await home.fill('Build a blue photography website');await p.getByRole('button',{name:'Send prompt'}).click()
    await p.waitForURL(/\/builder\?project=proj-/)
    await p.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor()
    assert(await p.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).some(x=>x.initialPrompt==='Build a blue photography website')))
   }
  }else{
   assert.equal(p.url(),origin+test.path)
   assert(await p.evaluate(id=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).some(x=>x.id===id),test.id))
   if(test.id===draft.id)assert(await p.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).some(x=>x.id==='fixture-draft'&&x.initialPrompt==='Preserve exact unfinished brief')))
  }
 }
 assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);await context.close()
 console.log('PASS',width,test.name)
 }
}
}finally{await browser.close()}
