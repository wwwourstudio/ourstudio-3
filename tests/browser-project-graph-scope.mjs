import assert from 'node:assert/strict'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const vite=await createServer({mode:'owner-local',server:{host:'127.0.0.1',port:0,hmr:false}})
await vite.listen()
const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE??'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const ctx=await browser.newContext(),page=await ctx.newPage(),errors=[],writes=[]
 page.on('pageerror',e=>errors.push(e.message))
 await ctx.route('**/*',route=>{const req=route.request(),url=new URL(req.url());if(url.origin!==origin)return route.abort();if(req.method()!=='GET')writes.push(req.url());if(url.pathname==='/project-graph-scope-fixture')return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Project graph synthetic owner fixture</title><script type="module" src="/tests/project-graph-scope-fixture.mjs"></script>'});return route.continue()})
 await page.goto(origin+'/project-graph-scope-fixture')
 await page.waitForFunction(()=>typeof window.runProjectGraphScopeFixture==='function');const result=await page.evaluate(()=>window.runProjectGraphScopeFixture())
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);assert.equal(result.uniqueWorkers,result.starts)
 console.log('PASS actual owner/project graph isolation, Neo, encrypted CAS/history/restore',JSON.stringify(result))
 await ctx.close()
}finally{await browser.close();await vite.close()}
