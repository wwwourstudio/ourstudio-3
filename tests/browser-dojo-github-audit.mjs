// Compiled workspace and actual disposable Neo workers, deterministic public metadata fixture.
import assert from 'node:assert/strict'
import {resolve,sep} from 'node:path'
import {readFileSync} from 'node:fs'
import {normalizeSite,original} from '../src/builderData.ts'
import {GITHUB_REPAIR_LESSON as l} from '../src/neoGithubAudit.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=resolve(process.argv[2]||'dist'),{origin}=JSON.parse(readFileSync(resolve(dir,'ourstudio-stage-build.json'),'utf8'))
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
const base=normalizeSite(structuredClone(original))
try{for(const width of [1440,390,320]){
 const ctx=await browser.newContext({viewport:{width,height:width===1440?900:844},reducedMotion:'reduce'}),external=[],workers=[],posts=[],errors=[]
 await ctx.route('**/*',async route=>{
 const req=route.request(),u=new URL(req.url());if(req.method()!=='GET'){posts.push(req.url());return route.abort()}
 if(u.hostname==='api.github.com'){
 external.push(u.href);const path=u.pathname,scope='/repos/'+l.repo;assert(path.startsWith(scope));let body
 if(path===scope)body={full_name:l.repo,private:false,default_branch:'main'}
 else if(path===scope+'/pulls/38')body={number:38,state:'closed',head:{sha:l.head,ref:'dojo-local-brief-enhance'},base:{repo:{full_name:l.repo}}}
 else if(path===scope+'/actions/runs')body={total_count:1,workflow_runs:[{id:l.run,workflow_id:472423939,run_attempt:1,name:'Verify source',head_sha:l.head,head_branch:'dojo-local-brief-enhance',event:'pull_request',status:'completed',conclusion:'failure'}]}
 else if(path===scope+'/actions/runs/'+l.run+'/attempts/1/jobs')body={total_count:1,jobs:[{id:l.job,run_id:l.run,run_attempt:1,head_sha:l.head,name:'Source and local fixtures',conclusion:'failure',steps:[{number:7,name:l.step,conclusion:'failure'}]}]}
 else throw Error('Unscoped request '+u.href)
 return route.fulfill({json:body,headers:{'access-control-allow-origin':'*'}})
 }
 if(u.origin!==origin||u.pathname.startsWith('/api/'))return route.abort()
 if(u.pathname.includes('neoGithubAudit.worker-'))workers.push(u.pathname)
 const file=resolve(dir,'.'+(['/','/builder'].includes(u.pathname)?'/index.html':u.pathname));assert(file.startsWith(dir+sep));return route.fulfill({path:file})
 })
 await ctx.addInitScript(site=>{if(window!==top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'proj-audit-fixture',name:'Dojo audit fixture',versions:[{site,label:'Fixture'}],current:0,messages:[]} ]));localStorage.setItem('ourstudio.guest.activeProject.v2','proj-audit-fixture')},base)
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000)
 const chat=p.getByRole('complementary',{name:'Studio chat'}),input=chat.getByRole('textbox',{name:'Describe a website change'}),skip=p.getByRole('button',{name:'Skip',exact:true})
 const ready=async()=>{await p.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor();if(await skip.isVisible())await skip.click();if(width<1024&&!await chat.isVisible())await p.getByRole('button',{name:'Open chat'}).click()}
 await p.goto(origin+'/builder?project=proj-audit-fixture');await ready();await input.waitFor()
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-audit-fixture'))
 const before=await saved();await input.fill('Audit GitHub wwwourstudio/ourstudio-3 #38');await input.press('Enter')
 await chat.getByText(/PR #38: failed/).waitFor();const card=chat.getByLabel('GitHub audit evidence');await card.getByText('PR #38 · failed').click();await card.getByText(l.diagnostic,{exact:true}).waitFor()
 assert.equal(await card.getByText('Source and local fixtures',{exact:true}).getAttribute('href'),'https://github.com/'+l.repo+'/actions/runs/'+l.run+'/job/'+l.job)
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-audit-fixture').messages.at(-1)?.githubAuditReceipt?.stable===true)
 const after=await saved();assert.deepEqual(after.versions,before.versions);assert.equal(after.current,before.current);assert.equal(after.messages.at(-1).githubAuditReceipt.githubChanged,false);assert.equal(external.length,6);assert.equal(workers.length,3)
 await p.reload();await ready();await chat.getByLabel('GitHub audit evidence').getByText('PR #38 · failed').waitFor();assert.equal(external.length,6);assert.deepEqual(errors,[]);assert.deepEqual(posts,[])
 console.log(JSON.stringify({width,workerInstances:workers.length,actualPublicRequests:external.length,fixtureExactFailure:true,receiptReload:true,draftUnchanged:true,posts:posts.length,errors:errors.length}))
 await ctx.close()
}}finally{await browser.close()}
