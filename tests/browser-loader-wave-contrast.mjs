import assert from 'node:assert/strict'
import express from 'express'
import { mkdir, writeFile } from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production';const listen=express.application.listen;let server,resolveReady;const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{for(const [width,height,fallback] of [[1440,900,false],[390,844,false],[390,844,true]]){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:'no-preference'});await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
 await context.addInitScript(f=>{if(window!==top)return;if(f){const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return ['webgl','webgl2','experimental-webgl'].includes(type)?null:get.call(this,type,...args)}}
   window.wavePhases=[];let last='';new MutationObserver(()=>{const cover=document.querySelector('[data-portal-phase]'),root=document.querySelector('.os-route-target');const phase=cover?.dataset.portalPhase||root?.dataset.studioRouteScene||'none';if(phase===last)return;last=phase;window.wavePhases.push({phase,time:Date.now(),inert:root?.inert})}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-portal-phase','data-studio-route-scene','inert']})
 },fallback)
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));const c=await context.newCDPSession(page),frames=[];c.on('Page.screencastFrame',async e=>{frames.push({png:e.data,time:e.metadata.timestamp*1000});await c.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})});await c.send('Page.startScreencast',{format:'png',maxWidth:width,maxHeight:height,everyNthFrame:1})
 await page.goto(base);await page.waitForFunction(()=>Number(document.querySelector('.os-route-target [data-wave-pulse-key]')?.getAttribute('data-wave-pulse-key'))>0);await c.send('Page.stopScreencast');await c.detach()
 const phases=await page.evaluate(()=>window.wavePhases),wave=phases.find(x=>x.phase==='reveal'),fade=phases.find(x=>x.phase==='fade'),enter=phases.find(x=>x.phase==='entering'),settled=phases.find(x=>x.phase==='settled');assert(wave&&fade&&enter&&settled,JSON.stringify(phases));assert.equal(wave.inert,true);assert.equal(fade.inert,true);assert.equal(enter.inert,true);assert.equal(settled.inert,false)
 const during=frames.filter(f=>f.time>=wave.time&&f.time<fade.time);assert(during.length>0,'actual compositor generated no wave frame')
 // Decode only actual Chromium frames collected while the first pulse was
 // visible. Exclude the central mark; count sparse silver pixels, not a logo.
 const ranked=await page.evaluate(async frames=>{const out=[];for(let i=0;i<frames.length;i++){const bmp=await createImageBitmap(new Blob([Uint8Array.from(atob(frames[i].png),c=>c.charCodeAt(0))],{type:'image/png'})),c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const g=c.getContext('2d');g.drawImage(bmp,0,0);bmp.close();const data=g.getImageData(0,0,c.width,c.height).data;let peak=0,bright=0,dark=0,total=0;const radius=Math.max(65,c.height*.10);for(let y=0;y<c.height;y+=2)for(let x=0;x<c.width;x+=2){if(Math.hypot(x-c.width/2,y-c.height/2)<=radius)continue;const k=(y*c.width+x)*4,L=.2126*data[k]+.7152*data[k+1]+.0722*data[k+2];peak=Math.max(peak,L);if(L>48)bright++;if(L>=12&&L<=24)dark++;total++}out.push({i,peak,bright,darkFraction:dark/total})}return out},during)
 const best=ranked.sort((a,b)=>b.bright-a.bright)[0];assert(best.bright>40&&best.peak>80&&best.peak<225&&best.darkFraction>.65,JSON.stringify(best));assert.deepEqual(errors,[])
 const label=width+'-'+(fallback?'fallback':'webgl');if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await writeFile(process.env.SCREENSHOT_DIR+'/wave-'+label+'.png',Buffer.from(during[best.i].png,'base64'))}
 console.log('PASS visible soft silver wave',label,{...best,actualFrames:during.length,phases});await context.close()
}}finally{await browser.close();await new Promise(r=>server.close(r))}
