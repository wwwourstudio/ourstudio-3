import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {composeInitialPreview} from '../src/initialPreviewGraph.ts'
import {previewBrandKit} from '../src/brandKitWorkflow.ts'
import {applyPaletteToSite,BRAND_PALETTES,contrastRatio} from '../src/branding.ts'
import {documentFor} from '../src/builderData.ts'
import {verifyInitialPreview} from '../src/initialPreviewVerifier.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
const screens=process.env.SCREENSHOT_DIR
if(screens)await mkdir(screens,{recursive:true})
const ids=['hero-kicker','hero-title','hero-subtitle']
const rgb=v=>v.match(/\d+/g).slice(0,3).map(Number)
const hex=a=>'#'+a.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')
const lum=a=>a.reduce((s,v,i)=>{const x=v/255;return s+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)},0)
const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
const pixelCheck=async page=>{
 const hero=page.locator('[data-el=section-hero]'),geometry=await hero.evaluate(e=>{
  const r=e.getBoundingClientRect()
  return {size:[r.width,r.height],fg:['hero-kicker','hero-title','hero-subtitle'].map(id=>{const node=e.querySelector('[data-el='+id+']'),b=node.getBoundingClientRect();return {id,fg:getComputedStyle(node).color,rect:[b.left-r.left,b.top-r.top,b.right-r.left,b.bottom-r.top]}})}
 })
 // Real screenshot of background at the original text rectangles, with only
 // copy hidden for this measurement. No model, arbitrary gradient estimate or glyph antialiasing claim.
 await hero.locator('.hero-copy').evaluate(e=>e.style.visibility='hidden')
 let shot
 try{shot=await hero.screenshot()}finally{await hero.locator('.hero-copy').evaluate(e=>e.style.visibility='')}
 const result=await page.evaluate(async({data,geometry})=>{
  const im=new Image();im.src='data:image/png;base64,'+data;await im.decode()
  const canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;const ctx=canvas.getContext('2d');ctx.drawImage(im,0,0)
  const d=ctx.getImageData(0,0,im.width,im.height).data
  const L=a=>a.reduce((s,v,i)=>{const x=v/255;return s+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)},0)
  return geometry.fg.map(t=>{const l=L(t.fg.match(/\d+/g).slice(0,3).map(Number));let min=Infinity,n=0
   const [x0,y0,x1,y1]=t.rect.map((v,i)=>v*(i%2?im.height/geometry.size[1]:im.width/geometry.size[0]))
   for(let y=Math.max(0,Math.floor(y0));y<Math.min(im.height,Math.ceil(y1));y+=2)for(let x=Math.max(0,Math.floor(x0));x<Math.min(im.width,Math.ceil(x1));x+=2){const i=4*(y*im.width+x),p=L([d[i],d[i+1],d[i+2]]);min=Math.min(min,(Math.max(l,p)+.05)/(Math.min(l,p)+.05));n++}
   return {id:t.id,fg:t.fg,minimum:min,samples:n}
  })
 },{data:shot.toString('base64'),geometry})
 for(const t of result)assert(t.samples>0&&t.minimum>=4.5,JSON.stringify(t))
 return result
}
const photo=composeInitialPreview('Build a photography website named "Lumen Studio"',true)
assert(verifyInitialPreview('Build a photography website named "Lumen Studio"',photo,true))
const legacy=structuredClone(photo.site);delete legacy.styles['section-hero'].colorSource;legacy.styles['hero-kicker']={color:'#151515'};legacy.styles['hero-subtitle']={color:'#151515'};legacy.styles['section-hero'].backgroundColor='#161616';legacy.styles['section-hero'].color='#ffffff';legacy.branding.paletteId='monochrome'
const green=composeInitialPreview('Build a blue and green website for a doctor',true).site;const greenLegacy=structuredClone(green);delete greenLegacy.styles['section-hero'].colorSource;greenLegacy.styles['hero-kicker']={color:green.styles['section-hero'].color};greenLegacy.styles['hero-subtitle']={color:green.styles['section-hero'].color};greenLegacy.styles['section-hero'].backgroundColor='#16201c';greenLegacy.styles['section-hero'].color='#f6f7f2';greenLegacy.branding.paletteId='editorial-pine'
const brand=previewBrandKit(photo.site,{palette:'monochrome'})
const direct=applyPaletteToSite(photo.site,BRAND_PALETTES.find(x=>x.id==='monochrome'))
const dark=composeInitialPreview('Build a dark website for a photographer',true).site
const grid=previewBrandKit(composeInitialPreview('Build a modern portfolio website for an artist',true).site,{palette:'monochrome'})
const plain=previewBrandKit(composeInitialPreview('Build a minimal website for a photographer',true).site,{palette:'monochrome'})
const cases=[['photography',photo.site],['exact-reproduced-legacy',legacy],['green-legacy-reproduction',greenLegacy],['green-first-preview',green],['brand-palette',brand],['direct-palette',direct],['dark',dark],['grid',grid],['plain',plain]]
try{
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'})
  await context.route('**/*',r=>r.abort());const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
  for(const [label,site] of cases){
   let expected
   for(const exported of [false,true]){
    await page.mouse.move(width-1,0);await page.setContent(documentFor(site,[],{exportMultiPage:exported,editMode:!exported}));await page.locator('[data-el=section-hero][data-os-contrast-state]').waitFor()
    await page.waitForTimeout(240)
    const values=await pixelCheck(page)
    const hero=page.locator('[data-el=section-hero]')
    assert.notEqual(await hero.getAttribute('data-os-contrast-state'),'unverified',label+' known generated motif unexpectedly abstained')
    if(expected)assert.deepEqual(values.map(v=>v.fg),expected);else expected=values.map(v=>v.fg)
    const button=hero.locator('[data-el=hero-cta]')
    for(const state of ['normal','hover','focus']){
     if(state==='hover')await button.hover()
     if(state==='focus')await button.focus()
     await page.waitForTimeout(190)
     const colors=await button.evaluate(e=>{const c=getComputedStyle(e);return[c.color,c.backgroundColor]})
     assert(contrastRatio(hex(rgb(colors[0])),hex(rgb(colors[1])))>=4.5,label+' '+state+' button')
    }
    if(screens&&['exact-reproduced-legacy','green-legacy-reproduction'].includes(label)&&exported){await page.mouse.move(width-1,0);await page.screenshot({path:screens+'/fixed-'+label+'-'+width+'.png'})}
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' overflow')
    if(exported)console.log('PASS',width,label,'real text background samples',values.map(v=>[v.id,+v.minimum.toFixed(2),v.samples]))
   }
  }
  const manual=structuredClone(brand);manual.styles['hero-kicker']={color:'#ff8800',colorSource:'owner'}
  await page.setContent(documentFor(manual,[],{exportMultiPage:true}))
  assert.equal(await page.locator('[data-el=hero-kicker]').evaluate(e=>getComputedStyle(e).color),'rgb(255, 136, 0)')
  const image=structuredClone(brand);image.mediaOverrides['hero-img']={kind:'image',src:'data:image/gif;base64,R0lGODlhAQABAAAAACw='}
  await page.setContent(documentFor(image,[],{exportMultiPage:true}))
  assert.equal(await page.locator('[data-el=section-hero]').getAttribute('data-os-contrast-state'),'unverified')
  // Unexpected computed gradient with extra opaque layer must abstain.
  await page.setContent(documentFor(brand,[],{exportMultiPage:true}))
  await page.addStyleTag({content:'.hero::before{background-image:linear-gradient(red,blue)!important}'})
  await page.evaluate(()=>window.osRefreshContextContrast())
  await page.waitForFunction(()=>document.querySelector('[data-el=section-hero]').dataset.osContrastState==='unverified')
  assert.deepEqual(errors,[]);await context.close()
 }
}finally{await browser.close()}
