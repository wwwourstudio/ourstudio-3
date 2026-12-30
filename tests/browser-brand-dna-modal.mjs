import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {createBlankProject} from '../src/projectStorage.ts'
import {original,documentFor} from '../src/builderData.ts'
import {deriveBrandKit} from '../src/brandKit.ts'
import {encodePlanInputWithBinding,questionsFor} from '../src/plannerContract.ts'
import {runAdvisoryPlan} from '../src/server/advisoryPlanner.ts'
import {createLocalBuildPlan,compileApprovedGraph} from '../src/graphSiteCompiler.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const packaged=process.env.CHROMIUM_MODULE?(await import(process.env.CHROMIUM_MODULE)).default:null
const server=createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p.startsWith('/api/')){res.statusCode=503;return res.end('{"error":"Unavailable"}')}try{const f=p==='/'||p==='/builder'?'dist/index.html':'dist'+p;res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.webp':'image/webp'})[extname(f)]||'application/octet-stream');res.end(await readFile(resolve(f)))}catch{res.statusCode=404;res.end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port
let browser
try{
 const project=createBlankProject('Synthetic Clinic')
 const binding=await encodePlanInputWithBinding({intent:'new-site',phase:'review',prompt:'doctor website',answeredAssumptions:questionsFor('clinic').map((q,i)=>({question:q.question,answer:['Synthetic Clinic','Owner-approved public service','Public contact example.invalid','Clean blue and white'][i]}))})
 const advisory=runAdvisoryPlan(binding.input);assert.equal(advisory.stage,'planning-complete')
 const p=await createLocalBuildPlan(project.id,0,advisory.evidence,binding)
 const compiled=await compileApprovedGraph(p,{projectId:p.projectId,baseVersion:0,planSeal:p.seal,explicit:true})
 project.versions.push({site:compiled.site,label:'Approved clinic'});project.current=1
 browser=await chromium.launch({executablePath:packaged?await packaged.executablePath():process.env.CHROMIUM_EXECUTABLE,args:packaged?packaged.args:['--no-sandbox'],headless:true})
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],posts=[],blocked=new Set()
 page.on('pageerror',e=>errors.push(e.message))
 await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==base){blocked.add(u.hostname);return route.abort()}if(route.request().method()==='POST')posts.push(u.pathname);return route.continue()})
 for(const site of [original,compiled.site]){
  const kit=deriveBrandKit(site)
  for(const width of [320,390,1440]){
   await page.setViewportSize({width,height:900});await page.setContent(documentFor(site,['','','',''],{exportMultiPage:true}))
   const actual=await page.evaluate(()=>{const root=getComputedStyle(document.documentElement),btn=document.querySelector('.cta');return {font:root.getPropertyValue('--brand-display-font').trim(),bodyFont:root.getPropertyValue('--brand-body-font').trim(),buttonRadius:root.getPropertyValue('--brand-btn-radius').trim(),cardRadius:root.getPropertyValue('--brand-card-radius').trim(),buttonComputed:btn?getComputedStyle(btn).borderRadius:null,logo:document.querySelector('.brand').textContent.trim(),logoSvg:document.querySelector('.brand svg')!==null,scrollWidth:document.documentElement.scrollWidth,width:innerWidth}})
   assert.equal(actual.font,kit.tokens.displayFamily);assert.equal(actual.bodyFont,kit.tokens.bodyFamily);assert.equal(actual.buttonRadius,kit.tokens.btnRadius);assert.equal(actual.cardRadius,kit.tokens.cardRadius);assert.equal(actual.buttonComputed,kit.tokens.btnRadius);assert(actual.scrollWidth<=actual.width+3)
   if(site.sourceKind){assert.equal(actual.logo,kit.logo.label);assert.equal(actual.logoSvg,false)}else assert.equal(actual.logoSvg,true)
  }
 }
 await context.addInitScript(p=>{if(window!==window.top)return;if(!localStorage.getItem('ourstudio.guest.projects.v2')){localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({completed:true,dismissed:true,lastChapter:0}));localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)}},project)
 await page.goto(base+'/builder?project='+project.id)
 const card=page.getByRole('region',{name:'Site DNA',exact:true});await card.waitFor({timeout:15000})
 assert((await card.innerText()).includes('Synthetic Clinic'))
 for(const [width,height] of [[320,568],[390,844],[1440,900]]){
 await page.setViewportSize({width,height})
 const chatToggle=page.getByRole('button',{name:'Open chat',exact:true});if(await chatToggle.isVisible())await chatToggle.click()
 await card.getByRole('button',{name:'Edit Site DNA'}).click()
 const dialog=page.getByRole('dialog',{name:'Site DNA'}),dna=dialog.getByRole('region',{name:'Brand DNA preview'})
 await dna.waitFor();assert((await dna.innerText()).includes('Synthetic Clinic'))
 const m=await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,scroll:e.scrollWidth,client:e.clientWidth,bg:getComputedStyle(e).backgroundColor}})
 assert(m.left>=0&&m.right<=width&&m.top>=0&&m.bottom<=height&&m.scroll<=m.client+1,JSON.stringify(m))
 assert.equal(m.bg,'rgb(17, 17, 18)');assert.equal(await dna.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(26, 26, 29)')
 const tabs=dialog.getByRole('tablist',{name:'Site DNA sections'})
 const geometry=await dialog.evaluate(e=>{const d=e.getBoundingClientRect(),b=e.querySelector('.os-dna-body'),p=e.querySelector('.os-dna-primary').getBoundingClientRect(),s=e.querySelector('.os-dna-editor-scroller');return {dialogScroll:e.scrollHeight,dialogClient:e.clientHeight,bodyScroll:b.scrollHeight,bodyClient:b.clientHeight,applyTop:p.top,applyBottom:p.bottom,dialogTop:d.top,dialogBottom:d.bottom,scrollerScroll:s.scrollHeight,scrollerClient:s.clientHeight}})
 assert(geometry.dialogScroll<=geometry.dialogClient+1&&geometry.bodyScroll<=geometry.bodyClient+1&&geometry.applyTop>=geometry.dialogTop&&geometry.applyBottom<=geometry.dialogBottom,JSON.stringify(geometry))
 await tabs.getByRole('tab',{name:'Site',exact:true}).click();assert((await dialog.innerText()).includes('Synthetic Clinic'))
 await tabs.getByRole('tab',{name:'Colors',exact:true}).click();const presets=dialog.locator('.os-dna-preset-palettes');assert.equal(await presets.getAttribute('open'),null);await presets.locator('summary').click();assert.notEqual(await presets.getAttribute('open'),null);await presets.locator('summary').click()
 await tabs.getByRole('tab',{name:'DNA',exact:true}).click()
 if(process.env.DNA_SCREENSHOTS)await dialog.screenshot({path:process.env.DNA_SCREENSHOTS+'/modal-'+width+'.png'})
 await tabs.getByRole('tab',{name:'Fonts'}).click();await tabs.getByRole('tab',{name:'Fonts'}).press('ArrowRight');assert.equal(await tabs.getByRole('tab',{name:'Buttons'}).getAttribute('aria-selected'),'true')
 await dialog.getByRole('button',{name:/CTA Pill/}).click()
 await tabs.getByRole('tab',{name:'Style'}).click();await dialog.getByRole('button',{name:'Plush',exact:true}).click()
 await tabs.getByRole('tab',{name:'Logo'}).click();await dialog.getByRole('button',{name:'Use this name as wordmark'}).click()
 await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});await card.waitFor();console.log('PASS Brand DNA modal',width,m)
 }
 const saved=await page.evaluate(id=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id===id),project.id)
 assert.equal(saved.versions[saved.current].site.branding.wordmarkOnly,true);assert.equal(saved.versions[saved.current].site.branding.buttonShape,'pill');assert.equal(saved.versions[saved.current].site.branding.radiusScale,'plush')
 assert.equal(saved.versions[saved.current].site.textOverrides['about-body'],'Owner-approved public service')
 await page.reload();await card.waitFor();assert((await card.innerText()).includes('Synthetic Clinic'))
 assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
 console.log('PASS 2 actual rendered sites x 3 widths, root CSS variables and button radius, legacy demo versus approved clinic wordmark; builder Brand Kit card opens existing editor, explicit logo approval persists and preserves owner content, reload; external origins blocked:',blocked.size)
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
