import {chromium} from '/tmp/neo-liquid-browser/node_modules/playwright/index.mjs'
import pack from '/tmp/neo-liquid-browser/node_modules/@sparticuz/chromium/build/index.js'
import {spawn} from 'node:child_process'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const port=4193,origin='http://127.0.0.1:'+port,url=origin+'/tests/fixtures/verified-motion/index.html',out=process.env.MOTION_EVIDENCE_DIR||'/tmp/ourstudio-motion-registry-evidence';await mkdir(out,{recursive:true})
const server=spawn('node',['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:['ignore','ignore','inherit']});let ready=false
for(let i=0;i<100;i++){try{if((await fetch(url)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,150))}
assert.ok(ready,'fixture server unavailable')
const browser=await chromium.launch({executablePath:await pack.executablePath(),args:[...pack.args,'--enable-unsafe-swiftshader','--use-angle=swiftshader'],headless:true})
const reports=[]
try{
 for(const [w,h] of [[1440,900],[390,844],[320,568]]){
 const p=await browser.newPage({viewport:{width:w,height:h}}),errors=[],external=[]
 p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>{if(!r.url().startsWith(origin))external.push(r.url())})
 await p.addInitScript(()=>{window.glRequests=0;window.programBuilds=0;const get=HTMLCanvasElement.prototype.getContext,create=WebGL2RenderingContext.prototype.createProgram;HTMLCanvasElement.prototype.getContext=function(t,...a){if(t==='webgl2')window.glRequests++;return get.call(this,t,...a)};WebGL2RenderingContext.prototype.createProgram=function(...a){window.programBuilds++;return create.apply(this,a)}})
 await p.goto(url);await p.locator('[data-motion-view=ink]').waitFor()
 assert.equal(await p.locator('[data-motion-view=ink]').getAttribute('data-render-status'),'local-compute-not-approved');assert.equal(await p.evaluate(()=>window.glRequests),0)
 await p.getByRole('button',{name:'Enable local compute'}).click();await p.waitForFunction(()=>document.querySelector('[data-motion-view=ink]')?.getAttribute('data-render-status')==='webgl2-local')
 const digest=()=>p.evaluate(()=>{const c=document.querySelector('[data-motion-view=ink] canvas'),g=c.getContext('webgl2'),data=new Uint8Array(c.width*c.height*4);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,data);let value=2166136261,min=255,max=0;for(let i=0;i<data.length;i+=4){value=Math.imul(value^data[i],16777619);min=Math.min(min,data[i]);max=Math.max(max,data[i]);}let ext=g.getExtension('WEBGL_debug_renderer_info');return{value:value>>>0,min,max,renderer:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),size:[c.width,c.height],programs:window.programBuilds}})
 const a=await digest();assert.ok(a.max>a.min);assert.equal(a.programs,3)
 await p.getByRole('button',{name:'Change palette'}).click();await p.waitForTimeout(100);const b=await digest();assert.notEqual(a.value,b.value);assert.equal(b.programs,3)
 await p.getByRole('button',{name:'Change seed'}).click();await p.waitForTimeout(100);const c=await digest();assert.notEqual(b.value,c.value);assert.equal(c.programs,3)
 await p.getByRole('button',{name:'Toggle stage'}).click();await p.waitForTimeout(100);const d=await digest();assert.notEqual(c.value,d.value);assert.equal(d.programs,3)
 await p.getByRole('button',{name:'Toggle stage'}).click();await p.waitForTimeout(100);const e=await digest();assert.equal(e.value,c.value)
 await p.waitForFunction(()=>document.querySelector('[data-motion-view=kinetic]')?.getAttribute('data-motion-phase')==='rest')
 await p.getByRole('button',{name:'Replay motion'}).click()
 await p.waitForFunction(()=>document.querySelector('[data-motion-view=kinetic]')?.getAttribute('data-motion-phase')==='intro')
 await p.evaluate(()=>{for(let a of document.querySelector('[data-motion-view=kinetic]').getAnimations({subtree:true})){a.pause();a.currentTime=200}})
 const intro=await p.locator('[data-motion-view=kinetic]').screenshot({path:out+'/'+w+'-intro.png'})
 await p.evaluate(()=>{for(let a of document.querySelector('[data-motion-view=kinetic]').getAnimations({subtree:true}))a.finish()})
 await p.waitForFunction(()=>document.querySelector('[data-motion-view=kinetic]')?.getAttribute('data-motion-phase')==='rest')
 const resting=await p.locator('[data-motion-view=kinetic]').screenshot({path:out+'/'+w+'-rest.png'});assert.notDeepEqual(intro,resting)
 await p.getByRole('button',{name:'Pause ambient'}).click();assert.equal(await p.locator('[data-motion-view=kinetic]').getAttribute('data-motion-phase'),'rest')
 await p.getByRole('button',{name:'Change type'}).click();assert.equal(await p.locator('[data-motion-view=kinetic] h2').getAttribute('aria-label'),'MAKE THE WEB FEEL HUMAN');assert.equal((await digest()).value,c.value)
 await p.locator('[data-motion-view=ink]').screenshot({path:out+'/'+w+'-ink.png'})
 await p.getByRole('button',{name:'Change revision'}).click();assert.equal(await p.locator('[data-motion-view=rejected]').count(),2)
 await p.getByRole('button',{name:'Change revision'}).click();await p.waitForFunction(()=>document.querySelector('[data-motion-view=ink]')?.getAttribute('data-render-status')==='webgl2-local')
 await p.getByRole('button',{name:'Disable local compute'}).click();assert.equal(await p.locator('[data-motion-view=ink]').getAttribute('data-render-status'),'local-compute-not-approved')
 assert.equal(await p.getByText('Regular existing page content stays editable and separate.').count(),1)
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);assert.deepEqual(external,[])
 reports.push({viewport:[w,h],digests:[a,b,c,d,e],prefix:'actual readPixels',sameThreeProgramsAcrossParameterEdits:true,scopeMismatchRejected:true,kineticIntroAndRestPixelsDiffer:true,kineticPauseDidNotReplay:true,siblingUnchanged:true,errors,external})
 console.log('PASS',w,a.renderer);await p.close()
 }
 const fallback=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});await fallback.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl2'?null:get.call(this,t,...a)}});await fallback.goto(url);await fallback.getByRole('button',{name:'Enable local compute'}).click();await fallback.waitForFunction(()=>document.querySelector('[data-motion-view=ink]')?.getAttribute('data-render-status')==='renderer-unavailable');assert.equal(await fallback.locator('[data-motion-view=kinetic]').getAttribute('data-motion-phase'),'static');assert.equal(await fallback.locator('[data-motion-view=kinetic] [data-letter]').count(),0);assert.equal(await fallback.getByRole('button',{name:'Replay motion'}).count(),0);await fallback.screenshot({path:out+'/forced-fallback.png'});await fallback.close()
 const reduced=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});await reduced.goto(url);await reduced.getByRole('button',{name:'Enable local compute'}).click();await reduced.waitForFunction(()=>document.querySelector('[data-motion-view=ink]')?.getAttribute('data-render-status')==='reduced-motion-still');const loss=await reduced.evaluate(()=>{let gl=document.querySelector('[data-motion-view=ink] canvas').getContext('webgl2');let e=gl.getExtension('WEBGL_lose_context');if(!e)return false;e.loseContext();return true});if(loss)await reduced.waitForFunction(()=>document.querySelector('[data-motion-view=ink]')?.getAttribute('data-render-status')==='renderer-unavailable');await reduced.close()
 reports.push({forcedWebGLUnavailable:true,reducedMotion:true,contextLoss:loss?'verified fallback':'extension unavailable'})
 await writeFile(out+'/evidence.json',JSON.stringify(reports,null,2));console.log('PASS',reports.length,'groups')
}finally{await browser.close();server.kill()}
