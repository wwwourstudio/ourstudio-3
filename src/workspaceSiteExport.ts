import {slugifyPage} from './aiClient'
import {documentFor,type Site,type LogLevel} from './builderData'

/** Render and download exactly the selected version using embedded local assets. */
export async function exportWorkspaceSite(targetSite:Site,versionIndex:number,projectName:string,imageUrls:string[],setNotice:(value:string)=>void,setExporting:(value:boolean)=>void,addLog:(level:LogLevel,source:string,message:string)=>void) {
    if (targetSite.buildPhase === 'awaiting-clarification') { setNotice('Build a website draft before exporting.'); return }
    setExporting(true)
    try {
      const embedded = await Promise.all(imageUrls.map(async url => {
        const response = await fetch(url)
        if (!response.ok) throw new Error('Image unavailable')
        const image = await response.blob()
        return new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result))
          reader.onerror = reject
          reader.readAsDataURL(image)
        })
      }))
      const url = URL.createObjectURL(new Blob([documentFor(targetSite, embedded, { exportMultiPage: true })], { type: 'text/html' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `${slugifyPage(projectName)}-v${versionIndex + 1}.html`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setNotice(`Downloaded V${versionIndex + 1} (${link.download}).`)
      addLog('info', 'Export', `Downloaded V${versionIndex + 1} as ${link.download}.`)
    } catch {
      setNotice('Could not download the site. Try again.')
      addLog('error', 'Export', `Could not download V${versionIndex + 1} because an asset failed to load.`)
    } finally {
      setExporting(false)
    }
  }
