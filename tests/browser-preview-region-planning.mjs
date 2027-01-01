import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const server=createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname,file=p==='/'||p==='/builder'?'dist/index.html':'dist'+p;try{const body=await readFile(resolve(file));res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'})[extname(file)]||'application/octet-stream');res.end(body)}catch{res.statusCode=404;res.end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{for(const width of [1440,390,320]){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),posts=[],errors=[]
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname.startsWith('/api/')){if(r.request().method()==='POST')posts.push(u.pathname);return r.fulfill({status:503,body:'{}',contentType:'application/json'})}return r.continue()})
 await context.addInitScript(site=>{if(window!==top)return;localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({dismissed:true,completed:true,lastChapter:0}));if(localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'proj-preview-region',name:'Planning fixture',updatedAt:'fixture',versions:[{site:{...site,buildPhase:'awaiting-clarification'},label:'Planning seed'},{site,label:'Existing draft'}],current:0,messages:[{prompt:'Build website',reply:'Compare A/B',versionIndex:1}]}]));localStorage.setItem('ourstudio.guest.activeProject.v2','proj-preview-region')},original)
 const page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/builder?project=proj-preview-region');await page.locator('[data-studio-route-scene="settled"]').waitFor()
 const toggle=page.locator('button[aria-controls="studio-chat-dock"][aria-expanded="true"]');if(width<1024&&await toggle.isVisible())await toggle.click()
 const planning=page.getByRole('region',{name:'Planning dependency map'}),switchDraft=page.getByRole('button',{name:'Switch to Draft V2'});await planning.waitFor();await switchDraft.waitFor();assert.equal(await page.locator('iframe[title$="website preview"]').count(),0)
 await switchDraft.click();const frame=page.locator('iframe[title$="website preview"]');await frame.waitFor();assert((await frame.getAttribute('sandbox')).includes('allow-scripts'));assert(!(await frame.getAttribute('sandbox')).includes('allow-same-origin'));await page.frameLocator('iframe[title$="website preview"]').locator('[data-el="hero-subtitle"]').waitFor();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-preview-region')?.current===1)
 assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);console.log('PASS planning seed and exact existing draft switch, sandboxed preview, zero POST/page errors',width);await context.close()
}}finally{await browser.close();server.close()}
