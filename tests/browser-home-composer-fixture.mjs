import {mkdir} from 'node:fs/promises'
import {original} from '../src/builderData.ts'
import {attachModuleToSite,createDefaultModule} from '../src/modules.ts'
/** Exact synthetic guest inventory and browser-scoped controls. All external
 * browser requests are still blocked by the fixture route. */
const fixture=(id,name,type,history)=>({id,name,updatedAt:'fixture',versions:[{site:attachModuleToSite({...structuredClone(original),title:name},createDefaultModule(type)),label:'Original'}],current:0,messages:[{prompt:history,reply:'Saved '+history}]})
const projects=[fixture('site-a','Alpha shop','store','Alpha previous action'),fixture('site-b','Beta booking','booking','Beta previous action')]
export {projects}
export async function createHomeComposerFixture(browser,base,width){
  const context=await browser.newContext({viewport:{width,height:width===1440?900:844},reducedMotion:width===1440?'no-preference':'reduce'})
  // This composer-specific fixture starts after onboarding, like the other editor tests.
  await context.addInitScript(()=>{if(window===window.top)localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({dismissed:true,completed:true,lastChapter:0}))})
  await context.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify(p));localStorage.setItem('ourstudio.guest.activeProject.v2',p[0].id);localStorage.setItem('ourstudio.projects.v1',JSON.stringify([{id:'forbidden-old',name:'Old mixed account'}]))},projects)
  const page=await context.newPage(),errors=[],calls=[]
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',async route=>{const req=route.request(),u=new URL(req.url());if(u.origin!==base)return route.abort();if(u.pathname.startsWith('/api/')){calls.push({path:u.pathname,method:req.method(),body:req.postData()});if(u.pathname==='/api/ai/status')await new Promise(r=>setTimeout(r,1600))}return route.continue()})
  if(width===1440)await page.clock.install()
  await page.goto(base)
  const home=page.getByRole('textbox',{name:'What would you like to build?'})
  const chooser=page.getByRole('button',{name:'Choose site'}),attach=page.getByLabel('Attach image or video')
  const plus=page.getByRole('button',{name:'Add attachment',exact:true})
  const menu=page.getByRole('region',{name:'Attachment options'})
  const stamp=page.locator('[data-attachment-confirmed=true]')
  const attachFile=async file=>{await plus.click();await menu.waitFor();const [fc]=await Promise.all([page.waitForEvent('filechooser'),menu.getByRole('button',{name:'Add files',exact:true}).click()]);await fc.setFiles(file)}
  const logoStyle=async loc=>loc.evaluate(e=>{const c=getComputedStyle(e);return {family:c.fontFamily,weight:c.fontWeight,tracking:parseFloat(c.letterSpacing)/parseFloat(c.fontSize)}})
  const choose=async name=>{await home.focus();await chooser.click();await page.getByRole('region',{name:'Projects',exact:true}).getByRole('button',{name:new RegExp('^'+name)}).click()}
  const action=async name=>{await home.focus();await chooser.click();await page.getByRole('region',{name:'Projects',exact:true}).getByRole('button',{name,exact:true}).click()}
  const snap=async label=>{if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/'+label+'-'+width+'.png'})}}
  const chat=page.getByRole('complementary',{name:'Studio chat'})
  const record=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')))
  const goHome=async()=>{await page.getByRole('button',{name:'OurStudio home'}).click();await home.waitFor();await page.waitForFunction(()=>document.querySelector('.os-route-target')?.dataset.studioRouteScene==='settled')}
  const drop=async ({name,type,content,multiple=false})=>page.evaluate(({name,type,content,multiple})=>{
    const target=document.querySelector('main');const dt=new DataTransfer()
    dt.items.add(new File([new Uint8Array(content)],name,{type}));if(multiple)dt.items.add(new File(['two'],'two.png',{type:'image/png'}))
    const opts={dataTransfer:dt,bubbles:true,cancelable:true,clientX:2,clientY:2}
    const acceptedOver=!target.dispatchEvent(new DragEvent('dragover',opts))
    const acceptedDrop=!target.dispatchEvent(new DragEvent('drop',opts))
    return {acceptedOver,acceptedDrop}
  },{name,type,content,multiple})
  return {context,page,errors,calls,home,chooser,attach,plus,menu,stamp,attachFile,logoStyle,choose,action,snap,chat,record,goHome,drop}
}
