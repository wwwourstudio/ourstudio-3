import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile,readdir} from 'node:fs/promises'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {ReleaseProgressPanel} from '../src/components/ReleaseProgressPanel.tsx'
import {startReview,reviewed,requested,received,readback} from '../src/releaseProgress.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const checks={compiled:true,responsive:true,signedIn:true,reason:''}
const css=(await readdir('dist/assets')).find(v=>v.endsWith('.css'))
let origin;const server=createServer(async(req,res)=>{
 if(req.url==='/style.css'){res.setHeader('content-type','text/css');return res.end(await readFile('dist/assets/'+css))}
 const state=readback(received(requested(reviewed(startReview(checks),checks,true,''))),'https://synthetic-test.web.app/',origin)
 res.setHeader('content-type','text/html')
 res.end('<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body class="bg-black text-white"><p class="p-4 text-sm text-amber-200">Synthetic confirmed release fixture — not a deployed site.</p><main class="ml-auto flex h-dvh w-full max-w-sm flex-col bg-[#191919]">'+renderToStaticMarkup(createElement(ReleaseProgressPanel,{state,onBack(){},onPublish(){},onRetry(){}}))+'</main></body></html>')
})
await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 const page=await browser.newPage({viewport:{width:430,height:900},reducedMotion:'reduce'})
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
 await page.goto(origin)
 assert.equal(await page.getByRole('region',{name:'Release progress'}).getAttribute('data-release-phase'),'confirmed')
 assert.equal(await page.getByRole('link',{name:'View published site'}).getAttribute('href'),'https://synthetic-test.web.app/')
 assert.equal(await page.locator('[data-stage-state=checked]').count(),6)
 if(process.env.SCREENSHOT_PREFIX)await page.screenshot({path:process.env.SCREENSHOT_PREFIX+'-synthetic-confirmed.png'})
 console.log('PASS explicitly labeled synthetic success fixture: checkmark, exact test URL, six checked stages; no deployment.')
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
