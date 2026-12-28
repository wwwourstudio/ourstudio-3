import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {documentFor} from '../src/builderData.ts'
import {getElementFontImportRule,getGoogleFontStylesheetUrl} from '../src/googleFonts.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const site=JSON.parse(readFileSync('tests/fixtures/font-provenance-site.json','utf8')),cases=[]
function add(id,family,source,remote,branding){const s=structuredClone(site);if(family)s.styles['hero-title']={...s.styles['hero-title'],fontFamily:family,...(source?{fontSource:source}:{})};if(branding)s.branding=branding;cases.push({id,remote,html:documentFor(s,[])})}
for(const [name,font] of [['arial','Arial, sans-serif'],['georgia','Georgia, serif'],['generic','system-ui'],['manrope','Manrope, Arial, sans-serif'],['kodchasan','Kodchasan, sans-serif'],['private-local','Owner Private Local Font'],['legacy-inter','Inter, sans-serif']])add(name,font,undefined,false)
add('system-marked','Arial, sans-serif','google-selected',false);add('explicit-inter','Inter, sans-serif','google-selected',true);add('explicit-custom','Original Font Name','google-selected',true);add('brand-local',null,null,false,{displayFontName:'Georgia',bodyFontName:'Arial'});add('existing-brand-preset',null,null,true,{displayFont:'playfair-dm'});add('reset',null,null,false)
assert.equal(getGoogleFontStylesheetUrl('Arial'),'');assert.equal(getGoogleFontStylesheetUrl('Georgia'),'');assert.equal(getElementFontImportRule('Inter'),'');assert.equal(getElementFontImportRule('Arial','google-selected'),'');assert.match(getElementFontImportRule('Inter','google-selected'),/fonts\.googleapis\.com/);assert.equal(getElementFontImportRule('Owner Private Font',undefined),'');assert.equal(getGoogleFontStylesheetUrl('x;url(hack)'),'')
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 const ctx=await browser.newContext({reducedMotion:'reduce'}),attempts=[],errors=[];await ctx.route('**/*',r=>{attempts.push(r.request().url());return r.abort()});const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message))
 let casesRun=0,local=0,remote=0
 for(const x of cases)for(const width of [360,768,1440]){
  const before=attempts.length;await page.setViewportSize({width,height:900});await page.setContent(x.html,{waitUntil:'domcontentloaded'});await page.waitForTimeout(70)
  const urls=attempts.slice(before);assert.equal(Boolean(urls.length),x.remote&&x.id!=='existing-brand-preset',x.id+' '+width);assert(urls.every(u=>u.startsWith('https://fonts.googleapis.com/')))
  assert.equal(await page.locator('[data-el="hero-title"]').innerText(),'Fresh services');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  casesRun++;if(!x.remote)local++;if(urls.length)remote++
 }
 assert(cases.find(x=>x.id==='existing-brand-preset').html.includes('https://fonts.googleapis.com/css2?family=DM+Sans'));assert.equal(casesRun,39);assert.equal(local,30);assert.equal(remote,6);assert.deepEqual(errors,[])
 console.log('PASS 39 exact integrated renderer font cases; 30 system/local/unmarked zero requests, 6 explicit Google requests intercepted, existing brand import declaration retained, no outbound access/errors')
}finally{await browser.close()}
