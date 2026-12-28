import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {createBlankProject} from '../src/projectStorage.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const packaged=(await import(process.env.CHROMIUM_MODULE)).default
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 if(path.startsWith('/api/')){res.statusCode=503;return res.end('{"error":"Unavailable in fixture"}')}
 try{const file=path==='/'||path==='/builder'?'dist/index.html':'dist'+path;const buf=await readFile(resolve(file));res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'})[extname(file)]||'application/octet-stream');res.end(buf)}catch{res.statusCode=404;res.end()}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port
let browser
try{
 const p=createBlankProject('Synthetic fixture')
 p.versions[0].site={...p.versions[0].site,buildPhase:'compiled',title:'Synthetic fixture'}
 p.messages=Array.from({length:101},(_,i)=>({prompt:'Synthetic prompt '+i,reply:'Synthetic reply '+i}))
 browser=await chromium.launch({executablePath:await packaged.executablePath(),args:packaged.args,headless:true});const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const blocked=new Set(),errors=[],posts=[]
 await context.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin!==base){blocked.add(url.hostname);return route.abort()}if(route.request().method()==='POST')posts.push(url.pathname);return route.continue()})
 await context.addInitScript(({p})=>{if(window!==window.top)return;if(!localStorage.getItem('ourstudio.guest.projects.v2')){localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)}},{p})
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message))
 const go=()=>page.goto(base+'/builder?project='+p.id)
 await go()
 const memory=page.getByRole('region',{name:'Private conversation memory'})
 await memory.waitFor({timeout:15000})
 assert((await memory.innerText()).includes('77 earlier turns indexed'))
 assert.equal(await page.getByText('Synthetic prompt 0',{exact:true}).count(),0)
 assert.equal(await page.getByText('Synthetic prompt 100',{exact:true}).count(),1)
 await memory.getByRole('button',{name:'View history'}).click()
 assert.equal(await page.getByText('Synthetic prompt 0',{exact:true}).count(),1)
 await memory.getByRole('button',{name:'Collapse'}).click()
 assert.equal(await page.getByText('Synthetic prompt 0',{exact:true}).count(),0)
 const read=()=>page.evaluate(id=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id===id).messages,p.id)
 assert.deepEqual(await read(),p.messages)
 await page.reload();await memory.waitFor({timeout:15000});assert.deepEqual(await read(),p.messages)
 assert.equal(await page.getByText('Synthetic reply 100',{exact:true}).count(),1)
 assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
 console.log('PASS actual builder collapsed memory card, expanded original transcript, unchanged saved 101 turns/reload, external origins blocked '+blocked.size)
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
