import assert from 'node:assert/strict'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const vite=await createServer({mode:'owner-local',server:{host:'127.0.0.1',port:0,hmr:false}})
await vite.listen()
const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE??'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const ctx=await browser.newContext({viewport:{width:1280,height:900}}),page=await ctx.newPage(),errors=[],writes=[]
 page.on('pageerror',e=>errors.push(e.message))
 await ctx.route('**/*',route=>{const req=route.request(),url=new URL(req.url());if(url.origin!==origin)return route.abort();if(req.method()!=='GET')writes.push(req.url());if(url.pathname==='/project-graph-workspace-fixture')return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><div id="root"></div><script type="module" src="/tests/project-graph-workspace-fixture.tsx"></script>'});return route.continue()})
 await page.goto(origin+'/project-graph-workspace-fixture')
 const select=page.getByRole('combobox',{name:'Owned site'}),tab=page.getByRole('button',{name:'Planned workflows'}),panel=page.locator('[data-project-graph-view]'),chat=page.locator('[data-project-graph-chat]')
 const send=async text=>{await page.getByRole('textbox',{name:'Dojo chat'}).fill(text);await page.getByRole('button',{name:'Send'}).click()}
 const revision=async(n)=>{await panel.getByText(new RegExp('Encrypted owner-local planned workflow graph · revision '+n)).waitFor()}
 const review=async(text)=>{await send(text);const m=chat.getByText(/To save it with Neo, send Approve graph plan/).last();await m.waitFor();const digest=(await m.innerText()).match(/Approve graph plan ([a-f0-9]{64})/)?.[1];assert(digest);return digest}
 await tab.click();await revision(0);assert.match(await panel.innerText(),/Alpha Studio/)
 const a=await review('Plan a workflow for Booking under Project graph')
 assert.equal(await chat.getByText(/Observed graph-record worker start/).count(),0)
 await send('Approve graph plan '+a);await revision(1)
 await panel.getByRole('button',{name:'Booking',exact:false}).first().waitFor()
 const search=panel.getByRole('searchbox',{name:'Search graphs'}),hits=panel.getByRole('list',{name:'Graph search results'})
 await search.fill('Booking');await hits.getByRole('button',{name:/Booking/}).first().waitFor()
 await search.fill('Super Admin');await hits.getByText('No matching dependency.').waitFor();await search.fill('Matrix');await hits.getByText('No matching dependency.').waitFor()

 assert.equal(await chat.getByText(/Observed graph-record worker start/).count(),1)
 assert.match(await chat.innerText(),/No executable source, site or provider changed/)
 await select.selectOption('proj-workspace-b');await tab.click();await revision(0)
 assert.match(await panel.innerText(),/Beta Studio/);assert.equal(await panel.getByRole('button',{name:/^Booking\b/}).count(),0)
 assert.equal(await search.inputValue(),'');await search.fill('Booking');await hits.getByText('No matching dependency.').waitFor();await search.fill('')

 await send('Approve graph plan '+a);await chat.getByText(/unavailable or stale for this project/).waitFor()
 await tab.click(); // explicit reopen/reset if same tab
 const b=await review('Plan a workflow for Contact form under Project graph; input owner-approved fields; output inquiry record; check approved field list')
 await send('Approve graph plan '+b);await revision(1)
 await panel.getByRole('button',{name:'Contact form',exact:false}).first().waitFor()
 await select.selectOption('proj-workspace-a');await tab.click();await revision(1)
 assert.equal(await panel.getByRole('button',{name:/^Contact form\b/}).count(),0);await panel.getByRole('button',{name:/^Booking\b/}).first().waitFor()
 await page.reload();await tab.click();await revision(1);await panel.getByRole('button',{name:/^Booking\b/}).first().waitFor()
 await select.selectOption('proj-guest');await tab.click();await panel.getByText(/verified existing cloud-owned project/).waitFor()
 await send('Plan a workflow for Booking under Project graph');await chat.getByText(/verified existing cloud-owned project/).waitFor()
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[])
 console.log('PASS ordinary project graph review, actual Neo, isolated site switch, encrypted reload, guest denial')
 await ctx.close()
}finally{await browser.close();await vite.close()}
