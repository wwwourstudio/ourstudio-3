import assert from 'node:assert/strict'
import {composeInitialPreviewPair} from '../src/initialPreviewGraph.ts'
import {documentFor} from '../src/builderData.ts'
import {checkBrandParameters,initialBrandParameters} from '../src/brandKitParameters.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 const pair=composeInitialPreviewPair('Build a photography website named "Lumen"')
 for(const width of [1440,390,320]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});await ctx.route('**/*',r=>r.abort());const p=await ctx.newPage()
  for(const x of [pair.a,pair.b]){
   const site=x.site,draft=initialBrandParameters(site),next=checkBrandParameters(site,{...draft,displayWeight:'600',bodyWeight:'500',scale:'1.20',font:'playfair-dm'})
   assert(next.ready,next.errors.join('; '))
   for(const exported of [false,true]){
    const inspect=async site=>{await p.setContent(documentFor(site,[],{editMode:!exported,exportMultiPage:exported}));return p.evaluate(()=>{const h=document.querySelector('[data-el=hero-title]'),body=document.body,hs=getComputedStyle(h),bs=getComputedStyle(body);return {size:parseFloat(hs.fontSize),weight:hs.fontWeight,bodyWeight:bs.fontWeight,font:hs.fontFamily,bodyFont:bs.fontFamily,overflow:document.documentElement.scrollWidth>innerWidth+1}})}
    const a=await inspect(site),b=await inspect(next.candidate)
    assert(Math.abs(b.size/a.size-1.2)<.035,JSON.stringify({width,a,b}))
    assert.equal(b.weight,'600');assert.equal(b.bodyWeight,'500');assert.match(b.font,/Playfair Display/);assert.match(b.bodyFont,/DM Sans/);assert(!b.overflow)
    const local={...next.candidate,styles:{...next.candidate.styles,'hero-title':{fontSize:'32px',fontWeight:'900'}}}
    const c=await inspect(local);assert.equal(c.size,32);assert.equal(c.weight,'900')
    console.log('PASS rendered actual DNA typography',width,x.site.previewArt.composition,exported?'export':'preview',a.size,b.size,b.weight,b.bodyWeight)
   }
  }
  await ctx.close()
 }
}finally{await browser.close()}
