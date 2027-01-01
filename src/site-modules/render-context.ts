import type {ElementStyle,Site} from '../builderData'
import type {SiteModule} from './types'

export function escapeHtml(value: string) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

export type ModuleRenderContext={mod:SiteModule;site:Site;prefix:string;txt:(id:string,fallback:string)=>string;mediaSrc:(id:string,idx:number)=>string;styleAttrFn:(style?:ElementStyle,extra?:string)=>string;sectionStyle:string;headHtml:string;heading:string;subtitle:string}
