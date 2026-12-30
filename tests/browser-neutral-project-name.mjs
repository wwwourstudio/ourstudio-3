import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,resolve} from 'node:path'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const packaged=(await import(process.env.CHROMIUM_MODULE)).default
const server=createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p.startsWith('/api/')){res.statusCode=503;return res.end('{"error":"Unavailable"}')}try{const f=p==='/'||p==='/builder'?'dist/index.html':'dist'+p;res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.webp':'image/webp'})[extname(f)]||'application/octet-stream');res.end(await readFile(resolve(f)))}catch{res.statusCode=404;res.end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port
let browser
try{
 for(const [width,brief,expected] of [[320,'Build a custom app','Website draft'],[1440,'Create a website named "River Studio"','River Studio']]){
  browser=await chromium.launch({executablePath:await packaged.executablePath(),args:packaged.args,headless:true})
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],posts=[];page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==base)return r.abort();if(r.request().method()==='POST')posts.push(r.request().url());return r.continue()})
  const saved=()=>page.evaluate(()=>{const ps=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'));return ps.find(p=>p.id===localStorage.getItem('ourstudio.guest.activeProject.v2'))})
  await page.goto(base);await page.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor()
  const home=page.getByRole('textbox',{name:'What would you like to build?'});await home.fill(brief);await home.press('Enter')
  const frame=page.frameLocator('iframe[title$="website preview"]');await frame.locator('[data-el="hero-title"]').waitFor({timeout:30000});const trigger=page.getByRole('button',{name:expected+' site switcher'});await trigger.waitFor();await page.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor()
  const before=await saved();assert(!await page.getByText('Website draft (suggested)',{exact:true}).count());await trigger.click();const panel=page.locator('#studio-projects-panel');await panel.waitFor();assert((await panel.innerText()).includes(expected));await panel.getByRole('button',{name:'Rename active site'}).click();await panel.getByRole('textbox',{name:'Edit active site name'}).fill('My chosen project name');await panel.getByRole('button',{name:'Save',exact:true}).click()
  await page.getByRole('button',{name:'My chosen project name site switcher'}).waitFor();await page.reload();await page.getByRole('button',{name:'My chosen project name site switcher'}).waitFor();const after=await saved();assert.equal(after.id,before.id);assert.equal(after.current,before.current);assert.deepEqual(after.versions,before.versions);assert.equal(after.name,'My chosen project name');assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);console.log('PASS actual first-draft title, existing rename and unchanged same-project history/reload',width,expected)
  await browser.close();browser=undefined
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
