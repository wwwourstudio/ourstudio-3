import {useMediaStudio} from './components/mediaStudio/useMediaStudio'
import {MediaStudioTabs} from './components/mediaStudio/MediaStudioTabs'
import {MediaLibraryTab} from './components/mediaStudio/MediaLibraryTab'
import {MediaGenerateTab} from './components/mediaStudio/MediaGenerateTab'
import {MediaEditTab} from './components/mediaStudio/MediaEditTab'
import {MediaVideoTab} from './components/mediaStudio/MediaVideoTab'
import type {MediaStudioPanelProps} from './components/mediaStudio/mediaStudioTypes'
export type {MediaStudioTab} from './components/mediaStudio/mediaStudioTypes'

/** Shared media inspector composition. Tab operations are independent graph responsibilities. */
export function MediaStudioPanel(props:MediaStudioPanelProps){
 const model=useMediaStudio(props)
 return <div className="os-media-panel space-y-2.5">
  <MediaStudioTabs model={model}/>
  {model.subTab==='library'&&<MediaLibraryTab model={model}/>}
  {model.subTab==='generate'&&<MediaGenerateTab model={model}/>}
  {model.subTab==='edit'&&<MediaEditTab model={model}/>}
  {model.subTab==='video'&&<MediaVideoTab model={model}/>}
  {model.error&&<div role="alert" className="rounded-lg bg-red-500/12 px-2.5 py-1.5 text-[10.5px] leading-snug text-red-200">{model.error}</div>}
 </div>
}
