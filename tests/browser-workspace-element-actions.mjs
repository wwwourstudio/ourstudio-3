import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const server=createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname;const file=p==='/'||p==='/builder'?'dist/index.html':'dist'+p;try{const body=await readFile(resolve(file));res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'})[extname(file)]||'application/octet-stream');res.end(body)}catch{res.statusCode=404;res.end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),posts=[],errors=[]
 await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname.startsWith('/api/')){if(r.request().method()==='POST')posts.push(u.pathname);return r.fulfill({status:503,body:'{}',contentType:'application/json'})}return r.continue()})
 await ctx.addInitScript(site=>{if(window!==top)return;localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({dismissed:true,completed:true,lastChapter:0}));if(localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'proj-inspector-modular',name:'Inspector modular',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]}]));localStorage.setItem('ourstudio.guest.activeProject.v2','proj-inspector-modular')},original)
 const p=await ctx.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message))
 await p.goto(base+'/builder?project=proj-inspector-modular');await p.locator('[data-studio-route-scene="settled"]').waitFor()
 const frame=p.frameLocator('iframe[title$="website preview"]')
 const inspector=p.locator('#studio-element-inspector:not([inert])'),tabs=inspector.getByRole('tablist',{name:'Element inspector'})
 const select=async(id,menu='Style & font')=>{const target=frame.locator('[data-el="'+id+'"]');await target.waitFor();await target.dispatchEvent('contextmenu',{bubbles:true,clientX:120,clientY:120});await p.getByRole('menu').getByRole('menuitem',{name:menu,exact:true}).click();await tabs.waitFor()}
 const waitStyle=async(id,key,value)=>p.waitForFunction(({id,key,value})=>{const a=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-inspector-modular');return a.versions[a.current].site.styles[id]?.[key]===value},{id,key,value})
 await select('hero-subtitle');await inspector.getByRole('button',{name:'Set text color to #f87171',exact:true}).click();await waitStyle('hero-subtitle','color','#f87171')
 await tabs.getByRole('tab',{name:'layout',exact:true}).click();await inspector.getByRole('group',{name:'Text alignment'}).getByRole('button',{name:'right',exact:true}).click();await waitStyle('hero-subtitle','textAlign','right')
 await tabs.getByRole('tab',{name:'content',exact:true}).click();await inspector.getByRole('textbox',{name:'Edit text for Hero subtitle'}).fill('Modular inspector text');await p.waitForFunction(()=>{const a=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-inspector-modular');return a.versions[a.current].site.subtitle==='Modular inspector text'})
 await select('hero-cta');await tabs.getByRole('tab',{name:'content',exact:true}).click();await inspector.getByRole('button',{name:'Section',exact:true}).click();await inspector.getByRole('combobox',{name:'Choose section anchor'}).selectOption('#pricing');await p.waitForFunction(()=>{const a=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-inspector-modular');return a.versions[a.current].site.linkOverrides['hero-cta']==='#pricing'})
 await select('section-hero','Layout & spacing');await inspector.getByRole('group',{name:'Height presets'}).getByRole('button',{name:'M',exact:true}).click();await waitStyle('section-hero','minHeight','520px')
 await select('hero-img');await inspector.getByRole('button',{name:'Mono',exact:true}).click();await waitStyle('hero-img','filter','grayscale(1) contrast(1.08)')
 await tabs.getByRole('tab',{name:'layout',exact:true}).click();await inspector.getByRole('button',{name:'1:1',exact:true}).click();await waitStyle('hero-img','aspectRatio','1 / 1')
 await tabs.getByRole('tab',{name:'motion',exact:true}).click();await inspector.getByRole('button',{name:'Genie scroll',exact:true}).click();await p.waitForFunction(()=>{const a=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-inspector-modular');return a.versions[a.current].site.styles['hero-img']?.animation?.scroll==='genie-scroll'})
 await p.reload();await p.locator('[data-studio-route-scene="settled"]').waitFor();await frame.locator('[data-el="hero-img"][data-anim-scroll="genie-scroll"]').waitFor()
 assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
 console.log('PASS actual ordinary editor: text color/alignment/content, link destination, section height, media filter/ratio, motion and reload, zero POST/page errors.')
 await ctx.close()
}finally{await browser.close();server.close()}
