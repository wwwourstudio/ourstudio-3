import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,resolve} from 'node:path'
import {composeInitialPreview} from '../src/initialPreviewGraph.ts'
import {createBlankProject} from '../src/projectStorage.ts'
import {buildDependencyMap} from '../src/dependencyMap.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const packaged=(await import(process.env.CHROMIUM_MODULE)).default
const server=createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p.startsWith('/api/')){res.statusCode=503;return res.end('{"error":"Unavailable"}')}try{const f=p==='/'||p==='/builder'?'dist/index.html':'dist'+p;res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.webp':'image/webp'})[extname(f)]||'application/octet-stream');res.end(await readFile(resolve(f)))}catch{res.statusCode=404;res.end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port
let browser
try{
 for(const pure of process.env.MIXED_ONLY==='1'?[false]:[true,false]){
 browser=await chromium.launch({executablePath:await packaged.executablePath(),args:packaged.args,headless:true})
 const site=composeInitialPreview('Build a custom app',true).site;if(pure)site.styles['hero-subtitle']={...site.styles['hero-subtitle'],color:'#ffffff'}
 const project=createBlankProject('Synthetic review');project.versions.push({site,label:'Synthetic local preview'});project.current=1
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],posts=[]
 await context.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)},project)
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==base)return r.abort();if(r.request().method()==='POST')posts.push(r.request().url());return r.continue()})
 const saved=()=>page.evaluate(id=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===id),project.id)
 await page.goto(base+'/builder?project='+project.id);const chat=page.getByRole('complementary',{name:'Studio chat'}),composer=chat.getByRole('textbox',{name:'Describe a website change'});await composer.waitFor();await composer.click()
 const before=await saved();if(pure)await composer.fill('Review the outstanding requirement \"Add Hero Subtitle\" for Home. Ask me for the exact missing information before changing anything. Preserve confirmed content and functionality.');else{const pill=chat.locator('.os-composer-suggestions').getByRole('button',{name:'Add Hero Subtitle',exact:true});await pill.waitFor();await pill.click()}const prompt=await composer.inputValue();assert.equal(prompt,'Review the outstanding requirement "Add Hero Subtitle" for Home. Ask me for the exact missing information before changing anything. Preserve confirmed content and functionality.');assert.equal((await saved()).current,before.current)
 await composer.press('Enter');if(pure){const answer=chat.getByRole('textbox',{name:'Your answer'});await answer.waitFor();assert.equal((await saved()).current,before.current);await answer.fill('Owner-approved exact subtitle');await chat.getByRole('button',{name:'Save',exact:true}).last().click();await chat.getByRole('button',{name:'Submit answer'}).click()}else{const editor=page.getByRole('textbox',{name:/Edit text for Hero subtitle/i});await editor.waitFor();assert((await chat.innerText()).includes('What exact text should be used for Hero Subtitle?'));assert.equal((await saved()).current,before.current);await editor.fill('Owner-approved exact subtitle');await editor.press('Enter')}
 const frame=page.frameLocator('iframe[title$="website preview"]');await frame.locator('[data-el="hero-subtitle"]').filter({hasText:'Owner-approved exact subtitle'}).waitFor();await page.waitForFunction(id=>{let p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===id);return p.versions[p.current].site.subtitle==='Owner-approved exact subtitle'||p.versions[p.current].site.textOverrides['hero-subtitle']==='Owner-approved exact subtitle'},project.id)
 const after=await saved(),stored=after.versions[after.current].site;assert.equal(stored.title,site.title);assert.equal(stored.textOverrides['about-body'],site.textOverrides['about-body']);const leaf=Object.values(buildDependencyMap(stored).nodeMap).find(n=>n.elementId==='hero-subtitle');assert(!leaf.issues.some(i=>i.code==='EMPTY_COPY'));if(pure)assert.equal(leaf.issues.length,0)
 await page.reload();await frame.locator('[data-el="hero-subtitle"]').filter({hasText:'Owner-approved exact subtitle'}).waitFor();await page.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor();await composer.waitFor();await page.waitForTimeout(500);const revision=(await saved()).current;await composer.fill(prompt);await composer.press('Enter');await page.waitForTimeout(500);assert.equal(await composer.inputValue(),prompt);assert.equal((await saved()).current,revision);assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);console.log('PASS actual exact pill, no premature mutation, owner answer/actual preview reload and stale prompt denied',pure?'pure typed question':'mixed manual editor');await browser.close();browser=undefined
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
