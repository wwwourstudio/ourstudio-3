import assert from 'node:assert/strict'
import {build} from 'esbuild'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const compiled=await build({stdin:{contents:`
import {createRoot} from 'react-dom/client'
import React from 'react'
import {retainOwnerSourceCandidateReceipt,readOwnerSourceCandidateHistory,sourceCandidateHistoryChanged} from './src/ownerSourceCandidateReceiptStore'
import {OwnerSourceCandidateHistory} from './src/components/OwnerSourceCandidateHistory'
import {ownerCiRequestIdentity} from './src/ownerSourceCi'
import {sha256} from './src/releaseProtocol'
import {openDB} from 'idb'
let allowed='owner-a',events=0;window.addEventListener(sourceCandidateHistoryChanged,()=>events++)
const root=createRoot(document.getElementById('app'));const current=uid=>()=>allowed===uid
const label={path:'src/components/AccountSettingsMenu.tsx',before:'Fixture old',after:'Fixture new'}
async function run(){const request={recipe:'static-label',base:'a'.repeat(40),label,candidateBranch:true};const requestId=await sha256(ownerCiRequestIdentity(request));return {...request,schema:'ourstudio.owner-ci-run.v1',requestId,state:'candidate-branch-verified',runId:123,url:'https://github.com/wwwourstudio/ourstudio-3/actions/runs/123',branch:'dojo/source-'+requestId.slice(0,32),commit:'b'.repeat(40)}}
window.fixture={setOwner:uid=>{allowed=uid;root.render(null)},events:()=>events,save:async(uid,mutation)=>retainOwnerSourceCandidateReceipt(uid,{...await run(),...mutation},current(uid)),read:uid=>readOwnerSourceCandidateHistory(uid,current(uid)),show:async uid=>{const receipts=await readOwnerSourceCandidateHistory(uid,current(uid));root.render(React.createElement(OwnerSourceCandidateHistory,{receipts}));return receipts.length},inspect:async()=>{const db=await openDB('ourstudio-owner-source-candidate-v1',1),keys=await db.getAll('keys'),rows=await db.getAll('receipts'),addresses=await db.getAllKeys('receipts');db.close();return {extractable:keys.map(k=>k.extractable),rows:rows.map(r=>({iv:r.iv.length,ciphertext:new TextDecoder().decode(r.body)})),addresses}},tamper:async()=>{const db=await openDB('ourstudio-owner-source-candidate-v1',1),keys=await db.getAllKeys('receipts'),row=await db.get('receipts',keys[0]);const b=new Uint8Array(row.body);b[0]^=1;await db.put('receipts',row,keys[0]);db.close()}}
`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,format:'iife',write:false})
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
 const ctx=await browser.newContext(),page=await ctx.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>new URL(r.request().url()).origin==='https://ourstudio.world'?r.fulfill({contentType:'text/html',body:'<html><div id="app"></div><script>'+compiled.outputFiles[0].text+'</script></html>'}):r.abort())
 await page.goto('https://ourstudio.world/source-candidate-fixture');await page.waitForFunction(()=>!!window.fixture)
 const receipt=await page.evaluate(()=>window.fixture.save('owner-a'))
 assert.equal(receipt.state,'candidate-branch-verified');assert.equal(receipt.productionAuthorized,false)
 assert.equal(await page.evaluate(()=>window.fixture.events()),1)
 assert.equal(await page.evaluate(()=>window.fixture.show('owner-a')),1)
 await page.getByText('Candidate verified · Run 123',{exact:true}).waitFor()
 await page.getByText('Candidate verified · Run 123',{exact:true}).click()
 await page.getByText('No live completion reported.',{exact:false}).waitFor()
 assert.equal(await page.getByRole('link',{name:'View verified run'}).getAttribute('href'),'https://github.com/wwwourstudio/ourstudio-3/actions/runs/123')
 assert.equal((await page.evaluate(()=>window.fixture.save('owner-a'))).receiptDigest,receipt.receiptDigest)
 assert(await page.evaluate(async()=>{try{await window.fixture.save('owner-a',{commit:'c'.repeat(40)});return false}catch{return true}}))
 const raw=await page.evaluate(()=>window.fixture.inspect());assert.deepEqual(raw.extractable,[false]);assert.equal(raw.rows[0].iv,12);assert(!JSON.stringify(raw).includes('owner-a'));assert(!JSON.stringify(raw).includes('AccountSettingsMenu'));assert(!JSON.stringify(raw).includes('Fixture old'));assert(!JSON.stringify(raw).includes('b'.repeat(40)))
 await page.reload();await page.waitForFunction(()=>!!window.fixture)
 assert.equal(await page.evaluate(()=>window.fixture.show('owner-a')),1);await page.getByText('Candidate verified · Run 123',{exact:true}).waitFor()
 await page.evaluate(()=>window.fixture.setOwner('owner-b'));assert.equal(await page.evaluate(()=>window.fixture.show('owner-b')),0);await page.getByText('Candidate verified · Run 123').waitFor({state:'detached'})
 assert(await page.evaluate(async()=>{try{await window.fixture.read('owner-a');return false}catch{return true}}))
 await page.evaluate(()=>window.fixture.setOwner(null));assert(await page.evaluate(async()=>{try{await window.fixture.save('owner-a');return false}catch{return true}}))
 await page.evaluate(()=>window.fixture.setOwner('owner-a'));assert.equal(await page.evaluate(()=>window.fixture.show('owner-a')),1)
 await page.evaluate(()=>window.fixture.tamper());assert.equal(await page.evaluate(()=>window.fixture.show('owner-a')),0)
 assert.deepEqual(errors,[])
 console.log('Browser local owner-source receipt: encrypted nonextractable IndexedDB, exact verified run/path/base/commit, reload durable, no raw labels/code, role switch denied, tamper refused; existing history notes candidate-only.')
}finally{await browser.close()}
