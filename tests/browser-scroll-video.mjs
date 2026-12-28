import assert from 'node:assert/strict'
import express from 'express'
import {mkdtemp,rm,mkdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {original,documentFor,assets} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=await mkdtemp(join(tmpdir(),'axiom-scroll-video-'))
// Pure synthetic pattern, no authored music or external source; silence by construction.
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=size=160x90:rate=24','-t','2','-an','-c:v','libvpx-vp9','-b:v','100k','-y',join(dir,'clip.webm')])
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-i',join(dir,'clip.webm'),'-frames:v','1','-y',join(dir,'poster.png')])
const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',join(dir,'clip.webm')],{encoding:'utf8'}));assert.equal(probe.streams.filter(s=>s.codec_type==='audio').length,0)
const site=structuredClone(original)
site.styles['section-hero']={...site.styles['section-hero'],animation:{scroll:'scroll-video'}}
site.mediaOverrides['hero-img']={kind:'video',src:'/synthetic/clip.webm',poster:'/synthetic/poster.png'}
const imageId='card-'+site.journeys[0].id+'-img';site.styles[imageId]={...site.styles[imageId],animation:{scroll:'genie-scroll'}}
const home=site.pages.find(p=>p.id==='home');home.sections=['journeys','hero','about','pricing','faq'];site.sections=home.sections
const app=express();app.get('/fixture',(_req,res)=>res.type('html').send(documentFor(site,assets.map(a=>'/'+a.replace(/^\//,'')),{exportMultiPage:true})));app.use('/synthetic',express.static(dir));app.use(express.static('public'))
const server=await new Promise(r=>{const s=app.listen(0,'127.0.0.1',()=>r(s))});const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
 for(const [width,mode] of [[1440,'normal'],[390,'normal'],[320,'reduced'],[390,'savedata']]){
  const context=await browser.newContext({viewport:{width,height:width===1440?900:740},reducedMotion:mode==='reduced'?'reduce':'no-preference'})
  await context.addInitScript(({mode})=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl'||t==='webgl2'?null:get.call(this,t,...a)};if(mode==='savedata')Object.defineProperty(navigator,'connection',{value:{saveData:true,addEventListener(){},removeEventListener(){}}})},{mode})
  await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000)
  await page.goto(base+'/fixture')
  const section=page.locator('[data-el="section-hero"]').first(),video=section.locator('video')
  const image=page.locator('[data-el="'+imageId+'"]');assert.equal(await image.getAttribute('data-anim-scroll'),'genie-scroll')
  await page.waitForFunction(()=>document.querySelector('video[data-el="hero-img"]').readyState>=1)
  assert(await video.evaluate(v=>v.muted&&v.paused&&!v.autoplay&&!v.loop&&v.preload==='metadata'&&v.poster.endsWith('poster.png')))
  const origin=await video.evaluate(v=>{const r=v.getBoundingClientRect();return {top:r.top+scrollY,height:r.height,vh:innerHeight,duration:v.duration}})
  const pos=p=>Math.round(origin.top-origin.vh+p*(origin.vh+origin.height))
  const go=async p=>page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),pos(p))
  if(mode==='normal'){
   const check=async p=>{await go(p);await page.waitForFunction(expected=>{const v=document.querySelector('video[data-el="hero-img"]');return !v.seeking&&Math.abs(v.currentTime-expected)<.065},p*origin.duration);return video.evaluate(v=>v.currentTime)}
   const first=await check(.25),mid=await check(.65);assert(mid>first)
   const back=await check(.25);assert(Math.abs(back-first)<.07)
   await page.evaluate(ys=>ys.forEach(y=>scrollTo({top:y,behavior:'instant'})),[pos(.45),pos(.8),pos(.55),pos(.75)])
   await page.waitForFunction(expected=>{const v=document.querySelector('video[data-el="hero-img"]');return !v.seeking&&Math.abs(v.currentTime-expected)<.065},.75*origin.duration)
   assert(await video.evaluate(v=>v.paused&&v.muted))
   if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/scroll-video-'+width+'.png'})}
   await section.evaluate(e=>e.removeAttribute('data-anim-scroll'))
   await page.waitForFunction(()=>document.querySelector('[data-el="section-hero"]').dataset.scrollVideoState==='static')
   const stopped=await video.evaluate(v=>v.currentTime);await go(.4);await page.waitForTimeout(200);assert.equal(await video.evaluate(v=>v.currentTime),stopped)
  }else{
   await go(.6);await page.waitForTimeout(200);assert.equal(await video.evaluate(v=>v.currentTime),0);assert.equal(await section.getAttribute('data-scroll-video-state'),'static')
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);assert.deepEqual(errors,[])
  console.log('PASS scroll video '+width+' '+mode);await context.close()
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true})}
