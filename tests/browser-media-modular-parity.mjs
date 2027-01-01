import assert from 'node:assert/strict'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'synthetic-local-media-scope',enforce:'pre',load(id){if(id.endsWith('/src/firebase.ts'))return 'export const auth={currentUser:null};export const db={};export const firebaseTarget={mode:"legacy"};export const OperationType={};export const handleFirestoreError=()=>{};'}}]})
await vite.listen();const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{for(const width of [320,1440]){
 const ctx=await browser.newContext({viewport:{width,height:800},reducedMotion:'reduce'}),posts=[],errors=[]
 await ctx.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(req.method()!=='GET')posts.push(u.pathname);if(u.origin!==origin||u.pathname.startsWith('/api/')||req.method()!=='GET')return r.abort();return r.continue()})
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000);await p.goto(origin+'/tests/media-modular-fixture.html')
 const modes=p.getByRole('tablist',{name:'Media studio modes'}),tab=name=>modes.getByRole('tab',{name,exact:true}),event=()=>p.locator('[data-events]').textContent().then(JSON.parse)
 await p.getByRole('button',{name:'Remove Preset 1'}).click();await p.getByText('1 default removed').waitFor();await p.getByRole('button',{name:'Restore defaults'}).click();assert.equal(await p.getByText('1 default removed').count(),0)
 await p.getByRole('textbox',{name:'Image or video URL'}).fill('/unsubmitted.mp4');await tab('Video').click();const video=p.getByRole('textbox',{name:'Video URL'});assert.equal(await video.inputValue(),'/unsubmitted.mp4');await video.press('Enter');assert.deepEqual((await event()).at(-1),{type:'url',id:'hero-img',url:'/unsubmitted.mp4'})
 await p.getByRole('button',{name:'Water shimmer'}).click();assert.equal((await event()).at(-1).id,'hero-img');assert.equal((await event()).at(-1).anim.shader,'water')
 await tab('Library').click();await p.getByTitle('Use Preset 1').click();assert.equal((await event()).at(-1).url,'/fixture.png')
 await tab('Generate').click();const prompt=p.getByRole('textbox',{name:'AI image prompt'});assert.equal(await p.getByRole('button',{name:'16:9',exact:true}).getAttribute('aria-pressed'),'true')
 await p.getByRole('button',{name:'Generate image'}).click();await p.getByRole('alert').getByText('Describe the image you want to create.').waitFor()
 await prompt.fill('Original geometric composition');await p.getByRole('button',{name:'1:1',exact:true}).click();await p.getByRole('button',{name:'A/B pair'}).click();assert.deepEqual((await event()).at(-1),{type:'pair',prompt:'Original geometric composition',aspectRatio:'1:1'})
 await tab('Edit').click();await p.getByRole('textbox',{name:'AI image edit instruction'}).fill('Make image black and white');await p.getByRole('button',{name:'Apply AI edit'}).click();await p.getByRole('alert').getByText('Fixture verified edit').waitFor();assert.equal(await p.getByRole('textbox',{name:'AI image edit instruction'}).inputValue(),'')
 await p.getByRole('button',{name:'Switch target'}).click();await p.getByRole('button',{name:'Request generate tab'}).click();await prompt.waitFor();assert.equal(await prompt.inputValue(),'Original geometric composition');assert.equal(await p.getByRole('button',{name:'4:3',exact:true}).getAttribute('aria-pressed'),'true')
 assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);console.log('PASS scoped reusable media controls, state retention, target binding, no provider write',width);await ctx.close()
}}finally{await browser.close();await vite.close()}
