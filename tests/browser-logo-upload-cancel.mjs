import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const server=createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname,file=p==='/'||p==='/builder'?'dist/index.html':'dist'+p;try{const b=await readFile(resolve(file));res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml'})[extname(file)]||'application/octet-stream');res.end(b)}catch{res.statusCode=404;res.end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 for(const width of [1440,390]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),p=await ctx.newPage(),posts=[],errors=[]
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(r.request().method()==='POST')posts.push(u.pathname);if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,body:'{}'});return r.continue()})
  await ctx.addInitScript(site=>{if(window!==top)return;localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({dismissed:true,completed:true,lastChapter:0}));if(!localStorage.getItem('ourstudio.guest.projects.v2')){localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'logo-race',name:'Logo Race',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]}]))
  localStorage.setItem('ourstudio.guest.activeProject.v2','logo-race')}
  // Delay this specific fixture read; allow an actual queued FileReader callback after cancel.
  const read=FileReader.prototype.readAsDataURL;FileReader.prototype.readAsDataURL=function(file){if(file.name.startsWith('cancelled-')){setTimeout(()=>read.call(this,file),700);return}return read.call(this,file)}
  },original)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(base+'/builder?project=logo-race');await p.locator('[data-studio-route-scene="settled"]').waitFor()
  if(width<1024&&await p.getByRole('button',{name:'Open chat',exact:true}).isVisible())await p.getByRole('button',{name:'Open chat',exact:true}).click()
  const dialog=p.getByRole('dialog',{name:'Site DNA'}),open=async()=>{await p.getByRole('region',{name:'Site DNA',exact:true}).getByRole('button',{name:'Edit Site DNA'}).click();await dialog.getByRole('tab',{name:'Logo',exact:true}).click()}
  const file=(name)=>({name,mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="#7dd3fc"/></svg>')})
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='logo-race'))
  const start=await saved()
  await open();await dialog.getByLabel('Upload custom logo').setInputFiles(file('cancelled-close.svg'));await p.keyboard.press('Escape');await dialog.waitFor({state:'detached'});await p.waitForTimeout(1000)
  assert.equal((await saved()).versions.length,start.versions.length);assert.equal((await saved()).messages.length,start.messages.length)
  await open();await dialog.getByLabel('Upload custom logo').setInputFiles(file('cancelled-tab.svg'));await dialog.getByRole('tab',{name:'Colors',exact:true}).click();await p.waitForTimeout(1000)
  assert.equal((await saved()).versions.length,start.versions.length);assert.equal((await saved()).messages.length,start.messages.length)
  await dialog.getByRole('tab',{name:'Logo',exact:true}).click();await dialog.getByLabel('Upload custom logo').setInputFiles(file('valid-logo.svg'));await dialog.waitFor({state:'detached'})
  await p.waitForFunction(()=>{const x=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='logo-race');return x.versions[x.current].site.logo?.fileName==='valid-logo.svg'})
  const result=await saved();assert.equal(result.versions.length,start.versions.length+1);assert.equal(result.messages.length,start.messages.length+1)
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);console.log('PASS actual Site DNA delayed close/tab cancellation plus same-scope upload, zero POST/errors',width);await ctx.close()
 }
}finally{await browser.close();server.close()}
