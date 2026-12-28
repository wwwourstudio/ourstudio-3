import {isDesktopMac} from './desktopPlatform'

type BrowserInstallPrompt=Event&{prompt:()=>Promise<{outcome?:string}|void>;userChoice?:Promise<{outcome:string}>}
type InstallState='available'|'unavailable'|'installed'
let retained:BrowserInstallPrompt|null=null
let installed=false
const listeners=new Set<()=>void>()
const emit=()=>listeners.forEach(listener=>listener())
const standalone=()=>typeof window!=='undefined'&&(window.matchMedia('(display-mode: standalone)').matches||Boolean((navigator as Navigator&{standalone?:boolean}).standalone))
export function installState():InstallState {
  return installed||standalone()?'installed':retained?'available':'unavailable'
}
export function subscribeInstall(listener:()=>void) {listeners.add(listener);return()=>{listeners.delete(listener)}}
if(typeof window!=='undefined'){
  window.addEventListener('beforeinstallprompt',event=>{
    const prompt=event as BrowserInstallPrompt
    if(!isDesktopMac(navigator)||typeof prompt.prompt!=='function'||installState()==='installed')return
    event.preventDefault();retained=prompt;emit()
  })
  window.addEventListener('appinstalled',()=>{installed=true;retained=null;emit()})
  window.matchMedia('(display-mode: standalone)').addEventListener('change',emit)
}
export function installInstructions(ua=navigator.userAgent):string {
  if(/Chrome|Chromium|CriOS/i.test(ua)&&!/Edg|OPR/i.test(ua))return 'In Chrome, open the browser menu and choose Cast, save and share → Install page as app.'
  if(/Safari/i.test(ua)&&!/Chrome|Chromium|CriOS|Edg|OPR/i.test(ua))return 'In Safari, click Share → Add to Dock, then Add.'
  return 'Open this site in Safari and use Share → Add to Dock, or use Chrome’s Install page as app.'
}
/** Consumes a browser-provided prompt exactly once, synchronously within the user click.
 * Accepted is not proof of installation; only appinstalled/display mode updates that state. */
export async function requestWebAppInstall():Promise<string> {
  if(installState()==='installed')return ''
  const event=retained
  if(!event)return installInstructions()
  retained=null;emit()
  try{
    const result=await event.prompt()
    const outcome=result&&result.outcome?result.outcome:(await event.userChoice)?.outcome
    return outcome==='dismissed'?'Installation was not completed. '+installInstructions():'Finish the installation in your browser.'
  }catch{return installInstructions()}
}
