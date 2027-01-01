import assert from 'node:assert/strict'
import express from 'express'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen;let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const page=await context.newPage(),calls=[],errors=[],outbound=[]
 page.on('pageerror',e=>errors.push(e.message))
 await context.route('**/*',async route=>{const req=route.request(),url=new URL(req.url());if(url.origin!==base){outbound.push(url.hostname);return route.abort()}if(url.pathname.startsWith('/api/'))calls.push({path:url.pathname,method:req.method(),body:req.postData()});return route.continue()})
 const home=page.getByRole('textbox',{name:'What would you like to build?'})
 const chat=page.getByRole('complementary',{name:'Studio chat'})
 await page.goto(base)
 await page.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor()
 await home.click()
 await home.fill('Build a blog called Field Notes')
 await home.press('Enter')
 const frame=page.frameLocator('iframe[title$="website preview"]')
 await frame.getByRole('heading',{name:'Field Notes'}).waitFor()
 const tour=page.getByRole('dialog').filter({has:page.getByRole('button',{name:'Skip',exact:true})})
 if(await tour.isVisible())await tour.getByRole('button',{name:'Skip',exact:true}).click()
 await page.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor()
 assert.equal(await frame.locator('form, img').count(),0)
 await chat.getByText('Blog posts · 0').click()
 await chat.getByLabel('Article title').fill('First essay')
 await chat.getByLabel('Article body').fill('A walk by the sea.')
 await chat.getByRole('button',{name:'Save to draft'}).click()
 await frame.getByText('First essay',{exact:true}).waitFor()
 await page.reload()
 await page.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor()
 await frame.getByRole('button',{name:/Read article/}).click()
 assert.equal(await frame.locator('[data-blog-drawer-body]').textContent(),'A walk by the sea.')
 await frame.getByRole('button',{name:'Close',exact:true}).click()
 const saved=()=>page.evaluate(()=>{const rows=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'));return rows.find(project=>project.id===localStorage.getItem('ourstudio.guest.activeProject.v2'))})
 const before=await saved();assert.match(before.id,/^proj-[a-z0-9-]{4,80}$/);assert.equal(before.name,'Field Notes');assert.equal(before.versions.length,3);assert.equal(before.versions[1].site.sourceKind,'ourstudio.blog.v1');const initialArticle=before.versions[before.current].site.modules.find(m=>m.id==='blog').data.posts[0];assert.equal(initialArticle.body,'A walk by the sea.')
 await chat.getByText('Blog posts · 1').click();await chat.getByRole('combobox',{name:'Choose article'}).selectOption(initialArticle.id);await chat.getByLabel('Article body').fill('A walk by the sea, revised.');await chat.getByRole('button',{name:'Save to draft'}).click()
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(item=>item.id===localStorage.getItem('ourstudio.guest.activeProject.v2'));return p.versions.length===4})
 const after=await saved();assert.equal(after.id,before.id);assert.deepEqual(after.versions.slice(0,3),before.versions);const latest=after.versions[after.current].site.modules.find(m=>m.id==='blog').data.posts;assert.equal(latest.length,1);assert.equal(latest[0].id,initialArticle.id);assert.equal(latest[0].body,'A walk by the sea, revised.')
 await page.reload();await page.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor();await frame.getByRole('button',{name:/Read article/}).click();assert.equal(await frame.locator('[data-blog-drawer-body]').textContent(),'A walk by the sea, revised.');await frame.getByRole('button',{name:'Close',exact:true}).click()
 await frame.getByRole('searchbox').fill('no matches')
 assert.equal(await frame.locator('.os-blog-card:visible').count(),0)
 assert.equal(calls.filter(c=>c.method==='POST').length,0)
 assert.deepEqual(errors,[])
 console.log('PASS blog prompt, editable draft, reload, reader, search, no generation POST')
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r))}
