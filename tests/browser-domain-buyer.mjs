import assert from 'node:assert/strict'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}});await vite.listen();const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE})
try{for(const width of [1440,390,320]){
 const context=await browser.newContext({viewport:{width,height:568}})
 const page=await context.newPage(),calls=[],errors=[];page.on('pageerror',e=>errors.push(e.message))
 let unavailable=false
 const url=hostname=>'https://www.godaddy.com/domainsearch/find?domainToCheck='+hostname
 await context.route('**/*',r=>{
   const request=r.request(),address=new URL(request.url())
   if(address.origin!==origin)return r.abort()
   if(!address.pathname.startsWith('/api/domains/'))return r.continue()
   assert.equal(request.headers().authorization,'Bearer fixture-only')
   const payload=request.postDataJSON(),hostname=payload.hostname;calls.push(address.pathname)
   if(unavailable)return r.fulfill({status:503,contentType:'application/json',body:'{}'})
   const result=address.pathname.endsWith('/search')?{provider:'godaddy',hostname,status:'available',definitive:true,inventory:null,terms:[],pricing:'indicative',checkedAt:Date.now(),customerCheckoutUrl:url(hostname)}:{provider:'godaddy',hostname,years:1,status:'quoted',registration:{currencyCode:'USD',value:1200},renewal:{currencyCode:'USD',value:1500},fees:[],expiresAt:Date.now()+60000,agreements:[{type:'TOS',title:'Terms',url:'https://www.godaddy.com/legal/agreements'}],pricing:'provider-account-quote-not-customer-checkout',customerCheckoutUrl:url(hostname),charged:false,registrationExecutable:false}
   return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(result)})
 })
 await page.goto(origin+'/tests/domain-buyer-fixture.html')
 const group=page.getByRole('group',{name:'Domain'}),field=group.getByRole('textbox',{name:/Enter your domain/}),search=group.getByRole('button',{name:'Search & buy on GoDaddy'})
 await field.fill('example.com');await search.click()
 const link=group.getByRole('link',{name:'Continue on GoDaddy'});await link.waitFor();assert.equal(await link.getAttribute('href'),url('example.com'));assert.deepEqual(calls,[],'guest never sends owner API requests')
 assert(await group.getByText('You buy and pay in your own GoDaddy account.').isVisible())
 await page.getByRole('button',{name:'Switch fixture owner'}).click();await field.fill('example.net');await search.click();await group.getByText('Available according to GoDaddy.').waitFor()
 await group.getByRole('button',{name:'Check provider quote'}).click();await group.getByText('$12.00',{exact:true}).waitFor();assert(await group.getByText('$15.00',{exact:true}).isVisible());assert(await group.getByText(/final price is at checkout/).isVisible());assert.equal(await link.getAttribute('href'),url('example.net'));assert.equal(await group.getByRole('button',{name:'Confirm registration'}).count(),0)
 unavailable=true;await field.fill('example.org');await search.click();await group.getByText('Check availability and price at GoDaddy.').waitFor();assert.equal(await link.getAttribute('href'),url('example.org'));assert.equal(await group.getByText('$12.00',{exact:true}).count(),0)
 assert.deepEqual(calls,['/api/domains/search','/api/domains/quote','/api/domains/search']);assert.deepEqual(errors,[]);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await context.close();console.log('PASS buyer-owned GoDaddy handoff, exact signed quote and unavailable fallback',width)
}}finally{await browser.close();await vite.close()}
