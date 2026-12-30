import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {mkdtempSync,rmSync,realpathSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const directory=mkdtempSync(join(realpathSync(tmpdir()),'os-reviewed-browser-'));
function instanceCount(){let n=0;for(const f of readdirSync(directory).filter(n=>/^reviewed-study-neo-.+\.sqlite$/.test(n))){const db=new DatabaseSync(join(directory,f));n+=Number(db.prepare("SELECT count(*) AS n FROM instances").get().n);db.close()}return n}
async function start(){
 const probe=createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));
 const base='http://127.0.0.1:'+port;
 const child=spawn(process.execPath,['--import','tsx','server.ts','--owner-local-companion','--owner-local-learning-dir='+directory],{env:{...process.env,NODE_ENV:'production',PORT:String(port)},stdio:['ignore','pipe','pipe']});
 let code='',logs='';child.stdout.on('data',b=>{logs+=String(b);code=/pairing code \(private terminal\): ([a-f0-9]{64})/.exec(logs)?.[1]??code});child.stderr.on('data',b=>logs+=String(b));
 const deadline=Date.now()+20000;
 while(Date.now()<deadline){try{const x=await fetch(base+'/api/owner-local-dojo/tutorial/studies/status');if(code&&x.ok&&(await x.json()).available)return {base,code,close:()=>new Promise(r=>{child.once('exit',r);child.kill('SIGTERM')})}}catch{}await new Promise(r=>setTimeout(r,100))}
 child.kill('SIGTERM');throw Error('Isolated local server unavailable')
}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
try{
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
 const {base,code,close}=await start();const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[],posts=[];page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',async route=>{const req=route.request(),u=new URL(req.url());if(u.origin!==base)return route.abort();if(req.method()==='POST'&&u.pathname.endsWith('/studies'))posts.push(req.postDataJSON());return route.continue()});
 try{
  await page.goto(base);await page.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor();
  const home=page.getByRole('textbox',{name:'What would you like to build?'});await home.fill('Build a photography website named "River Light"');await home.press('Enter');
  await page.frameLocator('iframe[title$="website preview"]').getByRole('heading',{level:1,name:'River Light',exact:true}).waitFor({timeout:20000});
  await page.getByRole('dialog').getByRole('button',{name:'Skip',exact:true}).click();
  if(width<1024&&await page.getByRole('button',{name:'Open chat',exact:true}).isVisible())await page.getByRole('button',{name:'Open chat',exact:true}).click();
  const snapshot=()=>page.evaluate(()=>{const id=localStorage.getItem('ourstudio.guest.activeProject.v2');const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===id);return JSON.stringify(p.versions)});
  const before=await snapshot();
  await page.getByRole('button',{name:'Verify local learning procedure'}).click();
  await page.getByRole('textbox',{name:'Learning pairing code'}).fill(code);
  await page.getByRole('button',{name:'Run reviewed tutorial studies'}).click();
  await page.getByText('4 of 4 scoped kernels verified; 17 indexed studies. Reference-only entries are not executed.',{exact:true}).waitFor({timeout:20000});
  await page.getByText(/Study queue · [12] local slots?/).click();
  assert.equal(await page.locator('details[open] li').count(),17); const detail=page.getByText('Notes, code & graph receipt',{exact:true});assert.equal(await detail.count(),4);await detail.first().click(); await page.getByText('Original local source:',{exact:false}).first().waitFor(); assert(await page.getByText('retain-receipt ·',{exact:false}).first().isVisible());
  assert.equal(posts[0].action,'enqueue');assert(posts.length>=3&&posts.length<=5&&posts.slice(1).every(p=>p.action==='advance-batch'));assert(posts.every(p=>Object.keys(p).sort().join(',')==='action,projectId,siteDigest,version'));
  const n=instanceCount(),beforeRepeat=posts.length;
  await page.getByRole('button',{name:'Verify local learning procedure'}).click();await page.getByRole('button',{name:'Run reviewed tutorial studies'}).click();
  await page.getByText('4 of 4 scoped kernels verified; 17 indexed studies. Reference-only entries are not executed.',{exact:true}).waitFor();
  assert.equal(posts.length,beforeRepeat+1);assert.equal(posts.at(-1).action,'enqueue');
  assert.equal(instanceCount(),n);
  assert.equal(await snapshot(),before);assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  console.log(width,'PASS UI actual 17 ordered studies,4 verified kernels,one shared Dojo/Neo scope,receipt-only repeat, unchanged site, no external browser requests');
 }finally{await context.close();await close()}
 }
}finally{await browser.close();rmSync(directory,{recursive:true,force:true})}
