import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {createServer} from 'node:net'
import {localOwnerCiApp,independentlyReadRecentCandidates} from '../src/server/localOwnerCi.ts'
import {ownerCiRequestIdentity} from '../src/ownerSourceCi.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const sha=s=>createHash('sha256').update(s).digest('hex')
const free=createServer();await new Promise(r=>free.listen(0,'127.0.0.1',r));const port=free.address().port;await new Promise(r=>free.close(r))
const runs=[1,2].map(i=>{const req={recipe:'static-label',base:String(i).repeat(40),label:{path:'src/components/AccountSettingsMenu.tsx',before:'Fixture old '+i,after:'Fixture new '+i},candidateBranch:true},id=sha(ownerCiRequestIdentity(req));return {...req,schema:'ourstudio.owner-ci-run.v1',state:'candidate-branch-verified',requestId:id,runId:120+i,url:'https://github.com/wwwourstudio/ourstudio-3/actions/runs/'+(120+i),branch:'dojo/source-'+id.slice(0,32),commit:String(i+2).repeat(40)}})
let statuses=0,auths=0,dispatches=0
const ownerCi={async base(){return runs[0].base},async dispatch(){dispatches++;return null},async status(base,id){statuses++;return runs.find(r=>r.base===base&&r.requestId===id)??null}}
const authority={mode:'runtime',dedicatedAdminUid:'owner-fixture',readPlatformEvidence:async()=>[],ownerCi,async authenticate(token){auths++;return token==='fixture-owner-token'?{uid:'owner-fixture',verified:true,platformAdmin:true}:null}}
const server=localOwnerCiApp(authority,port,current=>independentlyReadRecentCandidates(runs.map(r=>({base:r.base,requestId:r.requestId})),(base,id)=>ownerCi.status(base,id),current)).listen(port,'127.0.0.1');await new Promise(r=>server.once('listening',r))
const compiled=await build({stdin:{contents:`
import React from 'react';import {createRoot} from 'react-dom/client'
import {auth} from 'fixture-auth'
import {recoverOwnerSourceCandidates} from './src/ownerSourceCandidateRecovery'
import {readOwnerSourceCandidateHistory} from './src/ownerSourceCandidateReceiptStore'
import {OwnerSourceCandidateHistory} from './src/components/OwnerSourceCandidateHistory'
const user={uid:'owner-fixture',emailVerified:true,async getIdTokenResult(){return {token:'fixture-owner-token',claims:{platformAdmin:true}}}}
auth.currentUser=user;const root=createRoot(document.querySelector('#notes')),current=()=>auth.currentUser===user
async function show(){const receipts=await readOwnerSourceCandidateHistory(user.uid,current);root.render(React.createElement(OwnerSourceCandidateHistory,{receipts}));return receipts.length}
document.querySelector('#read').onclick=async()=>{document.querySelector('#status').textContent='Local '+await show()}
document.querySelector('#history').onclick=async()=>{const n=await recoverOwnerSourceCandidates(user,current,new AbortController().signal);document.querySelector('#status').textContent='Recovered '+n;await show()}
`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,format:'iife',write:false,plugins:[{name:'synthetic-owner-fixture',setup(b){b.onResolve({filter:/^(\.\/firebase|fixture-auth)$/},()=>({path:'fixture-auth',namespace:'fixture-auth'}));b.onLoad({filter:/.*/,namespace:'fixture-auth'},()=>({contents:'export const auth={currentUser:null}',loader:'js'}));b.onLoad({filter:/ownerSourceCandidateRecovery\.ts$/},async args=>({contents:(await readFile(args.path,'utf8')).replace('127.0.0.1:8796','127.0.0.1:'+port),loader:'ts'}))}}]})
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
 const ctx=await browser.newContext(),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
 const session=await browser.newBrowserCDPSession(),contexts=await session.send('Target.getBrowserContexts');assert.equal(contexts.browserContextIds.length,1)
 // Isolated synthetic test models explicit accepted loopback permission, never user permission.
 await session.send('Browser.setPermission',{permission:{name:'loopback-network'},setting:'granted',origin:'https://ourstudio.world',browserContextId:contexts.browserContextIds[0]})
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin==='https://ourstudio.world')return r.fulfill({contentType:'text/html',body:'<html><button id="history">Verified history</button><button id="read">Read local notes</button><div id="status"></div><div id="notes"></div><script>'+compiled.outputFiles[0].text+'</script></html>'});if(u.origin==='http://127.0.0.1:'+port)return r.continue();return r.abort()})
 await page.goto('https://ourstudio.world/verified-history-fixture');assert.equal(statuses,0)
 await page.getByRole('button',{name:'Verified history'}).click();await page.getByText('Recovered 2',{exact:true}).waitFor()
 await page.getByText('Verified source candidates (2)',{exact:true}).waitFor();assert.equal(statuses,2);assert.equal(dispatches,0);assert.equal(auths,2)
 await page.reload();await page.getByRole('button',{name:'Read local notes'}).click();await page.getByText('Local 2',{exact:true}).waitFor();await page.getByText('Verified source candidates (2)',{exact:true}).waitFor()
 assert.equal(statuses,2,'no background reconciliation after reload');assert.equal(dispatches,0);assert.deepEqual(errors,[])
 console.log('Actual Mac browser recovery: explicit history click -> owner auth GET -> two independently checked synthetic candidates -> encrypted readback after reload; no background polling, no dispatch.')
}finally{await browser.close();await new Promise(r=>server.close(r))}
