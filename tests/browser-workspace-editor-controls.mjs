import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const server=createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname,file=p==='/'||p==='/builder'?'dist/index.html':'dist'+p;try{const body=await readFile(resolve(file));res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'})[extname(file)]||'application/octet-stream');res.end(body)}catch{res.statusCode=404;res.end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),posts=[],errors=[]
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname.startsWith('/api/')){if(r.request().method()==='POST')posts.push(u.pathname);return r.fulfill({status:503,body:'{}',contentType:'application/json'})}return r.continue()})
 await context.addInitScript(site=>{if(window!==top)return;localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({dismissed:true,completed:true,lastChapter:0}));if(localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'proj-controls-fixture',name:'Controls fixture',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]}]));localStorage.setItem('ourstudio.guest.activeProject.v2','proj-controls-fixture')},original)
 const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000)
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-controls-fixture'))
 await p.goto(base+'/builder?project=proj-controls-fixture');await p.locator('[data-studio-route-scene="settled"]').waitFor()
 const chat=p.getByRole('complementary',{name:'Studio chat'}),form=chat.locator('[data-builder-composer]'),input=form.locator('textarea');await input.click();await form.getByRole('button',{name:'Add attachment'}).waitFor();const before=await read()
 const icon=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Y9sAAAAASUVORK5CYII=','base64')
 await form.getByLabel('Attach image or video',{exact:true}).setInputFiles({name:'fixture.png',mimeType:'image/png',buffer:icon});await form.getByText('fixture.png',{exact:true}).waitFor();assert.deepEqual(await read(),before)
 await form.getByRole('button',{name:'Apply in Edit'}).click();await form.getByRole('button',{name:'Apply to hero'}).waitFor();assert.deepEqual(await read(),before)
 await form.getByRole('button',{name:'Apply to hero'}).click();await form.getByText('fixture.png',{exact:true}).waitFor({state:'detached'});await p.waitForFunction(()=>{const a=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-controls-fixture');return a.current>0&&Boolean(a.versions[a.current].site.mediaOverrides['hero-img'])});const placed=await read();assert.equal(placed.current,before.current+1)
 await input.click();await form.getByLabel('Attach image or video',{exact:true}).setInputFiles({name:'not-media.txt',mimeType:'text/plain',buffer:Buffer.from('invalid')});assert.equal(await form.getByText('not-media.txt',{exact:true}).count(),0);assert.deepEqual(await read(),placed)
 const frame=p.frameLocator('iframe[title$="website preview"]'),element=frame.locator('[data-el="hero-subtitle"]');await element.waitFor();await element.dispatchEvent('contextmenu',{bubbles:true,clientX:120,clientY:120});await p.getByRole('menu').getByRole('menuitem',{name:'Style & font',exact:true}).click();const inspector=p.locator('#studio-element-inspector:not([inert])');await inspector.getByRole('tablist',{name:'Element inspector'}).waitFor();await form.getByRole('button',{name:'Remove Hero subtitle scope'}).waitFor()
 await input.click();await input.press('Escape');await inspector.waitFor({state:'detached'});assert.equal(await form.getByRole('button',{name:'Remove Hero subtitle scope'}).count(),0);assert.deepEqual(await read(),placed)
 assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);console.log('PASS actual extracted ordinary editor controls: attachment staged, explicit edit/place, invalid attachment denied, selected inspector, Escape clears scope, no unsolicited send or remote mutation.')
 await context.close()
}finally{await browser.close();server.close()}
