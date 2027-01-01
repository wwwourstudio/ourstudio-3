import type {ElementStyle,Site} from '../builderData'
import type {SiteModule} from './types'
import {normalizeModule} from './model'

import {escapeHtml,type ModuleRenderContext} from './render-context'
import {renderCommerceModule} from './render-commerce'
import {renderInteractiveModule} from './render-interactive'
import {renderContentModule} from './render-content'

export function renderModulePageHtml(
  rawModule: SiteModule,
  site: Site,
  images: string[],
  styleAttrFn: (style?: ElementStyle, extra?: string) => string,
): string {
  const mod = normalizeModule(rawModule)
  const prefix = `mod-${mod.id}`
  const txt = (id: string, fallback: string) => site.textOverrides[id] ?? fallback
  const mediaSrc = (id: string, idx: number) => site.mediaOverrides[id]?.src || images[idx % images.length] || images[0] || ''
  const sectionStyle = styleAttrFn(site.styles[`section-${prefix}`])
  const heading = escapeHtml(txt(`${prefix}-heading`, mod.data.heading))
  const subtitle = escapeHtml(txt(`${prefix}-subtitle`, mod.data.subtitle))

  const headHtml = `
    <div class="os-mod-head">
      <div class="section-label">${escapeHtml(mod.name.toUpperCase())}</div>
      <h2 data-el="${prefix}-heading"${styleAttrFn(site.styles[`${prefix}-heading`])}>${heading}</h2>
      <p data-el="${prefix}-subtitle" class="sub"${styleAttrFn(site.styles[`${prefix}-subtitle`])}>${subtitle}</p>
    </div>`

  const context:ModuleRenderContext={mod,site,prefix,txt,mediaSrc,styleAttrFn,sectionStyle,headHtml,heading,subtitle}
  return renderCommerceModule(context)??renderInteractiveModule(context)??renderContentModule(context)
}
